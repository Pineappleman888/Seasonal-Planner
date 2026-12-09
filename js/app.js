import { CATEGORIES, CATEGORY_MAP, MONTHS, renderMonthArtSvg } from './constants.js';
import {
  uid,
  escapeHtml,
  safeUrl,
  getRollingMonths,
  formatEventDate,
  compressImageFile,
  buildCsvTemplate,
  exportItemsToCsv,
  parseCsvText,
  triggerFileDownload,
  downloadCalendarEvent,
  normalizeMmDd
} from './utils.js';
import { store, saveLocalFile, getFileObjectUrl } from './db.js';
import { cloudSync } from './sync.js';

const appEl = document.getElementById('app');
const modalRoot = document.getElementById('modal-root');
const toastRoot = document.getElementById('toast-root');

const CURRENT_MONTH = new Date().getMonth();
const CURRENT_YEAR = new Date().getFullYear();

const ui = {
  view: 'home', // 'home' | 'month' | 'category' | 'detail'
  monthIndex: CURRENT_MONTH,
  categoryId: 'activity',
  itemId: null,
  activeYear: CURRENT_YEAR,
  searchQuery: '',
  filter: 'all', // 'all' | 'todo' | 'done' | 'dated' | 'prep'
  previousView: 'home'
};

/* ---------- Icons (inline lightweight SVG) ---------- */

const ICONS = {
  plus: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>`,
  settings: `<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.85 1 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>`,
  search: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.65" y2="16.65"/></svg>`,
  back: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>`,
  chevron: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>`,
  check: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>`,
  close: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  map: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  link: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  calendar: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>`,
  edit: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  trash: `<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>`,
  refresh: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`
};

/* ---------- Toast ---------- */

function showToast(message, actionLabel = '', onAction = null) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = `
    <span>${escapeHtml(message)}</span>
    ${actionLabel ? `<button class="toast-action" type="button">${escapeHtml(actionLabel)}</button>` : ''}
  `;
  if (actionLabel && onAction) {
    el.querySelector('.toast-action').addEventListener('click', () => {
      onAction();
      el.remove();
    });
  }
  toastRoot.innerHTML = '';
  toastRoot.appendChild(el);
  setTimeout(() => {
    if (el.isConnected) el.remove();
  }, 4200);
}

/* ---------- Modal Helper ---------- */

function closeModal() {
  modalRoot.classList.remove('open');
  modalRoot.setAttribute('aria-hidden', 'true');
  modalRoot.innerHTML = '';
}

function openModal(title, bodyHtml, footHtml = '', onMount = null) {
  modalRoot.innerHTML = `
    <div class="modal-sheet" role="dialog" aria-modal="true" aria-label="${escapeHtml(title)}">
      <div class="modal-head">
        <h2>${escapeHtml(title)}</h2>
        <button class="icon-btn" type="button" data-close-modal aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="modal-body">${bodyHtml}</div>
      ${footHtml ? `<div class="modal-foot">${footHtml}</div>` : ''}
    </div>
  `;
  modalRoot.classList.add('open');
  modalRoot.setAttribute('aria-hidden', 'false');

  modalRoot.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', closeModal);
  });
  modalRoot.onclick = (e) => {
    if (e.target === modalRoot) closeModal();
  };
  if (onMount) onMount(modalRoot.querySelector('.modal-sheet'));
}

/* ---------- Stats Helpers ---------- */

function getMonthStats(monthIndex, year) {
  const items = store.getItems().filter((i) => i.month === monthIndex);
  const done = items.filter((i) => store.isDoneForYear(i, year)).length;
  return { total: items.length, done, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
}

function getCategoryStats(monthIndex, categoryId, year) {
  const items = store.getItems().filter((i) => i.month === monthIndex && i.category === categoryId);
  const done = items.filter((i) => store.isDoneForYear(i, year)).length;
  return { items, total: items.length, done, pct: items.length ? Math.round((done / items.length) * 100) : 0 };
}

function getYearOptions() {
  const years = new Set([CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1]);
  store.getItems().forEach((item) => {
    Object.keys(item.completions || {}).forEach((y) => {
      const n = Number(y);
      if (!Number.isNaN(n)) years.add(n);
    });
  });
  return Array.from(years).sort((a, b) => b - a);
}

function syncLabel() {
  switch (cloudSync.status) {
    case 'online':
      return { text: 'Cloud synced', dotClass: 'online' };
    case 'syncing':
      return { text: 'Syncing…', dotClass: 'syncing' };
    case 'offline_authed':
      return { text: 'Offline · Syncs when online', dotClass: '' };
    case 'signed_out':
      return { text: 'Sign in required', dotClass: '' };
    case 'error':
      return { text: 'Sync issue · Tap settings', dotClass: '' };
    default:
      return { text: 'Saved on device', dotClass: '' };
  }
}

function renderAuthGateView() {
  const settings = store.getSettings();
  const isLoading = cloudSync.status === 'initializing';

  if (isLoading) {
    return `
      <main class="auth-gate">
        <div class="auth-card">
          <div class="auth-brand">
            <img class="auth-logo" src="./icons/icon.svg" alt="WagnerWay icon" />
            <h1 class="auth-title">${escapeHtml(settings.familyName)}</h1>
            <p class="auth-sub">Checking your family session…</p>
          </div>
        </div>
      </main>
    `;
  }

  return `
    <main class="auth-gate">
      <div class="auth-card">
        <div class="auth-brand">
          <img class="auth-logo" src="./icons/icon.svg" alt="WagnerWay icon" />
          <h1 class="auth-title">${escapeHtml(settings.familyName)}</h1>
          <p class="auth-sub">${escapeHtml(settings.subtitle)} · Private Family Login</p>
        </div>

        <div id="auth-error" class="auth-error" style="${cloudSync.lastError ? '' : 'display:none;'}">${escapeHtml(cloudSync.lastError || '')}</div>

        <form id="auth-gate-form" style="display:flex; flex-direction:column; gap:13px;">
          <div class="field">
            <label for="gate-email">Email</label>
            <input class="input" id="gate-email" type="email" autocomplete="email" required placeholder="family@example.com" />
          </div>
          <div class="field">
            <label for="gate-pass">Password</label>
            <input class="input" id="gate-pass" type="password" autocomplete="current-password" required placeholder="••••••••" />
          </div>
          <button class="pill-btn primary" type="submit" id="gate-submit-btn" style="width:100%; margin-top:4px;">Sign In</button>
        </form>

        <p class="auth-foot">Sign in once on each phone to keep your seasonal traditions synced privately.</p>
      </div>
    </main>
  `;
}

/* ---------- Async Hydrate Local Blobs (Covers, PDFs, Memory Photos) ---------- */

async function hydrateMediaElements() {
  const nodes = appEl.querySelectorAll('[data-file-id]');
  for (const node of nodes) {
    const fileId = node.getAttribute('data-file-id');
    const kind = node.getAttribute('data-file-kind');
    if (!fileId) continue;

    let url = await getFileObjectUrl(fileId);
    if (!url && cloudSync.user) {
      await cloudSync.ensureFileDownloaded(fileId);
      url = await getFileObjectUrl(fileId);
    }
    if (!url) continue;

    if (kind === 'img') {
      node.src = url;
      node.style.display = 'block';
    } else if (kind === 'pdf-frame') {
      node.src = url;
    } else if (kind === 'pdf-link') {
      node.href = url;
    }
  }
}

/* ---------- Navigation ---------- */

function goHome() {
  ui.view = 'home';
  ui.itemId = null;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function goMonth(monthIndex) {
  ui.view = 'month';
  ui.monthIndex = monthIndex;
  ui.itemId = null;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function goCategory(monthIndex, categoryId) {
  ui.view = 'category';
  ui.monthIndex = monthIndex;
  ui.categoryId = categoryId;
  ui.filter = 'all';
  ui.itemId = null;
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

function goDetail(itemId, fromView = ui.view) {
  const item = store.getItem(itemId);
  if (!item) return;
  ui.previousView = fromView;
  ui.monthIndex = item.month;
  ui.categoryId = item.category;
  ui.itemId = itemId;
  ui.view = 'detail';
  render();
  window.scrollTo({ top: 0, behavior: 'instant' });
}

/* ---------- Reusable Row Renderer ---------- */

function renderItemRow(item, { showMonthCat = false } = {}) {
  const done = store.isDoneForYear(item, ui.activeYear);
  const doneYears = Object.entries(item.completions || {})
    .filter(([, v]) => v && v.done)
    .map(([y]) => y);
  const checkTotal = (item.checklist || []).length;
  const checkDone = (item.checklist || []).filter((c) => c.done).length;
  const monthObj = MONTHS[item.month];
  const catObj = CATEGORY_MAP[item.category];

  return `
    <div class="item-row ${done ? 'done' : ''}" data-item-row="${escapeHtml(item.id)}">
      <button
        class="check-toggle ${done ? 'checked' : ''}"
        type="button"
        data-toggle-item="${escapeHtml(item.id)}"
        aria-label="${done ? 'Mark incomplete' : 'Mark complete'}"
      >
        ${done ? ICONS.check : ''}
      </button>

      <div class="item-main" data-open-item="${escapeHtml(item.id)}" role="button" tabindex="0">
        <div class="item-title">${escapeHtml(item.title)}</div>
        <div class="item-tags">
          ${showMonthCat ? `<span class="tag">${escapeHtml(monthObj.abbr)} · ${catObj.emoji} ${escapeHtml(catObj.singular)}</span>` : ''}
          ${item.eventDate ? `<span class="tag date">📅 ${escapeHtml(formatEventDate(item.eventDate, item.eventTime))}</span>` : ''}
          ${item.price ? `<span class="tag">${escapeHtml(item.price)}</span>` : ''}
          ${item.prepAheadNote ? `<span class="tag prep">⏰ Prep early</span>` : ''}
          ${item.pdfFileId ? `<span class="tag pdf">📄 PDF</span>` : ''}
          ${checkTotal > 0 ? `<span class="tag">☑ ${checkDone}/${checkTotal}</span>` : ''}
          ${doneYears.length > 0 ? `<span class="tag history">★ ${doneYears.length} ${doneYears.length === 1 ? 'yr' : 'yrs'}</span>` : ''}
        </div>
      </div>

      ${item.coverFileId ? `<img class="item-thumb" style="display:none" data-file-id="${escapeHtml(item.coverFileId)}" data-file-kind="img" alt="" />` : ''}
      <span class="row-chevron" data-open-item="${escapeHtml(item.id)}">${ICONS.chevron}</span>
    </div>
  `;
}

/* ---------- Views ---------- */

function renderHomeView() {
  const settings = store.getSettings();
  const sync = syncLabel();
  const years = getYearOptions();
  const rollingMonths = getRollingMonths(CURRENT_MONTH);
  const query = ui.searchQuery.trim().toLowerCase();

  let mainContent = '';
  if (query) {
    const matches = store.getItems().filter((item) => {
      const hay = [
        item.title,
        item.summary,
        item.price,
        item.prepAheadNote,
        MONTHS[item.month]?.name,
        CATEGORY_MAP[item.category]?.label,
        ...(item.checklist || []).map((c) => c.text)
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(query);
    });

    mainContent = `
      <div class="section-heading-row">
        <h2 class="section-heading">Search Results</h2>
        <span class="section-meta">${matches.length} found</span>
      </div>
      ${
        matches.length
          ? `<div class="items-stack">${matches.map((i) => renderItemRow(i, { showMonthCat: true })).join('')}</div>`
          : `<div class="empty-state"><h3>No matching activities</h3><p>Try another word or add "${escapeHtml(ui.searchQuery.trim())}" as a new seasonal item.</p><button class="pill-btn primary sm" type="button" data-open-add>+ Add Item</button></div>`
      }
    `;
  } else {
    const totalAll = store.getItems().length;
    const doneAll = store.getItems().filter((i) => store.isDoneForYear(i, ui.activeYear)).length;

    mainContent = `
      <div class="section-heading-row">
        <h2 class="section-heading">Rolling Year · ${ui.activeYear}</h2>
        <span class="section-meta">${doneAll}/${totalAll} done</span>
      </div>
      <div class="month-grid">
        ${rollingMonths
          .map((m, pos) => {
            const stats = getMonthStats(m.index, ui.activeYear);
            const isCurrent = pos === 0;
            return `
              <button class="month-card ${isCurrent ? 'is-current' : ''}" type="button" data-open-month="${m.index}">
                <div class="month-art">${renderMonthArtSvg(m)}</div>
                <div class="month-scrim"></div>
                <div class="month-card-top">
                  <div>
                    <div class="month-abbr">${m.abbr}</div>
                    <div class="month-name">${m.name}</div>
                    <div class="month-holiday">${m.holiday}</div>
                  </div>
                  ${isCurrent ? `<span class="this-month-badge">This Month</span>` : ''}
                </div>
                <div class="month-progress-wrap">
                  <div class="month-progress-text">
                    <span>${stats.total ? `${stats.done}/${stats.total} done` : 'No items yet'}</span>
                    <span>${stats.total ? `${stats.pct}%` : ''}</span>
                  </div>
                  <div class="progress-track">
                    <div class="progress-fill" style="width:${stats.pct}%"></div>
                  </div>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
    `;
  }

  return `
    <header class="top-bar">
      <div class="brand-block">
        <h1 class="brand-title">${escapeHtml(settings.familyName)}</h1>
        <p class="brand-sub">
          <span class="sync-dot ${sync.dotClass}"></span>
          <span>${escapeHtml(settings.subtitle)} · ${escapeHtml(sync.text)}</span>
        </p>
      </div>
      <div class="top-actions">
        <div class="year-select-wrap">
          <select class="year-select" id="year-select" aria-label="Tracking year">
            ${years.map((y) => `<option value="${y}" ${y === ui.activeYear ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
        </div>
        <button class="icon-btn primary" type="button" data-open-add aria-label="Add activity">${ICONS.plus}</button>
        <button class="icon-btn" type="button" data-open-settings aria-label="Settings and backup">${ICONS.settings}</button>
      </div>
    </header>

    <div class="search-row">
      <div class="search-box">
        ${ICONS.search}
        <input
          id="global-search"
          class="search-input"
          type="search"
          placeholder="Search traditions, recipes, crafts…"
          value="${escapeHtml(ui.searchQuery)}"
          autocomplete="off"
        />
        ${ui.searchQuery ? `<button class="search-clear" type="button" id="clear-search" aria-label="Clear search">${ICONS.close}</button>` : ''}
      </div>
      <button class="pill-btn soft" type="button" data-pick-random="${CURRENT_MONTH}" title="Pick a random activity for ${MONTHS[CURRENT_MONTH].name}">🎲 Pick</button>
    </div>

    ${mainContent}
  `;
}

function renderMonthView() {
  const month = MONTHS[ui.monthIndex];
  const stats = getMonthStats(month.index, ui.activeYear);
  const monthItems = store.getItems().filter((i) => i.month === month.index);
  const datedItems = monthItems
    .filter((i) => i.eventDate)
    .sort((a, b) => a.eventDate.localeCompare(b.eventDate));

  const nextMonthIndex = (month.index + 1) % 12;
  const nextMonth = MONTHS[nextMonthIndex];
  const prepItems = store.getItems().filter((i) => i.month === nextMonthIndex && i.prepAheadNote);

  return `
    <div class="sub-header">
      <button class="back-btn" type="button" data-go-home>${ICONS.back} All Months</button>
      <div class="top-actions">
        <div class="year-select-wrap">
          <select class="year-select" id="year-select" aria-label="Tracking year">
            ${getYearOptions().map((y) => `<option value="${y}" ${y === ui.activeYear ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
        </div>
        <button class="icon-btn" type="button" data-open-settings aria-label="Settings">${ICONS.settings}</button>
      </div>
    </div>

    <section class="month-hero">
      <div class="month-art">${renderMonthArtSvg(month)}</div>
      <div class="month-scrim"></div>
      <div class="month-hero-top">
        <div>
          <h1 class="month-hero-title">${month.name}</h1>
          <p class="month-hero-sub">${month.holiday} · ${stats.done}/${stats.total} completed in ${ui.activeYear}</p>
        </div>
        ${month.index === CURRENT_MONTH ? `<span class="this-month-badge">This Month</span>` : ''}
      </div>
      <div class="progress-track" style="margin-top:12px;">
        <div class="progress-fill" style="width:${stats.pct}%"></div>
      </div>
      <div class="month-hero-actions">
        <button class="hero-chip-btn solid" type="button" data-open-add>+ Add to ${month.abbr}</button>
        <button class="hero-chip-btn" type="button" data-pick-random="${month.index}">🎲 Pick For Us</button>
        <button class="hero-chip-btn" type="button" data-reset-month="${month.index}">${ICONS.refresh} Reset ${ui.activeYear}</button>
      </div>
    </section>

    ${
      datedItems.length
        ? `
      <section class="callout-card">
        <div class="callout-header">
          <h2 class="callout-title">📅 Fixed Dates in ${month.name}</h2>
          <span class="section-meta">Don't miss these</span>
        </div>
        <div class="mini-list">
          ${datedItems
            .map((item) => {
              const done = store.isDoneForYear(item, ui.activeYear);
              return `
                <button class="mini-row" type="button" data-open-item="${escapeHtml(item.id)}">
                  <div class="mini-row-left">
                    <div class="mini-row-title">${done ? '✅ ' : ''}${escapeHtml(item.title)}</div>
                    <div class="mini-row-sub">${CATEGORY_MAP[item.category].emoji} ${CATEGORY_MAP[item.category].singular}${item.price ? ` · ${escapeHtml(item.price)}` : ''}</div>
                  </div>
                  <span class="date-pill">${escapeHtml(formatEventDate(item.eventDate, item.eventTime))}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </section>
    `
        : ''
    }

    <div class="section-heading-row">
      <h2 class="section-heading">Categories</h2>
      <span class="section-meta">Tap a category to check off items</span>
    </div>

    <div class="category-list">
      ${CATEGORIES.map((cat) => {
        const cStats = getCategoryStats(month.index, cat.id, ui.activeYear);
        const remaining = cStats.total - cStats.done;
        const isAllDone = cStats.total > 0 && remaining === 0;
        return `
          <button class="category-card" type="button" data-open-category="${cat.id}">
            <div class="category-icon" style="background:${cat.tint}; color:${cat.color};">${cat.emoji}</div>
            <div class="category-body">
              <div class="category-top">
                <span class="category-name">${cat.label}</span>
                <span class="category-ratio ${isAllDone ? 'complete' : ''}">${cStats.done}/${cStats.total}</span>
              </div>
              <div class="progress-track light">
                <div class="progress-fill" style="width:${cStats.pct}%; background:${isAllDone ? 'var(--success)' : cat.color};"></div>
              </div>
              <div class="category-sub">
                ${
                  cStats.total === 0
                    ? 'Tap to add your first item'
                    : isAllDone
                    ? `All ${cStats.total} completed for ${ui.activeYear}!`
                    : `${remaining} left to enjoy`
                }
              </div>
            </div>
            <span class="row-chevron">${ICONS.chevron}</span>
          </button>
        `;
      }).join('')}
    </div>

    ${
      prepItems.length
        ? `
      <section class="callout-card prep">
        <div class="callout-header">
          <h2 class="callout-title">⏰ Prep Ahead for ${nextMonth.name}</h2>
          <span class="section-meta">${prepItems.length} reminder${prepItems.length > 1 ? 's' : ''}</span>
        </div>
        <div class="mini-list">
          ${prepItems
            .map(
              (item) => `
              <button class="mini-row" type="button" data-open-item="${escapeHtml(item.id)}">
                <div class="mini-row-left">
                  <div class="mini-row-title">${escapeHtml(item.title)}</div>
                  <div class="mini-row-sub">${escapeHtml(item.prepAheadNote)}</div>
                </div>
                <span class="prep-pill">${nextMonth.abbr}</span>
              </button>
            `
            )
            .join('')}
        </div>
      </section>
    `
        : ''
    }
  `;
}

function renderCategoryView() {
  const month = MONTHS[ui.monthIndex];
  const cat = CATEGORY_MAP[ui.categoryId];
  const stats = getCategoryStats(month.index, cat.id, ui.activeYear);

  const filtered = stats.items
    .filter((item) => {
      const done = store.isDoneForYear(item, ui.activeYear);
      if (ui.filter === 'todo') return !done;
      if (ui.filter === 'done') return done;
      if (ui.filter === 'dated') return Boolean(item.eventDate);
      if (ui.filter === 'prep') return Boolean(item.prepAheadNote);
      return true;
    })
    .sort((a, b) => {
      const aDone = store.isDoneForYear(a, ui.activeYear) ? 1 : 0;
      const bDone = store.isDoneForYear(b, ui.activeYear) ? 1 : 0;
      if (aDone !== bDone) return aDone - bDone;
      if (a.eventDate && b.eventDate) return a.eventDate.localeCompare(b.eventDate);
      if (a.eventDate) return -1;
      if (b.eventDate) return 1;
      return a.title.localeCompare(b.title);
    });

  const filters = [
    { id: 'all', label: `All (${stats.total})` },
    { id: 'todo', label: `To Do (${stats.total - stats.done})` },
    { id: 'done', label: `Done (${stats.done})` },
    { id: 'dated', label: 'Fixed Date' },
    { id: 'prep', label: 'Prep Ahead' }
  ];

  return `
    <div class="sub-header">
      <button class="back-btn" type="button" data-open-month="${month.index}">${ICONS.back} ${month.name}</button>
      <button class="pill-btn primary sm" type="button" data-open-add>+ Add ${cat.singular}</button>
    </div>

    <div class="callout-card">
      <div style="display:flex; align-items:center; justify-content:space-between; gap:10px; margin-bottom:10px;">
        <div style="display:flex; align-items:center; gap:10px;">
          <div class="category-icon" style="width:42px; height:42px; font-size:1.25rem; background:${cat.tint}; color:${cat.color};">${cat.emoji}</div>
          <div>
            <div style="font-weight:700; font-size:1.1rem;">${month.name} · ${cat.label}</div>
            <div style="font-size:0.8rem; color:var(--ink-muted);">Tracking for ${ui.activeYear}</div>
          </div>
        </div>
        <span class="category-ratio ${stats.total > 0 && stats.done === stats.total ? 'complete' : ''}">${stats.done}/${stats.total}</span>
      </div>
      <div class="progress-track light">
        <div class="progress-fill" style="width:${stats.pct}%; background:${cat.color};"></div>
      </div>
    </div>

    <div class="filter-row">
      ${filters
        .map(
          (f) => `
          <button class="filter-chip ${ui.filter === f.id ? 'active' : ''}" type="button" data-set-filter="${f.id}">
            ${f.label}
          </button>
        `
        )
        .join('')}
    </div>

    ${
      filtered.length
        ? `<div class="items-stack">${filtered.map((item) => renderItemRow(item)).join('')}</div>`
        : `
      <div class="empty-state">
        <div style="font-size:2rem;">${cat.emoji}</div>
        <h3>${stats.total === 0 ? `No ${cat.label.toLowerCase()} for ${month.name} yet` : 'Nothing in this filter'}</h3>
        <p>${stats.total === 0 ? 'Add your favorite family ideas, recipes, or traditions here.' : 'Switch filters above or add a new item.'}</p>
        <button class="pill-btn primary sm" type="button" data-open-add>+ Add ${cat.singular}</button>
      </div>
    `
    }
  `;
}

function renderDetailView() {
  const item = store.getItem(ui.itemId);
  if (!item) {
    goHome();
    return '';
  }

  const month = MONTHS[item.month];
  const cat = CATEGORY_MAP[item.category];
  const done = store.isDoneForYear(item, ui.activeYear);
  const checklist = item.checklist || [];
  const checkDone = checklist.filter((c) => c.done).length;

  const memoryYears = Object.entries(item.completions || {})
    .filter(([, entry]) => entry && (entry.done || entry.note || entry.photoFileId))
    .sort(([a], [b]) => Number(b) - Number(a));

  const hasActions = item.mapsUrl || item.website || item.eventDate;

  return `
    <div class="sub-header">
      <button class="back-btn" type="button" data-back-from-detail>${ICONS.back} Back</button>
      <div class="top-actions">
        <button class="icon-btn" type="button" data-edit-item="${escapeHtml(item.id)}" aria-label="Edit">${ICONS.edit}</button>
        <button class="icon-btn" type="button" data-delete-item="${escapeHtml(item.id)}" aria-label="Delete" style="color:var(--danger);">${ICONS.trash}</button>
      </div>
    </div>

    <article class="detail-card">
      ${
        item.coverFileId
          ? `<img class="detail-cover" style="display:none" data-file-id="${escapeHtml(item.coverFileId)}" data-file-kind="img" alt="${escapeHtml(item.title)}" />`
          : ''
      }

      <div class="detail-body">
        <div>
          <div class="detail-badges">
            <span class="tag">${month.name}</span>
            <span class="tag" style="background:${cat.tint}; color:${cat.color};">${cat.emoji} ${cat.singular}</span>
            ${item.price ? `<span class="tag">💵 ${escapeHtml(item.price)}</span>` : ''}
            ${item.eventDate ? `<span class="tag date">📅 ${escapeHtml(formatEventDate(item.eventDate, item.eventTime))}</span>` : ''}
          </div>
          <h1 class="detail-title" style="margin-top:8px;">${escapeHtml(item.title)}</h1>
        </div>

        <div class="detail-complete-bar ${done ? 'done' : ''}">
          <div style="display:flex; align-items:center; gap:11px;">
            <button class="check-toggle ${done ? 'checked' : ''}" type="button" data-toggle-item="${escapeHtml(item.id)}">
              ${done ? ICONS.check : ''}
            </button>
            <div>
              <div style="font-weight:700; font-size:0.95rem;">${done ? `Completed in ${ui.activeYear}!` : `Mark done for ${ui.activeYear}`}</div>
              <div style="font-size:0.78rem; color:var(--ink-muted);">${done ? 'Saved to your yearly tradition log' : 'Tap to check off for this year'}</div>
            </div>
          </div>
          <button class="pill-btn soft sm" type="button" data-open-memory="${escapeHtml(item.id)}" data-memory-year="${ui.activeYear}">
            ${item.completions?.[String(ui.activeYear)]?.note ? 'Edit Memory' : '+ Memory'}
          </button>
        </div>

        ${
          item.prepAheadNote
            ? `<div class="prep-banner"><span>⏰</span><div><strong>Prep Ahead:</strong> ${escapeHtml(item.prepAheadNote)}</div></div>`
            : ''
        }

        ${
          hasActions
            ? `
          <div class="action-grid">
            ${
              item.mapsUrl
                ? `<a class="action-tile" href="${escapeHtml(safeUrl(item.mapsUrl))}" target="_blank" rel="noopener noreferrer">${ICONS.map} Directions</a>`
                : ''
            }
            ${
              item.website
                ? `<a class="action-tile" href="${escapeHtml(safeUrl(item.website))}" target="_blank" rel="noopener noreferrer">${ICONS.link} Website</a>`
                : ''
            }
            ${
              item.eventDate
                ? `<button class="action-tile" type="button" data-download-ics="${escapeHtml(item.id)}">${ICONS.calendar} Add to Calendar</button>`
                : ''
            }
          </div>
        `
            : ''
        }

        ${
          item.summary
            ? `
          <section class="detail-section">
            <div class="detail-section-head"><h3>Overview &amp; Notes</h3></div>
            <p class="detail-summary">${escapeHtml(item.summary)}</p>
          </section>
        `
            : ''
        }

        <section class="detail-section">
          <div class="detail-section-head">
            <h3>📄 ${item.category === 'food' ? 'Recipe PDF' : 'Attachment / Printable PDF'}</h3>
            <label class="pill-btn soft sm" style="cursor:pointer;">
              ${item.pdfFileId ? 'Replace PDF' : '+ Attach PDF'}
              <input type="file" accept="application/pdf" id="quick-pdf-upload" hidden />
            </label>
          </div>
          ${
            item.pdfFileId
              ? `
            <div class="pdf-box">
              <div class="pdf-toolbar">
                <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(item.pdfFileName || 'Attached Recipe.pdf')}</span>
                <a class="pill-btn primary sm" data-file-id="${escapeHtml(item.pdfFileId)}" data-file-kind="pdf-link" target="_blank" rel="noopener noreferrer">Open Full PDF</a>
              </div>
              <iframe class="pdf-frame" data-file-id="${escapeHtml(item.pdfFileId)}" data-file-kind="pdf-frame" title="PDF Preview"></iframe>
            </div>
          `
              : `<p class="helper-text">Upload a saved recipe PDF or craft printable to view it right here anytime.</p>`
          }
        </section>

        <section class="detail-section">
          <div class="detail-section-head">
            <h3>☑ ${cat.checklistLabel} ${checklist.length ? `(${checkDone}/${checklist.length})` : ''}</h3>
            ${checkDone > 0 ? `<button class="pill-btn soft sm" type="button" data-reset-checklist="${escapeHtml(item.id)}">Uncheck all</button>` : ''}
          </div>
          ${
            checklist.length
              ? `
            <div class="subcheck-list">
              ${checklist
                .map(
                  (c) => `
                <label class="subcheck-row ${c.done ? 'checked' : ''}">
                  <input type="checkbox" ${c.done ? 'checked' : ''} data-toggle-subcheck="${escapeHtml(c.id)}" />
                  <span style="flex:1;">${escapeHtml(c.text)}</span>
                  <button type="button" data-remove-subcheck="${escapeHtml(c.id)}" aria-label="Remove item" style="color:var(--ink-soft); padding:4px;">${ICONS.close}</button>
                </label>
              `
                )
                .join('')}
            </div>
          `
              : `<p class="helper-text">Add ${cat.checklistLabel.toLowerCase()} so you can check them off at the store.</p>`
          }
          <form class="inline-add-form" id="inline-subcheck-form">
            <input class="input" type="text" id="inline-subcheck-input" placeholder="Add to ${cat.checklistLabel.toLowerCase()}…" />
            <button class="pill-btn primary sm" type="submit" style="height:auto;">Add</button>
          </form>
        </section>

        <section class="detail-section">
          <div class="detail-section-head">
            <h3>✨ Yearly Memory Log</h3>
            <button class="pill-btn soft sm" type="button" data-open-memory="${escapeHtml(item.id)}" data-memory-year="${ui.activeYear}">+ Log ${ui.activeYear}</button>
          </div>
          ${
            memoryYears.length
              ? `
            <div class="memory-list">
              ${memoryYears
                .map(
                  ([yr, entry]) => `
                <div class="memory-card">
                  <div class="memory-card-top">
                    <span class="memory-year-badge">${escapeHtml(yr)}${entry.done ? ' · Done' : ''}</span>
                    <button class="pill-btn soft sm" type="button" data-open-memory="${escapeHtml(item.id)}" data-memory-year="${escapeHtml(yr)}">Edit</button>
                  </div>
                  ${entry.note ? `<p class="memory-note">${escapeHtml(entry.note)}</p>` : `<p class="helper-text">Completed — tap Edit to add a quick family note or photo!</p>`}
                  ${
                    entry.photoFileId
                      ? `<img class="memory-photo" style="display:none" data-file-id="${escapeHtml(entry.photoFileId)}" data-file-kind="img" alt="Memory from ${escapeHtml(yr)}" />`
                      : ''
                  }
                </div>
              `
                )
                .join('')}
            </div>
          `
              : `<p class="helper-text">When you check this off each year, your family's history and optional notes/photos will collect right here.</p>`
          }
        </section>
      </div>
    </article>
  `;
}

/* ---------- Modals ---------- */

function openItemModal(existingItem = null) {
  const isEdit = Boolean(existingItem);
  const monthVal = existingItem ? existingItem.month : ui.view === 'home' ? CURRENT_MONTH : ui.monthIndex;
  const catVal = existingItem ? existingItem.category : ui.view === 'category' ? ui.categoryId : 'activity';
  const checklistText = (existingItem?.checklist || []).map((c) => c.text).join('\n');

  const body = `
    <form id="item-form" style="display:flex; flex-direction:column; gap:13px;">
      <div class="field-row">
        <div class="field">
          <label for="f-month">Month</label>
          <select class="select" id="f-month" required>
            ${MONTHS.map((m) => `<option value="${m.index}" ${m.index === monthVal ? 'selected' : ''}>${m.name}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label for="f-cat">Type</label>
          <select class="select" id="f-cat" required>
            ${CATEGORIES.map((c) => `<option value="${c.id}" ${c.id === catVal ? 'selected' : ''}>${c.emoji} ${c.singular}</option>`).join('')}
          </select>
        </div>
      </div>

      <div class="field">
        <label for="f-title">Name *</label>
        <input class="input" id="f-title" type="text" required placeholder="e.g., Holiday Lights Walk" value="${escapeHtml(existingItem?.title || '')}" />
      </div>

      <div class="field-row">
        <div class="field">
          <label for="f-price">Price</label>
          <input class="input" id="f-price" type="text" placeholder="Free, $20, $$…" value="${escapeHtml(existingItem?.price || '')}" />
        </div>
        <div class="field">
          <label for="f-date">Fixed Date (optional)</label>
          <input class="input" id="f-date" type="text" placeholder="MM-DD (e.g. 12-04)" value="${escapeHtml(existingItem?.eventDate || '')}" />
        </div>
      </div>

      <div class="field-row">
        <div class="field">
          <label for="f-time">Start Time (optional)</label>
          <input class="input" id="f-time" type="time" value="${escapeHtml(existingItem?.eventTime || '')}" />
        </div>
        <div class="field">
          <label for="f-prep">Prep Ahead Note (optional)</label>
          <input class="input" id="f-prep" type="text" placeholder="e.g., Book tickets 2 wks early" value="${escapeHtml(existingItem?.prepAheadNote || '')}" />
        </div>
      </div>

      <div class="field">
        <label for="f-summary">Summary / Notes</label>
        <textarea class="textarea" id="f-summary" placeholder="Short overview, parking tips, or kid-friendly notes…">${escapeHtml(existingItem?.summary || '')}</textarea>
      </div>

      <div class="field-row">
        <div class="field">
          <label for="f-website">Website Link</label>
          <input class="input" id="f-website" type="url" placeholder="https://…" value="${escapeHtml(existingItem?.website || '')}" />
        </div>
        <div class="field">
          <label for="f-maps">Google Maps Link</label>
          <input class="input" id="f-maps" type="url" placeholder="https://maps.google.com/…" value="${escapeHtml(existingItem?.mapsUrl || '')}" />
        </div>
      </div>

      <div class="field">
        <label for="f-checklist">Ingredients / Supplies / Packing List (one per line)</label>
        <textarea class="textarea" id="f-checklist" placeholder="Warm coats&#10;Thermos of cocoa&#10;Camera">${escapeHtml(checklistText)}</textarea>
      </div>

      <div class="field">
        <label>Cover Photo (optional · auto-compressed)</label>
        <div class="file-drop">
          <span id="cover-status">${existingItem?.coverFileId ? 'Photo attached ✓' : 'No cover photo'}</span>
          <div style="display:flex; gap:6px;">
            ${existingItem?.coverFileId ? `<button class="pill-btn danger sm" type="button" id="remove-cover-btn">Remove</button>` : ''}
            <label class="pill-btn soft sm" style="cursor:pointer;">Choose Photo<input type="file" accept="image/*" id="f-cover" hidden /></label>
          </div>
        </div>
      </div>

      <div class="field">
        <label>Recipe / Printable PDF (optional)</label>
        <div class="file-drop">
          <span id="pdf-status">${existingItem?.pdfFileId ? escapeHtml(existingItem.pdfFileName || 'PDF attached ✓') : 'No PDF attached'}</span>
          <div style="display:flex; gap:6px;">
            ${existingItem?.pdfFileId ? `<button class="pill-btn danger sm" type="button" id="remove-pdf-btn">Remove</button>` : ''}
            <label class="pill-btn soft sm" style="cursor:pointer;">Choose PDF<input type="file" accept="application/pdf" id="f-pdf" hidden /></label>
          </div>
        </div>
      </div>
    </form>
  `;

  const foot = `
    <button class="pill-btn soft sm" type="button" data-close-modal>Cancel</button>
    <button class="pill-btn primary sm" type="submit" form="item-form">${isEdit ? 'Save Changes' : 'Add Item'}</button>
  `;

  openModal(isEdit ? 'Edit Item' : 'Add Seasonal Item', body, foot, (sheet) => {
    let coverFileId = existingItem?.coverFileId || null;
    let pdfFileId = existingItem?.pdfFileId || null;
    let pdfFileName = existingItem?.pdfFileName || '';

    const coverInput = sheet.querySelector('#f-cover');
    const pdfInput = sheet.querySelector('#f-pdf');
    const removeCoverBtn = sheet.querySelector('#remove-cover-btn');
    const removePdfBtn = sheet.querySelector('#remove-pdf-btn');

    if (removeCoverBtn) {
      removeCoverBtn.addEventListener('click', () => {
        coverFileId = null;
        sheet.querySelector('#cover-status').textContent = 'Photo will be removed';
        removeCoverBtn.remove();
      });
    }
    if (removePdfBtn) {
      removePdfBtn.addEventListener('click', () => {
        pdfFileId = null;
        pdfFileName = '';
        sheet.querySelector('#pdf-status').textContent = 'PDF will be removed';
        removePdfBtn.remove();
      });
    }

    coverInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      sheet.querySelector('#cover-status').textContent = 'Compressing photo…';
      try {
        const compressed = await compressImageFile(file);
        const rec = await saveLocalFile(compressed, { name: file.name, mimeType: 'image/jpeg' });
        coverFileId = rec.id;
        sheet.querySelector('#cover-status').textContent = `Ready: ${file.name}`;
      } catch {
        sheet.querySelector('#cover-status').textContent = 'Could not read image';
      }
    });

    pdfInput.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const rec = await saveLocalFile(file, { name: file.name, mimeType: 'application/pdf' });
      pdfFileId = rec.id;
      pdfFileName = file.name;
      sheet.querySelector('#pdf-status').textContent = `Ready: ${file.name}`;
    });

    sheet.querySelector('#item-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const month = Number(sheet.querySelector('#f-month').value);
      const category = sheet.querySelector('#f-cat').value;
      const title = sheet.querySelector('#f-title').value.trim();
      if (!title) return;

      const rawLines = sheet
        .querySelector('#f-checklist')
        .value.split('\n')
        .map((s) => s.trim())
        .filter(Boolean);

      const prevMap = new Map((existingItem?.checklist || []).map((c) => [c.text.toLowerCase(), c]));
      const checklist = rawLines.map((text) => {
        const prev = prevMap.get(text.toLowerCase());
        return prev ? { ...prev, text } : { id: uid('chk'), text, done: false };
      });

      const payload = {
        month,
        category,
        title,
        price: sheet.querySelector('#f-price').value.trim(),
        eventDate: normalizeMmDd(sheet.querySelector('#f-date').value, month),
        eventTime: sheet.querySelector('#f-time').value.trim(),
        prepAheadNote: sheet.querySelector('#f-prep').value.trim(),
        summary: sheet.querySelector('#f-summary').value.trim(),
        website: sheet.querySelector('#f-website').value.trim(),
        mapsUrl: sheet.querySelector('#f-maps').value.trim(),
        checklist,
        coverFileId,
        pdfFileId,
        pdfFileName
      };

      if (isEdit) {
        store.updateItem(existingItem.id, payload);
        showToast('Saved changes');
      } else {
        const created = store.addItem(payload);
        showToast(`Added "${created.title}"`);
      }
      closeModal();
      render();
    });
  });
}

function openMemoryModal(itemId, year) {
  const item = store.getItem(itemId);
  if (!item) return;
  const existing = item.completions?.[String(year)] || {};

  const body = `
    <form id="memory-form" style="display:flex; flex-direction:column; gap:13px;">
      <p class="helper-text">Recording a family memory for <strong>${escapeHtml(item.title)}</strong> (${escapeHtml(year)}).</p>
      <div class="field">
        <label for="m-note">Memory Note</label>
        <textarea class="textarea" id="m-note" placeholder="e.g., Baby's first tree lighting! Loved the cocoa and sparkly lights.">${escapeHtml(existing.note || '')}</textarea>
      </div>
      <div class="field">
        <label>Memory Photo (optional · auto-compressed)</label>
        <div class="file-drop">
          <span id="mem-photo-status">${existing.photoFileId ? 'Photo attached ✓' : 'No photo yet'}</span>
          <div style="display:flex; gap:6px;">
            ${existing.photoFileId ? `<button class="pill-btn danger sm" type="button" id="remove-mem-photo">Remove</button>` : ''}
            <label class="pill-btn soft sm" style="cursor:pointer;">Add Photo<input type="file" accept="image/*" id="m-photo" hidden /></label>
          </div>
        </div>
      </div>
    </form>
  `;

  const foot = `
    <button class="pill-btn soft sm" type="button" data-close-modal>Cancel</button>
    <button class="pill-btn primary sm" type="submit" form="memory-form">Save Memory</button>
  `;

  openModal(`${year} Memory`, body, foot, (sheet) => {
    let photoFileId = existing.photoFileId || null;

    const removeBtn = sheet.querySelector('#remove-mem-photo');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        photoFileId = null;
        sheet.querySelector('#mem-photo-status').textContent = 'Photo will be removed';
        removeBtn.remove();
      });
    }

    sheet.querySelector('#m-photo').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      sheet.querySelector('#mem-photo-status').textContent = 'Compressing photo…';
      try {
        const compressed = await compressImageFile(file);
        const rec = await saveLocalFile(compressed, { name: file.name, mimeType: 'image/jpeg' });
        photoFileId = rec.id;
        sheet.querySelector('#mem-photo-status').textContent = `Ready: ${file.name}`;
      } catch {
        sheet.querySelector('#mem-photo-status').textContent = 'Could not read image';
      }
    });

    sheet.querySelector('#memory-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const note = sheet.querySelector('#m-note').value.trim();
      store.updateMemory(itemId, year, { note, photoFileId });
      closeModal();
      render();
      showToast(`Saved ${year} memory!`);
    });
  });
}

function openPickForUsModal(monthIndex) {
  const month = MONTHS[monthIndex];
  const candidates = store
    .getItems()
    .filter((i) => i.month === monthIndex && !store.isDoneForYear(i, ui.activeYear));

  if (candidates.length === 0) {
    showToast(`No uncompleted items left in ${month.name}!`);
    return;
  }

  let picked = candidates[Math.floor(Math.random() * candidates.length)];

  const renderBody = (item) => {
    const cat = CATEGORY_MAP[item.category];
    return `
      <div class="spotlight-box">
        <div class="spotlight-emoji">${cat.emoji}</div>
        <span class="tag" style="background:${cat.tint}; color:${cat.color};">${month.name} · ${cat.singular}</span>
        <h3 class="spotlight-title">${escapeHtml(item.title)}</h3>
        ${item.price ? `<span class="tag">${escapeHtml(item.price)}</span>` : ''}
        ${item.summary ? `<p class="helper-text" style="font-size:0.9rem; color:var(--ink-muted); max-width:400px;">${escapeHtml(item.summary)}</p>` : ''}
      </div>
    `;
  };

  const foot = `
    ${candidates.length > 1 ? `<button class="pill-btn soft sm" type="button" id="reroll-pick">🎲 Pick Another</button>` : ''}
    <button class="pill-btn primary sm" type="button" id="open-picked-item">Open Details</button>
  `;

  openModal(`Idea for ${month.name}`, renderBody(picked), foot, (sheet) => {
    const reroll = sheet.querySelector('#reroll-pick');
    if (reroll) {
      reroll.addEventListener('click', () => {
        const others = candidates.filter((c) => c.id !== picked.id);
        picked = others[Math.floor(Math.random() * others.length)] || candidates[0];
        sheet.querySelector('.modal-body').innerHTML = renderBody(picked);
      });
    }
    sheet.querySelector('#open-picked-item').addEventListener('click', () => {
      const targetId = picked.id;
      closeModal();
      goDetail(targetId, ui.view);
    });
  });
}

function openSettingsModal() {
  const settings = store.getSettings();
  const sync = syncLabel();

  const body = `
    <div class="settings-card">
      <h3>🏡 Family Title</h3>
      <div class="field-row">
        <div class="field">
          <label for="s-name">App Title</label>
          <input class="input" id="s-name" type="text" value="${escapeHtml(settings.familyName)}" />
        </div>
        <div class="field">
          <label for="s-sub">Subtitle</label>
          <input class="input" id="s-sub" type="text" value="${escapeHtml(settings.subtitle)}" />
        </div>
      </div>
      <div>
        <button class="pill-btn primary sm" type="button" id="save-brand-btn">Save Title</button>
      </div>
    </div>

    <div class="settings-card">
      <h3>📊 Spreadsheet (CSV) Import &amp; Export</h3>
      <p class="helper-text">Bulk-load a whole year from Excel or Google Sheets, or export your list anytime.</p>
      <div class="btn-row">
        <button class="pill-btn soft sm" type="button" id="dl-csv-template">Download CSV Template</button>
        <label class="pill-btn primary sm" style="cursor:pointer;">
          Import CSV
          <input type="file" accept=".csv,text/csv" id="import-csv-input" hidden />
        </label>
        <button class="pill-btn soft sm" type="button" id="export-csv-btn">Export CSV</button>
      </div>
    </div>

    <div class="settings-card">
      <h3>🛡️ Full Family Backup (JSON + Photos &amp; PDFs)</h3>
      <p class="helper-text">Downloads one complete backup file with every activity, yearly memory note, checklist, photo, and recipe PDF.</p>
      <div class="btn-row">
        <button class="pill-btn primary sm" type="button" id="export-json-btn">Download Full Backup</button>
        <label class="pill-btn soft sm" style="cursor:pointer;">
          Restore Backup
          <input type="file" accept="application/json,.json" id="import-json-input" hidden />
        </label>
      </div>
    </div>

    <div class="settings-card">
      <h3>☁️ Live Phone-to-Phone Sync (Free Supabase)</h3>
      <p class="helper-text">
        Status: <strong>${escapeHtml(sync.text)}</strong>
        ${cloudSync.user ? ` (${escapeHtml(cloudSync.user.email)})` : ''}
        ${cloudSync.lastError ? `<br/><span style="color:var(--danger);">${escapeHtml(cloudSync.lastError)}</span>` : ''}
      </p>
      <div class="field">
        <label for="sb-url">Supabase Project URL</label>
        <input class="input" id="sb-url" type="url" placeholder="https://your-project.supabase.co" value="${escapeHtml(settings.supabaseUrl || '')}" />
      </div>
      <div class="field">
        <label for="sb-key">Supabase Publishable Key</label>
        <input class="input" id="sb-key" type="password" placeholder="sb_publishable_…" value="${escapeHtml(settings.supabaseAnonKey || '')}" />
      </div>
      <div class="btn-row">
        <button class="pill-btn soft sm" type="button" id="save-sb-btn">Save Cloud Keys</button>
        ${cloudSync.user ? `<button class="pill-btn primary sm" type="button" id="sync-now-btn">Sync Now</button><button class="pill-btn danger sm" type="button" id="sb-signout-btn">Sign Out</button>` : ''}
      </div>

      ${
        !cloudSync.user
          ? `
        <div class="divider"></div>
        <div class="field-row">
          <div class="field">
            <label for="sb-email">Shared Family Email</label>
            <input class="input" id="sb-email" type="email" placeholder="family@example.com" />
          </div>
          <div class="field">
            <label for="sb-pass">Password</label>
            <input class="input" id="sb-pass" type="password" placeholder="••••••••" />
          </div>
        </div>
        <div class="btn-row">
          <button class="pill-btn primary sm" type="button" id="sb-signin-btn">Sign In</button>
        </div>
      `
          : ''
      }
    </div>

    <div class="settings-card">
      <h3>🧹 Manage Data</h3>
      <div class="btn-row">
        <button class="pill-btn danger sm" type="button" id="clear-all-btn">Clear All Items</button>
      </div>
    </div>
  `;

  openModal('Settings, Backup & Sync', body, `<button class="pill-btn primary sm" type="button" data-close-modal>Done</button>`, (sheet) => {
    sheet.querySelector('#save-brand-btn').addEventListener('click', () => {
      store.updateSettings({
        familyName: sheet.querySelector('#s-name').value.trim() || 'WagnerWay',
        subtitle: sheet.querySelector('#s-sub').value.trim() || 'Seasonal Planner'
      });
      render();
      showToast('Updated family title!');
    });

    sheet.querySelector('#dl-csv-template').addEventListener('click', () => {
      triggerFileDownload('wagnerway-template.csv', buildCsvTemplate(), 'text/csv;charset=utf-8');
      showToast('Downloaded CSV template');
    });

    sheet.querySelector('#export-csv-btn').addEventListener('click', () => {
      triggerFileDownload(
        `wagnerway-${new Date().toISOString().slice(0, 10)}.csv`,
        exportItemsToCsv(store.getItems()),
        'text/csv;charset=utf-8'
      );
      showToast('Exported CSV');
    });

    sheet.querySelector('#import-csv-input').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const text = await file.text();
      const parsed = parseCsvText(text);
      if (parsed.length === 0) {
        showToast('No valid rows found in CSV (check month & name columns).');
        return;
      }
      const { addedCount, skippedCount } = store.importItems(parsed);
      render();
      showToast(`Imported ${addedCount} item${addedCount === 1 ? '' : 's'}${skippedCount ? ` (${skippedCount} duplicates skipped)` : ''}`);
      closeModal();
    });

    sheet.querySelector('#export-json-btn').addEventListener('click', async () => {
      showToast('Building full backup…');
      const backup = await store.exportFullBackup();
      triggerFileDownload(
        `wagnerway-full-backup-${new Date().toISOString().slice(0, 10)}.json`,
        JSON.stringify(backup, null, 2),
        'application/json;charset=utf-8'
      );
      showToast('Full backup downloaded!');
    });

    sheet.querySelector('#import-json-input').addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      try {
        const parsed = JSON.parse(await file.text());
        if (!confirm(`Restore ${parsed.items?.length || 0} items from backup? This replaces your current list.`)) return;
        await store.importFullBackup(parsed);
        closeModal();
        render();
        showToast('Restored family backup!');
      } catch (err) {
        showToast(err.message || 'Could not read backup file.');
      }
    });

    sheet.querySelector('#save-sb-btn').addEventListener('click', async () => {
      store.updateSettings({
        supabaseUrl: sheet.querySelector('#sb-url').value.trim(),
        supabaseAnonKey: sheet.querySelector('#sb-key').value.trim()
      });
      await cloudSync.init();
      openSettingsModal();
      showToast('Saved Supabase settings');
    });

    const syncNowBtn = sheet.querySelector('#sync-now-btn');
    if (syncNowBtn) {
      syncNowBtn.addEventListener('click', async () => {
        await cloudSync.syncNow();
        render();
        openSettingsModal();
        showToast('Synced with cloud!');
      });
    }

    const signOutBtn = sheet.querySelector('#sb-signout-btn');
    if (signOutBtn) {
      signOutBtn.addEventListener('click', async () => {
        await cloudSync.signOut();
        closeModal();
        render();
        showToast('Signed out');
      });
    }

    const signInBtn = sheet.querySelector('#sb-signin-btn');
    if (signInBtn) {
      signInBtn.addEventListener('click', async () => {
        store.updateSettings({
          supabaseUrl: sheet.querySelector('#sb-url').value.trim(),
          supabaseAnonKey: sheet.querySelector('#sb-key').value.trim()
        });
        const email = sheet.querySelector('#sb-email').value.trim();
        const pass = sheet.querySelector('#sb-pass').value;
        if (!email || !pass) return showToast('Enter email and password.');
        try {
          await cloudSync.signIn(email, pass);
          closeModal();
          render();
          showToast('Signed in & synced!');
        } catch (err) {
          showToast(err.message || 'Sign in failed.');
        }
      });
    }

    sheet.querySelector('#clear-all-btn').addEventListener('click', () => {
      if (!confirm('Clear all items so you can start with a blank slate? (Download a backup first if you want to keep them.)')) {
        return;
      }
      store.clearAllItems();
      closeModal();
      goHome();
      showToast('Cleared all items');
    });
  });
}

/* ---------- Main Render & Event Wiring ---------- */

function render() {
  if (cloudSync.isConfigured() && (cloudSync.status === 'initializing' || !cloudSync.isAuthenticated())) {
    closeModal();
    appEl.innerHTML = renderAuthGateView();
    const authForm = appEl.querySelector('#auth-gate-form');
    if (authForm) {
      authForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = appEl.querySelector('#gate-email').value.trim();
        const pass = appEl.querySelector('#gate-pass').value;
        const submitBtn = appEl.querySelector('#gate-submit-btn');
        const errBox = appEl.querySelector('#auth-error');
        if (!email || !pass) return;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Signing in…';
        errBox.style.display = 'none';
        try {
          await cloudSync.signIn(email, pass);
          render();
          showToast('Welcome back!');
        } catch (err) {
          errBox.textContent = err.message || 'Invalid email or password.';
          errBox.style.display = 'block';
          submitBtn.disabled = false;
          submitBtn.textContent = 'Sign In';
        }
      });
    }
    return;
  }

  if (ui.view === 'home') {
    appEl.innerHTML = renderHomeView();
  } else if (ui.view === 'month') {
    appEl.innerHTML = renderMonthView();
  } else if (ui.view === 'category') {
    appEl.innerHTML = renderCategoryView();
  } else if (ui.view === 'detail') {
    appEl.innerHTML = renderDetailView();
  }

  bindEvents();
  hydrateMediaElements();
}

function bindEvents() {
  const yearSelect = appEl.querySelector('#year-select');
  if (yearSelect) {
    yearSelect.addEventListener('change', (e) => {
      ui.activeYear = Number(e.target.value);
      render();
    });
  }

  const searchInput = appEl.querySelector('#global-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const pos = e.target.selectionStart;
      ui.searchQuery = e.target.value;
      render();
      const refreshed = appEl.querySelector('#global-search');
      if (refreshed) {
        refreshed.focus();
        refreshed.setSelectionRange(pos, pos);
      }
    });
  }

  const clearSearch = appEl.querySelector('#clear-search');
  if (clearSearch) {
    clearSearch.addEventListener('click', () => {
      ui.searchQuery = '';
      render();
    });
  }

  appEl.querySelectorAll('[data-open-add]').forEach((btn) => {
    btn.addEventListener('click', () => openItemModal(null));
  });

  appEl.querySelectorAll('[data-open-settings]').forEach((btn) => {
    btn.addEventListener('click', () => openSettingsModal());
  });

  appEl.querySelectorAll('[data-go-home]').forEach((btn) => {
    btn.addEventListener('click', goHome);
  });

  appEl.querySelectorAll('[data-open-month]').forEach((btn) => {
    btn.addEventListener('click', () => goMonth(Number(btn.getAttribute('data-open-month'))));
  });

  appEl.querySelectorAll('[data-open-category]').forEach((btn) => {
    btn.addEventListener('click', () => goCategory(ui.monthIndex, btn.getAttribute('data-open-category')));
  });

  appEl.querySelectorAll('[data-open-item]').forEach((el) => {
    el.addEventListener('click', () => goDetail(el.getAttribute('data-open-item'), ui.view));
  });

  appEl.querySelectorAll('[data-back-from-detail]').forEach((btn) => {
    btn.addEventListener('click', () => {
      if (ui.previousView === 'home') goHome();
      else if (ui.previousView === 'month') goMonth(ui.monthIndex);
      else goCategory(ui.monthIndex, ui.categoryId);
    });
  });

  appEl.querySelectorAll('[data-set-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      ui.filter = btn.getAttribute('data-set-filter');
      render();
    });
  });

  appEl.querySelectorAll('[data-toggle-item]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      const id = btn.getAttribute('data-toggle-item');
      const nowDone = store.toggleCompletion(id, ui.activeYear);
      render();
      if (nowDone) {
        showToast(`Checked off for ${ui.activeYear}!`, '+ Add Memory', () => openMemoryModal(id, ui.activeYear));
      }
    });
  });

  appEl.querySelectorAll('[data-pick-random]').forEach((btn) => {
    btn.addEventListener('click', () => openPickForUsModal(Number(btn.getAttribute('data-pick-random'))));
  });

  appEl.querySelectorAll('[data-reset-month]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mIdx = Number(btn.getAttribute('data-reset-month'));
      const monthName = MONTHS[mIdx].name;
      if (!confirm(`Uncheck all ${monthName} items for ${ui.activeYear}? Past years' memory logs stay safe.`)) {
        return;
      }
      const cleared = store.resetMonth(mIdx, ui.activeYear);
      render();
      showToast(cleared ? `Reset ${cleared} item${cleared === 1 ? '' : 's'} in ${monthName}` : `Nothing checked in ${monthName} for ${ui.activeYear}`);
    });
  });

  appEl.querySelectorAll('[data-edit-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = store.getItem(btn.getAttribute('data-edit-item'));
      if (item) openItemModal(item);
    });
  });

  appEl.querySelectorAll('[data-delete-item]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-delete-item');
      const item = store.getItem(id);
      if (!item) return;
      if (!confirm(`Delete "${item.title}"?`)) return;
      store.deleteItem(id);
      showToast(`Deleted "${item.title}"`);
      goCategory(item.month, item.category);
    });
  });

  appEl.querySelectorAll('[data-open-memory]').forEach((btn) => {
    btn.addEventListener('click', () => {
      openMemoryModal(btn.getAttribute('data-open-memory'), Number(btn.getAttribute('data-memory-year')));
    });
  });

  appEl.querySelectorAll('[data-download-ics]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = store.getItem(btn.getAttribute('data-download-ics'));
      if (item && downloadCalendarEvent(item, ui.activeYear)) {
        showToast('Downloaded calendar invite (.ics)');
      }
    });
  });

  // Detail-page inline PDF quick upload
  const quickPdf = appEl.querySelector('#quick-pdf-upload');
  if (quickPdf && ui.itemId) {
    quickPdf.addEventListener('change', async (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const rec = await saveLocalFile(file, { name: file.name, mimeType: 'application/pdf' });
      store.updateItem(ui.itemId, { pdfFileId: rec.id, pdfFileName: file.name });
      render();
      showToast(`Attached ${file.name}`);
    });
  }

  // Detail-page interactive ingredients/supplies checklist
  appEl.querySelectorAll('[data-toggle-subcheck]').forEach((box) => {
    box.addEventListener('change', () => {
      const item = store.getItem(ui.itemId);
      if (!item) return;
      const cid = box.getAttribute('data-toggle-subcheck');
      const checklist = (item.checklist || []).map((c) => (c.id === cid ? { ...c, done: box.checked } : c));
      store.updateItem(item.id, { checklist });
      render();
    });
  });

  appEl.querySelectorAll('[data-remove-subcheck]').forEach((btn) => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      const item = store.getItem(ui.itemId);
      if (!item) return;
      const cid = btn.getAttribute('data-remove-subcheck');
      const checklist = (item.checklist || []).filter((c) => c.id !== cid);
      store.updateItem(item.id, { checklist });
      render();
    });
  });

  appEl.querySelectorAll('[data-reset-checklist]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const item = store.getItem(btn.getAttribute('data-reset-checklist'));
      if (!item) return;
      const checklist = (item.checklist || []).map((c) => ({ ...c, done: false }));
      store.updateItem(item.id, { checklist });
      render();
    });
  });

  const subcheckForm = appEl.querySelector('#inline-subcheck-form');
  if (subcheckForm && ui.itemId) {
    subcheckForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = appEl.querySelector('#inline-subcheck-input');
      const text = input.value.trim();
      if (!text) return;
      const item = store.getItem(ui.itemId);
      if (!item) return;
      const checklist = [...(item.checklist || []), { id: uid('chk'), text, done: false }];
      store.updateItem(item.id, { checklist });
      render();
    });
  }
}

/* ---------- Boot ---------- */

store.subscribe((_state, meta) => {
  if (meta?.type === 'remote_merge') {
    render();
  }
});

cloudSync.onStatusChange(() => {
  if (!cloudSync.isAuthenticated() || cloudSync.status === 'online' || cloudSync.status === 'offline_authed' || ui.view === 'home') {
    render();
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && modalRoot.classList.contains('open')) {
    closeModal();
  }
});

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

render();
cloudSync.init();
