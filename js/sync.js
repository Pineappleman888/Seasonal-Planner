import { store, getLocalFile, saveLocalFile } from './db.js';

const SUPABASE_CDN = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const BUCKET_NAME = 'season-files';
const AUTH_MARKER_KEY = 'wagnerway_authed_email_v1';

class CloudSync {
  constructor() {
    this.client = null;
    this.user = null;
    this.offlineEmail = null;
    const { supabaseUrl, supabaseAnonKey } = store.getSettings();
    this.status = supabaseUrl && supabaseAnonKey ? 'initializing' : 'local';
    // 'local' | 'initializing' | 'signed_out' | 'offline_authed' | 'syncing' | 'online' | 'error'
    this.lastError = '';
    this.channel = null;
    this.statusListeners = new Set();
  }

  isConfigured() {
    const { supabaseUrl, supabaseAnonKey } = store.getSettings();
    return Boolean(supabaseUrl && supabaseAnonKey);
  }

  isAuthenticated() {
    if (!this.isConfigured()) return true;
    return Boolean(this.user || this.offlineEmail);
  }

  onStatusChange(fn) {
    this.statusListeners.add(fn);
    return () => this.statusListeners.delete(fn);
  }

  setStatus(status, err = '') {
    this.status = status;
    this.lastError = err;
    this.statusListeners.forEach((fn) => fn(this.status, this.user, this.lastError));
  }

  async init() {
    const { supabaseUrl, supabaseAnonKey } = store.getSettings();
    if (!supabaseUrl || !supabaseAnonKey) {
      this.client = null;
      this.user = null;
      this.offlineEmail = null;
      this.setStatus('local');
      return false;
    }

    this.setStatus('initializing');
    try {
      const mod = await import(SUPABASE_CDN);
      this.client = mod.createClient(supabaseUrl.trim(), supabaseAnonKey.trim());
      const { data } = await this.client.auth.getSession();
      this.user = data?.session?.user || null;

      this.client.auth.onAuthStateChange((_event, session) => {
        this.user = session?.user || null;
        if (this.user) {
          this.offlineEmail = null;
          localStorage.setItem(AUTH_MARKER_KEY, this.user.email || 'family');
          this.syncNow();
          this.subscribeRealtime();
        } else {
          this.unsubscribeRealtime();
          this.offlineEmail = null;
          localStorage.removeItem(AUTH_MARKER_KEY);
          this.setStatus('signed_out');
        }
      });

      if (this.user) {
        this.offlineEmail = null;
        localStorage.setItem(AUTH_MARKER_KEY, this.user.email || 'family');
        await this.syncNow();
        this.subscribeRealtime();
      } else {
        localStorage.removeItem(AUTH_MARKER_KEY);
        this.setStatus('signed_out');
      }
      return true;
    } catch (err) {
      const cachedEmail = localStorage.getItem(AUTH_MARKER_KEY);
      if (cachedEmail) {
        this.offlineEmail = cachedEmail;
        this.setStatus('offline_authed');
        return true;
      }
      this.setStatus('signed_out', err.message || 'Unable to reach cloud sign-in.');
      return false;
    }
  }

  async signIn(email, password) {
    if (!this.client) await this.init();
    if (!this.client) throw new Error('Could not connect to cloud login. Check your internet connection.');
    const { data, error } = await this.client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    this.user = data.user;
    this.offlineEmail = null;
    localStorage.setItem(AUTH_MARKER_KEY, this.user.email || email);
    await this.syncNow();
    this.subscribeRealtime();
    return data.user;
  }

  async signOut() {
    if (this.client) {
      await this.client.auth.signOut();
    }
    this.unsubscribeRealtime();
    this.user = null;
    this.offlineEmail = null;
    localStorage.removeItem(AUTH_MARKER_KEY);
    store.clearLocalOnly();
    this.setStatus(this.isConfigured() ? 'signed_out' : 'local');
  }

  toRemoteRow(item) {
    return {
      id: item.id,
      user_id: this.user.id,
      month: item.month,
      category: item.category,
      title: item.title,
      price: item.price || '',
      summary: item.summary || '',
      website: item.website || '',
      maps_url: item.mapsUrl || '',
      event_date: item.eventDate || '',
      event_time: item.eventTime || '',
      prep_ahead_note: item.prepAheadNote || '',
      checklist: item.checklist || [],
      cover_file_id: item.coverFileId || null,
      pdf_file_id: item.pdfFileId || null,
      pdf_file_name: item.pdfFileName || '',
      completions: item.completions || {},
      created_at: item.createdAt || new Date().toISOString(),
      updated_at: item.updatedAt || new Date().toISOString()
    };
  }

  fromRemoteRow(row) {
    return {
      id: row.id,
      month: Number(row.month),
      category: row.category,
      title: row.title,
      price: row.price || '',
      summary: row.summary || '',
      website: row.website || '',
      mapsUrl: row.maps_url || '',
      eventDate: row.event_date || '',
      eventTime: row.event_time || '',
      prepAheadNote: row.prep_ahead_note || '',
      checklist: Array.isArray(row.checklist) ? row.checklist : [],
      coverFileId: row.cover_file_id || null,
      pdfFileId: row.pdf_file_id || null,
      pdfFileName: row.pdf_file_name || '',
      completions: row.completions || {},
      createdAt: row.created_at,
      updatedAt: row.updated_at
    };
  }

  storagePath(fileId) {
    return `${this.user.id}/${fileId}`;
  }

  async uploadFileIfNeeded(fileId) {
    if (!this.client || !this.user || !fileId) return;
    const local = await getLocalFile(fileId);
    if (!local || !local.blob) return;
    await this.client.storage.from(BUCKET_NAME).upload(this.storagePath(fileId), local.blob, {
      upsert: true,
      contentType: local.mimeType || local.blob.type || 'application/octet-stream'
    });
  }

  async ensureFileDownloaded(fileId, fallbackName = 'attachment') {
    if (!fileId) return null;
    const existing = await getLocalFile(fileId);
    if (existing) return existing;
    if (!this.client || !this.user) return null;
    const { data, error } = await this.client.storage.from(BUCKET_NAME).download(this.storagePath(fileId));
    if (error || !data) return null;
    return saveLocalFile(data, { id: fileId, name: fallbackName, mimeType: data.type });
  }

  async pushItem(item) {
    if (!this.client || !this.user) return;
    this.setStatus('syncing');
    try {
      await this.uploadItemFiles(item);
      const { error } = await this.client
        .from('season_items')
        .upsert(this.toRemoteRow(item), { onConflict: 'id' });
      if (error) throw error;
      this.setStatus('online');
    } catch (err) {
      this.setStatus('error', err.message || 'Sync upload failed.');
    }
  }

  async uploadItemFiles(item) {
    const fileIds = [item.coverFileId, item.pdfFileId];
    Object.values(item.completions || {}).forEach((c) => {
      if (c && c.photoFileId) fileIds.push(c.photoFileId);
    });
    for (const fid of fileIds) {
      if (fid) await this.uploadFileIfNeeded(fid);
    }
  }

  async deleteRemoteItem(id) {
    if (!this.client || !this.user) return;
    this.setStatus('syncing');
    try {
      const { error } = await this.client.from('season_items').delete().eq('id', id).eq('user_id', this.user.id);
      if (error) throw error;
      this.setStatus('online');
    } catch (err) {
      this.setStatus('error', err.message || 'Delete sync failed.');
    }
  }

  async syncNow() {
    if (!this.client || !this.user) return;
    this.setStatus('syncing');
    try {
      // 1. Delete locally removed items remotely
      if (store.state.deletedIds.length > 0) {
        await this.client
          .from('season_items')
          .delete()
          .eq('user_id', this.user.id)
          .in('id', store.state.deletedIds);
        store.state.deletedIds = [];
      }

      // 2. Pull remote items
      const { data: remoteRows, error: pullErr } = await this.client
        .from('season_items')
        .select('*')
        .eq('user_id', this.user.id);
      if (pullErr) throw pullErr;

      const remoteItems = (remoteRows || []).map((r) => this.fromRemoteRow(r));
      store.mergeRemoteItems(remoteItems);

      // 3. Push merged local items & files
      const allItems = store.getItems();
      for (const item of allItems) {
        await this.uploadItemFiles(item);
      }
      if (allItems.length > 0) {
        const rows = allItems.map((i) => this.toRemoteRow(i));
        const { error: pushErr } = await this.client.from('season_items').upsert(rows, { onConflict: 'id' });
        if (pushErr) throw pushErr;
      }

      // 4. Pull any missing files referenced by synced items in the background
      allItems.forEach((item) => {
        if (item.coverFileId) this.ensureFileDownloaded(item.coverFileId, 'cover.jpg');
        if (item.pdfFileId) this.ensureFileDownloaded(item.pdfFileId, item.pdfFileName || 'recipe.pdf');
        Object.values(item.completions || {}).forEach((c) => {
          if (c?.photoFileId) this.ensureFileDownloaded(c.photoFileId, 'memory.jpg');
        });
      });

      this.setStatus('online');
    } catch (err) {
      this.setStatus('error', err.message || 'Could not sync with Supabase.');
    }
  }

  subscribeRealtime() {
    if (!this.client || !this.user || this.channel) return;
    this.channel = this.client
      .channel('season-items-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'season_items', filter: `user_id=eq.${this.user.id}` },
        async (payload) => {
          if (payload.eventType === 'DELETE' && payload.old?.id) {
            store.state.items = store.state.items.filter((i) => i.id !== payload.old.id);
            store.persist({ type: 'remote_merge' });
            return;
          }
          if (payload.new) {
            const item = this.fromRemoteRow(payload.new);
            store.mergeRemoteItems([item]);
            if (item.coverFileId) await this.ensureFileDownloaded(item.coverFileId, 'cover.jpg');
            if (item.pdfFileId) await this.ensureFileDownloaded(item.pdfFileId, item.pdfFileName || 'recipe.pdf');
          }
        }
      )
      .subscribe();
  }

  unsubscribeRealtime() {
    if (this.channel && this.client) {
      this.client.removeChannel(this.channel);
      this.channel = null;
    }
  }
}

export const cloudSync = new CloudSync();

// Automatically push local changes when connected to Supabase
store.subscribe((_state, meta) => {
  if (!cloudSync.user || !meta) return;
  if (meta.type === 'upsert' && meta.item) {
    cloudSync.pushItem(meta.item);
  } else if (meta.type === 'delete' && meta.id) {
    cloudSync.deleteRemoteItem(meta.id);
  } else if (meta.type === 'bulk_upsert' || meta.type === 'clear_all') {
    cloudSync.syncNow();
  }
});
