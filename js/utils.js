import { MONTHS, CATEGORY_MAP } from './constants.js';

export function uid(prefix = 'id') {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function safeUrl(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function getRollingMonths(startMonthIndex = new Date().getMonth()) {
  const ordered = [];
  for (let offset = 0; offset < 12; offset += 1) {
    ordered.push(MONTHS[(startMonthIndex + offset) % 12]);
  }
  return ordered;
}

export function formatTime12h(timeStr) {
  if (!timeStr) return '';
  const match = /^(\d{1,2}):(\d{2})$/.exec(timeStr.trim());
  if (!match) return timeStr;
  let h = Number(match[1]);
  const m = match[2];
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${h}:${m} ${ampm}`;
}

export function formatEventDate(mmdd, timeStr = '') {
  if (!mmdd) return '';
  const parts = mmdd.split('-');
  if (parts.length !== 2) return mmdd;
  const monthIdx = Number(parts[0]) - 1;
  const day = Number(parts[1]);
  const month = MONTHS[monthIdx];
  if (!month || Number.isNaN(day)) return mmdd;
  const datePart = `${month.abbr.charAt(0)}${month.abbr.slice(1).toLowerCase()} ${day}`;
  return timeStr ? `${datePart} · ${formatTime12h(timeStr)}` : datePart;
}

export function parseMonthValue(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  const num = Number(s);
  if (!Number.isNaN(num) && num >= 1 && num <= 12) return num - 1;
  const found = MONTHS.find(
    (m) => m.name.toLowerCase() === s || m.abbr.toLowerCase() === s || m.name.toLowerCase().startsWith(s.slice(0, 3))
  );
  return found ? found.index : null;
}

export function parseCategoryValue(raw) {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return 'activity';
  if (CATEGORY_MAP[s]) return s;
  if (s.includes('craft') || s.includes('diy')) return 'craft';
  if (s.includes('food') || s.includes('recipe') || s.includes('bake') || s.includes('cook')) return 'food';
  if (s.includes('tradition')) return 'tradition';
  if (s.includes('photo') || s.includes('pic')) return 'photo';
  return 'activity';
}

export function normalizeMmDd(raw, fallbackMonthIndex = null) {
  const s = String(raw || '').trim();
  if (!s) return '';
  // Accept YYYY-MM-DD, MM-DD, M/D, or plain day number
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(s);
  if (iso) {
    return `${String(Number(iso[2])).padStart(2, '0')}-${String(Number(iso[3])).padStart(2, '0')}`;
  }
  const md = /^(\d{1,2})[-/](\d{1,2})$/.exec(s);
  if (md) {
    return `${String(Number(md[1])).padStart(2, '0')}-${String(Number(md[2])).padStart(2, '0')}`;
  }
  const dayOnly = /^\d{1,2}$/.exec(s);
  if (dayOnly && fallbackMonthIndex !== null) {
    return `${String(fallbackMonthIndex + 1).padStart(2, '0')}-${String(Number(s)).padStart(2, '0')}`;
  }
  return '';
}

/* ---------- Image Compression ---------- */

export async function compressImageFile(file, maxDimension = 1280, quality = 0.8) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      let { width, height } = img;
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          if (!blob) {
            resolve(file);
            return;
          }
          resolve(blob);
        },
        'image/jpeg',
        quality
      );
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export async function dataUrlToBlob(dataUrl) {
  const res = await fetch(dataUrl);
  return res.blob();
}

/* ---------- CSV Import / Export ---------- */

export const CSV_HEADERS = [
  'month',
  'type',
  'name',
  'price',
  'summary',
  'website',
  'maps_url',
  'event_date',
  'event_time',
  'prep_ahead_note',
  'checklist_items'
];

function csvEscape(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildCsvTemplate() {
  const sampleRows = [
    [
      'December',
      'Activity',
      'Downtown Knoxville Tree Lighting',
      'Free',
      'Evening tree lighting, hot cocoa, and holiday lights walk.',
      'https://www.knoxvilletn.gov/christmas',
      'https://maps.google.com/?q=Krutch+Park+Knoxville+TN',
      '12-04',
      '18:00',
      'Arrive early for garage parking',
      'Hats and mittens | Thermos of cocoa | Stroller blanket'
    ],
    [
      'October',
      'Food',
      'Warm Apple Cider Donuts',
      '$10',
      'Weekend baking recipe for crisp fall mornings.',
      '',
      '',
      '',
      '',
      '',
      'Apple cider | Flour | Cinnamon sugar | Butter'
    ]
  ];
  const lines = [CSV_HEADERS.join(','), ...sampleRows.map((r) => r.map(csvEscape).join(','))];
  return lines.join('\r\n');
}

export function exportItemsToCsv(items) {
  const lines = [CSV_HEADERS.join(',')];
  for (const item of items) {
    const monthName = MONTHS[item.month]?.name || '';
    const typeName = CATEGORY_MAP[item.category]?.singular || item.category;
    const checklistStr = (item.checklist || []).map((c) => c.text).join(' | ');
    const row = [
      monthName,
      typeName,
      item.title,
      item.price || '',
      item.summary || '',
      item.website || '',
      item.mapsUrl || '',
      item.eventDate || '',
      item.eventTime || '',
      item.prepAheadNote || '',
      checklistStr
    ];
    lines.push(row.map(csvEscape).join(','));
  }
  return lines.join('\r\n');
}

export function parseCsvText(text) {
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;

  const clean = text.replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' && next === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
      i += 1;
    } else if (ch === '\n' || ch === '\r') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmpty = rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmpty.length < 2) return [];

  const headerMap = {};
  nonEmpty[0].forEach((h, idx) => {
    headerMap[h.trim().toLowerCase().replace(/\s+/g, '_')] = idx;
  });

  const getCell = (r, keys) => {
    for (const k of keys) {
      const idx = headerMap[k];
      if (idx !== undefined && r[idx] !== undefined) return r[idx].trim();
    }
    return '';
  };

  const parsedItems = [];
  for (let i = 1; i < nonEmpty.length; i += 1) {
    const r = nonEmpty[i];
    const title = getCell(r, ['name', 'title', 'thing', 'item']);
    const monthRaw = getCell(r, ['month']);
    const month = parseMonthValue(monthRaw);
    if (!title || month === null) continue;

    const category = parseCategoryValue(getCell(r, ['type', 'category']));
    const checklistRaw = getCell(r, ['checklist_items', 'checklist', 'ingredients', 'supplies']);
    const checklist = checklistRaw
      ? checklistRaw
          .split(/\s*[|;]\s*/)
          .map((t) => t.trim())
          .filter(Boolean)
          .map((t) => ({ id: uid('chk'), text: t, done: false }))
      : [];

    parsedItems.push({
      id: uid('item'),
      month,
      category,
      title,
      price: getCell(r, ['price', 'cost']),
      summary: getCell(r, ['summary', 'description', 'overview', 'notes']),
      website: getCell(r, ['website', 'url', 'link']),
      mapsUrl: getCell(r, ['maps_url', 'google_maps', 'maps', 'directions']),
      eventDate: normalizeMmDd(getCell(r, ['event_date', 'date']), month),
      eventTime: getCell(r, ['event_time', 'time']),
      prepAheadNote: getCell(r, ['prep_ahead_note', 'prep_ahead', 'prep']),
      checklist,
      coverFileId: null,
      pdfFileId: null,
      pdfFileName: '',
      completions: {},
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });
  }

  return parsedItems;
}

/* ---------- Download Helper & Calendar (.ics) ---------- */

export function triggerFileDownload(filename, content, mimeType = 'text/plain;charset=utf-8') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function icsEscape(str) {
  return String(str || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function downloadCalendarEvent(item, year) {
  if (!item.eventDate) return false;
  const [mm, dd] = item.eventDate.split('-');
  if (!mm || !dd) return false;
  const y = String(year);

  let dtStartLine = '';
  let dtEndLine = '';
  if (item.eventTime && /^\d{1,2}:\d{2}$/.test(item.eventTime)) {
    const [hh, min] = item.eventTime.split(':').map((n) => n.padStart(2, '0'));
    const endHour = String((Number(hh) + 2) % 24).padStart(2, '0');
    dtStartLine = `DTSTART:${y}${mm}${dd}T${hh}${min}00`;
    dtEndLine = `DTEND:${y}${mm}${dd}T${endHour}${min}00`;
  } else {
    const startDate = new Date(Number(y), Number(mm) - 1, Number(dd));
    const endDate = new Date(startDate);
    endDate.setDate(endDate.getDate() + 1);
    const pad = (n) => String(n).padStart(2, '0');
    dtStartLine = `DTSTART;VALUE=DATE:${y}${mm}${dd}`;
    dtEndLine = `DTEND;VALUE=DATE:${endDate.getFullYear()}${pad(endDate.getMonth() + 1)}${pad(endDate.getDate())}`;
  }

  const descParts = [];
  if (item.summary) descParts.push(item.summary);
  if (item.price) descParts.push(`Price: ${item.price}`);
  if (item.website) descParts.push(`Website: ${safeUrl(item.website)}`);
  if (item.mapsUrl) descParts.push(`Directions: ${safeUrl(item.mapsUrl)}`);

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//WagnerWay//Seasonal Planner//EN',
    'BEGIN:VEVENT',
    `UID:${item.id}-${y}@wagnerway.local`,
    dtStartLine,
    dtEndLine,
    `SUMMARY:${icsEscape(item.title)}`,
    `DESCRIPTION:${icsEscape(descParts.join('\n'))}`,
    item.mapsUrl ? `LOCATION:${icsEscape(safeUrl(item.mapsUrl))}` : '',
    'END:VEVENT',
    'END:VCALENDAR'
  ]
    .filter(Boolean)
    .join('\r\n');

  const safeName = item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'event';
  triggerFileDownload(`${safeName}-${y}.ics`, ics, 'text/calendar;charset=utf-8');
  return true;
}
