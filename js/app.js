import { state, local, loadState, commit, onCommit, takeSnapshot } from './store.js';
import { totals, fxRate, homeCurrency } from './calc.js';
import { currencyOptions } from './currency.js';
import * as sync from './sync.js';
import { captureDrafts, restoreDrafts, isTyping, $, $$, toast, showFlash, setCurrencies, esc, isPrivate, setPrivate } from './util.js';
import { icon } from './icons.js';
import { tr, translateDom, setLang, getLang } from './i18n.js';
import { loadPalette, setChartAnimation } from './charts.js';
import { tabOrder, navItem } from './nav.js';
import { renderOverview } from './views/overview.js';
import { renderSettings } from './views/settings.js';
import { renderBudget, openNewEntry } from './views/budget.js';
import { generateRecurring, setAnchor } from './budget.js';

// Khung app: vẽ tab, điều hướng, theme, khởi động & đồng bộ nền.

const VIEWS = {
  overview: renderOverview,
  budget: renderBudget,
  settings: renderSettings,
};

let current = 'overview';

// ================= Actions =================

const ctx = {
  rerender: () => render(true), // thao tác của người dùng → vẽ ngay

  rebuildNav() { buildNav(); render(); },

  // ---- giao diện: bảng màu, chế độ sáng/tối, ngôn ngữ (lưu riêng từng thiết bị)
  palette: () => palette(),
  mode: () => theme(),
  lang: () => getLang(),
  setPalette(p) { setPalette(p); render(); },
  setMode(m) { setTheme(m); render(); },
  setLang(l) { setLang(l); buildNav(); render(); },

  async smartSync() {
    const r = await sync.smartSync();
    if (r === 'pulled' || r === 'merged') ctx.afterStateReplaced();
    updateSyncPill();
    return r;
  },

  afterStateReplaced() {
    runRecurring();
    applyCurrency();
    render();
  },
};

/** Thêm các khoản thu/chi định kỳ đến hạn (lương, hóa đơn…). */
function runRecurring() {
  let changed = false;
  // Tài khoản tạo trước khi có tính năng tự cộng/trừ: lấy số dư hiện tại làm mốc chốt
  for (const c of state.cash) if (!c.anchorAt) { setAnchor(c, Number(c.amount) || 0); changed = true; }
  if (state.budget && generateRecurring(state.budget)) changed = true;
  if (changed) commit();
}

/** Lưu ảnh chụp tài sản hôm nay (mỗi ngày 1 điểm cho biểu đồ tài sản ròng). */
function snapshot() {
  const t = totals();
  if (t.total > 0) takeSnapshot(t);
}

// ================= Render =================

function applyCurrency() {
  const home = homeCurrency();
  const options = currencyOptions(home);
  const display = options.includes(state.settings.displayCurrency) ? state.settings.displayCurrency : home;
  setCurrencies({ display, home, rate: fxRate() });
  const sel = $('#cur-select');
  sel.innerHTML = options.map((c) => `<option>${c}</option>`).join('');
  sel.value = display;
  sel.hidden = options.length < 2;
}

// Vẽ lại do tác vụ nền (đồng bộ) không được cướp focus khi đang gõ: hoãn tới khi rời ô nhập,
// và giữ nguyên nội dung đang nhập dở. Thao tác của người dùng (ctx.rerender) vẽ ngay.
let pendingRender = false;

function render(force = false) {
  if (!force && isTyping()) { pendingRender = true; return; }
  pendingRender = false;
  const tab = document.querySelector('main .tab:not([hidden])');
  const drafts = force ? null : captureDrafts(tab);
  draw();
  if (drafts?.size) restoreDrafts(document.querySelector('main .tab:not([hidden])'), drafts);
}

document.addEventListener('focusout', () => {
  // chờ focus chuyển sang ô kế tiếp (vd bấm từ Số tiền sang Ghi chú) rồi mới kiểm tra
  setTimeout(() => { if (pendingRender && !isTyping()) render(); }, 200);
});

// ================= Màn hình chờ =================
// Hiện tối thiểu SPLASH_MIN; trong lúc đó tải xong Chart.js và lần đồng bộ đầu (tối đa SPLASH_MAX)
// để khi màn chờ tắt, giao diện đã ở trạng thái hoàn chỉnh — không nhảy, không khựng.
const SPLASH_MIN = 1500;
const SPLASH_MAX = 3500;
const startupGates = [];
let splashPlanned = false;
let splashRevealing = false; // đang mở màn: lần vẽ cuối được chạy hiệu ứng biểu đồ

const deferred = () => { let resolve; const promise = new Promise((r) => { resolve = r; }); return { promise, resolve }; };
const syncGate = deferred();

function hideSplash() {
  const sp = document.getElementById('splash');
  if (!sp || splashPlanned) return;
  splashPlanned = true;
  const elapsed = performance.now();
  const ready = Promise.race([Promise.allSettled(startupGates), new Promise((r) => setTimeout(r, SPLASH_MAX - elapsed))]);
  const minWait = new Promise((r) => setTimeout(r, Math.max(0, SPLASH_MIN - elapsed)));
  Promise.all([ready, minWait]).then(() => {
    splashRevealing = true;
    render(); // vẽ bản cuối (có hiệu ứng biểu đồ) ngay trước khi lộ ra
    splashRevealing = false;
    sp.classList.add('out'); // logo + tên mờ dần
    setTimeout(() => {
      document.body.classList.add('app-enter'); // app phóng vào trong lúc nền màn chờ tan
      sp.classList.add('hide');
      setTimeout(() => { sp.remove(); document.body.classList.remove('app-enter'); showFlash(); }, 700);
    }, 300);
  });
}

let lastDrawn = null;

function draw() {
  hideSplash();
  // biểu đồ chỉ chạy hiệu ứng khi đổi tab (và lần hiện sau màn chờ), không phải khi dữ liệu cập nhật ngầm
  const splashOn = Boolean(document.getElementById('splash')) && !splashRevealing;
  setChartAnimation(splashRevealing || (!splashOn && current !== lastDrawn));
  lastDrawn = current;
  applyCurrency();
  loadPalette();
  const nav = navItem(current);
  $$('#tabs button, #bottom-nav button').forEach((b) => { b.classList.toggle('on', b.dataset.tab === nav.id); });
  $('#page-title').textContent = tr(nav.label);
  $('#fab').hidden = current === 'settings';
  $$('.tab').forEach((s) => { s.hidden = s.id !== `tab-${current}`; });
  try {
    const root = $(`#tab-${current}`);
    VIEWS[current](root, ctx);
    translateDom(root);
  } catch (e) {
    console.error(e);
    $(`#tab-${current}`).innerHTML = `<div class="alert">Lỗi hiển thị: ${e.message}</div>`;
  }
  updateSyncPill();
}

function go(tab) {
  if (tab !== current) window.scrollTo({ top: 0 });
  current = VIEWS[tab] ? tab : 'overview';
  if (location.hash !== '#' + current) history.replaceState(null, '', '#' + current);
  render();
}

/** Dựng thanh tab (máy tính) và thanh dưới (điện thoại) theo thứ tự người dùng chọn. */
function buildNav() {
  const order = tabOrder();
  $('#tabs').innerHTML = order.map((n) => `<button data-tab="${n.id}">${icon(n.icon)}<span>${esc(tr(n.label))}</span></button>`).join('');
  $('#bottom-nav').style.gridTemplateColumns = `repeat(${order.length}, 1fr)`;
  $('#bottom-nav').innerHTML = order.map((n) => `<button data-tab="${n.id}">${icon(n.icon)}<span>${esc(tr(n.label))}</span></button>`).join('');
  $('#fab').innerHTML = icon('plus');
  applyPrivacyIcon();
  // chữ tĩnh trong index.html (title, aria-label…)
  for (const el of document.querySelectorAll('.topbar, #fab, #bottom-nav')) translateDom(el);
  if (getLang() === 'vi') {
    // quay về tiếng Việt: khôi phục thuộc tính gốc
    $('#btn-theme').title = 'Giao diện sáng / tối';
    $('#fab').setAttribute('aria-label', 'Ghi thu chi');
    $('#cur-select').setAttribute('aria-label', 'Tiền tệ hiển thị');
  }
}

function applyPrivacyIcon() {
  const btn = $('#btn-privacy');
  btn.innerHTML = icon(isPrivate() ? 'eyeOff' : 'eye');
  btn.classList.toggle('on', isPrivate());
  btn.title = tr(isPrivate() ? 'Hiện số dư' : 'Ẩn số dư');
}

// ---- Bảng màu (theme màu): ios (mặc định) | neobank | bento | bronze | solana | okx | glass
function palette() {
  try { return localStorage.getItem('fin.palette') || 'ios'; } catch { return 'ios'; }
}
function setPalette(p) {
  try { localStorage.setItem('fin.palette', p); } catch { /* ignore */ }
  if (p === 'bronze') document.documentElement.removeAttribute('data-palette');
  else document.documentElement.setAttribute('data-palette', p);
  applyThemeIcon();
}

// ---- Theme: auto (theo hệ thống) / light / dark
function theme() {
  try { return localStorage.getItem('fin.theme') || 'auto'; } catch { return 'auto'; }
}
function setTheme(t) {
  try { localStorage.setItem('fin.theme', t); } catch { /* ignore */ }
  if (t === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.setAttribute('data-theme', t);
  applyThemeIcon();
}
function applyThemeIcon() {
  const t = theme();
  $('#btn-theme').innerHTML = icon(t === 'light' ? 'sun' : t === 'dark' ? 'moon' : 'auto');
  // màu thanh trạng thái điện thoại = màu nền của theme hiện tại
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
  if (bg) document.querySelector('meta[name="theme-color"]').setAttribute('content', bg);
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', () => {
  if (theme() === 'auto') { applyThemeIcon(); render(); }
});

function updateSyncPill() {
  const el = $('#sync-status');
  const name = sync.providerName();
  el.textContent = name ? `☁ ${name}` : tr('☁ Chưa sync');
  el.classList.toggle('off', !name);
  el.title = tr(name ? 'Bấm để đồng bộ ngay' : 'Kết nối Dropbox / Google Drive trong Cài đặt');
}

// ================= Auto sync =================

// Đồng bộ nền lỗi: báo lỗi, trừ khi chỉ là Google cần đăng nhập lại (nút ☁ vẫn đồng bộ được)
const autoSyncError = (e) => { if (!e.needsLogin) toast(`Sync: ${e.message}`, 'error'); updateSyncPill(); };

let pushTimer;
onCommit(() => {
  snapshot(); // tài sản vừa đổi → chốt điểm hôm nay, lưu cùng lần ghi này
  if (local.autoSync === false || !sync.syncEnabled()) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    ctx.smartSync().catch(autoSyncError);
  }, 4000);
});

// ================= Init =================

async function init() {
  let saveWarned = false; // báo 1 lần mỗi phiên
  window.addEventListener('fin:save-failed', () => {
    if (saveWarned) return;
    saveWarned = true;
    toast('Không lưu được vào máy (bộ nhớ trình duyệt đầy). Hãy Xuất JSON để sao lưu.', 'error', 12000);
  });
  navigator.storage?.persist?.().catch(() => {}); // xin trình duyệt đừng dọn dữ liệu khi máy hết chỗ
  await loadState();
  // Chart.js tải song song (async): tải xong thì vẽ lại để hiện biểu đồ
  if (!window.Chart) {
    startupGates.push(new Promise((resolve) => {
      const tag = document.querySelector('script[src*="chart.js"]');
      if (!tag) return resolve();
      tag.addEventListener('load', () => { render(); resolve(); });
      tag.addEventListener('error', resolve);
    }));
  }
  startupGates.push(syncGate.promise);
  current = location.hash.slice(1) || 'overview';
  runRecurring();

  buildNav();
  document.addEventListener('click', (e) => {
    const b = e.target.closest('#tabs button[data-tab], #bottom-nav button[data-tab]');
    if (b) go(b.dataset.tab);
  });
  $('#fab').onclick = () => openNewEntry(ctx); // bảng ghi thu chi mở ngay trên tab đang xem
  $('#btn-theme').onclick = () => {
    const order = ['auto', 'light', 'dark'];
    setTheme(order[(order.indexOf(theme()) + 1) % order.length]);
    toast({ auto: 'Giao diện: theo hệ thống', light: 'Giao diện: sáng', dark: 'Giao diện: tối' }[theme()], 'info', 1500);
    render();
  };
  applyThemeIcon();
  $('#btn-privacy').onclick = () => {
    setPrivate(!isPrivate());
    applyPrivacyIcon();
    render();
  };
  window.onhashchange = () => go(location.hash.slice(1));
  $('#cur-select').onchange = (e) => { state.settings.displayCurrency = e.target.value; commit({ edit: true }); render(); };
  $('#sync-status').onclick = async () => {
    if (!sync.syncEnabled()) return go('settings');
    const pill = $('#sync-status');
    if (pill.disabled) return;
    pill.disabled = true;
    pill.classList.add('busy'); // đang đồng bộ: mờ nút, không cho bấm lần nữa
    try {
      const r = await ctx.smartSync();
      toast({ pulled: 'Đã nhận dữ liệu từ cloud', pushed: 'Đã tải lên cloud', merged: 'Đã gộp dữ liệu 2 bên', same: 'Đã đồng bộ' }[r], 'ok');
    } catch (e) {
      toast(`Sync: ${e.message}`, 'error');
    }
    pill.disabled = false;
    pill.classList.remove('busy');
  };

  render();

  try {
    if (await sync.handleOAuthCallback()) {
      toast('Đã kết nối Dropbox', 'ok');
      await ctx.smartSync();
      go('settings');
    }
  } catch (e) {
    toast(e.message, 'error');
  }
  if (sync.syncEnabled() && local.autoSync !== false) {
    await ctx.smartSync().catch(autoSyncError);
  }
  syncGate.resolve();
  render();
}

init();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  // App mở từ bản đã lưu; khi có bản mới thì báo để tải lại
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data !== 'update-ready') return;
    const el = toast('Đã có bản mới — chạm để cập nhật', 'info', 15000);
    el.style.cursor = 'pointer';
    el.onclick = () => location.reload();
  });
}
