import { idbGet, idbSet } from './idb.js';
import { defaultBudget, localToday } from './budget.js';
import { defaultCurrency } from './currency.js';

// `state` là dữ liệu được đồng bộ (Dropbox / Google Drive / export JSON).
// `local` là cấu hình riêng của thiết bị (token OAuth) — KHÔNG bao giờ sync.

export function defaultState() {
  return {
    version: 1,
    updatedAt: 0,
    editedAt: 0,
    settings: {
      currency: defaultCurrency(typeof navigator !== 'undefined' ? navigator.language : ''), // tiền tệ chính (thu chi, nợ)
      displayCurrency: 'USD',
      fxManual: null, // số tiền chính / 1 USD tự nhập
      goal: null, // mục tiêu tài sản ròng { amount, currency }
    },
    cash: [], // { id, name, amount, currency }
    budget: defaultBudget(), // thu chi cá nhân (theo settings.currency)
    snapshots: [], // { date, cash, debt, total }
  };
}

export const state = defaultState();
const listeners = new Set();

function isObj(v) {
  return v && typeof v === 'object' && !Array.isArray(v);
}
function deepMerge(base, over) {
  for (const [k, v] of Object.entries(over || {})) {
    if (isObj(v) && isObj(base[k])) deepMerge(base[k], v);
    else base[k] = v;
  }
  return base;
}

export async function loadState() {
  let saved = null;
  try {
    saved = await idbGet('state');
  } catch {
    try { saved = JSON.parse(localStorage.getItem('fin.state') || 'null'); } catch { /* ignore */ }
  }
  replaceInPlace(deepMerge(defaultState(), legacyCurrency(saved || {})));
}

/** Data saved before the currency setting existed was always in VND. */
function legacyCurrency(saved) {
  const hasData = saved.budget?.txs?.length || saved.cash?.length;
  if (hasData && !saved.settings?.currency) saved.settings = { ...saved.settings, currency: 'VND' };
  return saved;
}

// Dữ liệu cũ (crypto, chứng khoán, tỷ giá tự động) từ các bản trước — app không còn dùng.
const DROPPED = ['crypto', 'history', 'futures', 'stocks', 'fx', 'broker'];
const DROPPED_SETTINGS = ['dustUsd', 'historyStart', 'scanQuotes', 'extraAssets', 'includeConvert', 'hideFutures', 'tcbsCustody'];

/** Dọn các phần dữ liệu của những tính năng đã gỡ khỏi app. */
export function cleanupState(obj) {
  for (const k of DROPPED) delete obj[k];
  if (obj.settings) for (const k of DROPPED_SETTINGS) delete obj.settings[k];
  if (obj.edits) delete obj.edits.stocks;
  return obj;
}

function replaceInPlace(obj) {
  cleanupState(obj);
  for (const k of Object.keys(state)) delete state[k];
  Object.assign(state, obj);
  rememberPrints();
}

// Phần dữ liệu nhập tay được đồng bộ theo từng phần: sửa tiền mặt ở máy này không bị
// một lần đổi cài đặt ở máy kia đè mất (merge.js so `edits[phần]` thay vì một `editedAt` chung).
export const EDIT_SECTIONS = ['settings', 'cash'];
let prints = {};
const print = (k) => JSON.stringify(state[k] ?? null);
function rememberPrints() {
  prints = Object.fromEntries(EDIT_SECTIONS.map((k) => [k, print(k)]));
}

let persistTimer = null;
function writeNow() {
  clearTimeout(persistTimer);
  persistTimer = null;
  idbSet('state', state).catch(() => {
    try {
      localStorage.setItem('fin.state', JSON.stringify(state));
    } catch {
      // cả IndexedDB lẫn localStorage đều không ghi được (thường do đầy bộ nhớ) → app hiện lỗi
      if (typeof window !== 'undefined') window.dispatchEvent(new Event('fin:save-failed'));
    }
  });
}
function persist() {
  clearTimeout(persistTimer);
  persistTimer = setTimeout(writeNow, 300);
}
// Vuốt tắt app ngay sau khi ghi: lưu luôn, không chờ hết 300ms
if (typeof document !== 'undefined') {
  const flush = () => { if (persistTimer) writeNow(); };
  addEventListener('pagehide', flush);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flush(); });
}

/** Gọi sau mỗi thay đổi dữ liệu người dùng. */
export function commit({ edit = false } = {}) {
  const now = Date.now();
  state.updatedAt = now;
  if (edit) {
    state.edits ||= Object.fromEntries(EDIT_SECTIONS.map((k) => [k, state.editedAt || 0]));
    for (const k of EDIT_SECTIONS) if (print(k) !== prints[k]) state.edits[k] = now;
    state.editedAt = now;
  }
  rememberPrints();
  persist();
  listeners.forEach((fn) => fn());
}

/** Ghi đè toàn bộ state (dùng khi import / tải từ cloud). */
export function replaceState(obj) {
  replaceInPlace(deepMerge(defaultState(), legacyCurrency(obj)));
  persist();
}

export const onCommit = (fn) => listeners.add(fn);

export function takeSnapshot(t) {
  const date = localToday(); // ngày theo giờ máy: 0h–7h sáng ở VN không bị tính sang hôm trước
  const snap = { date, cash: t.cash, debt: t.debt || 0, total: t.total };
  const i = state.snapshots.findIndex((s) => s.date === date);
  if (i >= 0) state.snapshots[i] = snap;
  else state.snapshots.push(snap);
  state.snapshots.sort((a, b) => a.date.localeCompare(b.date));
}

// ---- cấu hình cục bộ ----
export const local = (() => {
  try { return JSON.parse(localStorage.getItem('fin.local') || '{}'); } catch { return {}; }
})();
export function saveLocal() {
  localStorage.setItem('fin.local', JSON.stringify(local));
}
