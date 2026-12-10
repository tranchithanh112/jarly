import { state, local, saveLocal, commit, replaceState } from '../store.js';
import * as sync from '../sync.js';
import { DEFAULTS } from '../config.js';
import { esc, toast, downloadFile, timeAgo, todayKey, locale } from '../util.js';
import { CURRENCIES, currencyInfo } from '../currency.js';
import { tabOrder, setTabOrder, resetTabOrder } from '../nav.js';
import { icon } from '../icons.js';

export function renderSettings(root, ctx) {
  const s = state.settings;
  const prov = sync.providerName();

  const order = tabOrder();
  const PALETTES = [['ios', 'iOS'], ['neobank', 'Thân thiện'], ['bento', 'Bento'], ['bronze', 'Đồng'], ['solana', 'Solana'], ['okx', 'OKX'], ['glass', 'Trong suốt']];
  const MODES = [['auto', 'Tự động'], ['light', 'Sáng'], ['dark', 'Tối']];
  root.innerHTML = `
    <div class="card">
      <h3>Giao diện</h3>
      <h4>Màu sắc</h4>
      <div class="theme-grid">
        ${PALETTES.map(([id, label]) => `
          <button type="button" class="theme-opt ${ctx.palette() === id ? 'on' : ''}" data-palette="${id}">
            <span class="sw sw-${id}"><i></i></span><b>${label}</b>
          </button>`).join('')}
      </div>
      <div class="grid2 mt">
        <div>
          <h4>Chế độ</h4>
          <div class="seg">${MODES.map(([id, label]) => `<button type="button" data-mode="${id}" class="${ctx.mode() === id ? 'on' : ''}">${label}</button>`).join('')}</div>
        </div>
        <div>
          <h4>Ngôn ngữ</h4>
          <div class="seg">
            <button type="button" data-lang="vi" class="${ctx.lang() === 'vi' ? 'on' : ''}">Tiếng Việt</button>
            <button type="button" data-lang="en" class="${ctx.lang() === 'en' ? 'on' : ''}">English</button>
          </div>
        </div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><h3>Thứ tự tab</h3><button class="link" id="tab-reset">Mặc định</button></div>
      <p class="muted small">Lưu riêng trên thiết bị này.</p>
      <div class="order-list">
        ${order.map((n, i) => `
          <div class="order-item">
            <span class="ico">${icon(n.icon)}</span>
            <span class="grow"><b>${esc(n.label)}</b></span>
            <button class="icon-btn" data-move="${i}" data-dir="-1" ${i === 0 ? 'disabled' : ''} aria-label="Lên">↑</button>
            <button class="icon-btn" data-move="${i}" data-dir="1" ${i === order.length - 1 ? 'disabled' : ''} aria-label="Xuống">↓</button>
          </div>`).join('')}
      </div>
    </div>

    <div class="grid2">
      <div class="card">
        <h3>Đồng bộ đám mây (JSON)</h3>
        <p class="muted small">Trạng thái: ${prov ? `đã kết nối <b>${prov}</b> · lần sync cuối ${timeAgo(local.lastSync)}` : 'chưa kết nối'}.
          File: <code>finance-portfolio.json</code>. Khi đồng bộ, thu chi của các máy được gộp lại (không mất bản ghi); dữ liệu tự nhập lấy theo lần sửa gần nhất.</p>
        <form id="oauth-form" class="form-grid one">
          <label>Dropbox App Key
            <input name="dropboxAppKey" value="${esc(local.dropboxAppKey || '')}" placeholder="${esc(DEFAULTS.dropboxAppKey || 'xxxxxxxxxxxx')}"></label>
          <label>Google OAuth Client ID
            <input name="googleClientId" value="${esc(local.googleClientId || '')}" placeholder="${esc(DEFAULTS.googleClientId || '…apps.googleusercontent.com')}"></label>
        </form>
        <div class="row gap wrap">
          <button class="btn" id="sy-dropbox">Kết nối Dropbox</button>
          <button class="btn" id="sy-google">Kết nối Google Drive</button>
          ${prov ? '<button class="btn danger" id="sy-disconnect">Ngắt kết nối</button>' : ''}
        </div>
        ${prov ? `<div class="row gap wrap mt">
          <button class="btn primary" id="sy-smart">Đồng bộ ngay</button>
          <button class="btn" id="sy-push">↑ Ghi đè lên cloud</button>
          <button class="btn" id="sy-pull">↓ Tải từ cloud (ghi đè máy này)</button>
        </div>
        <label class="check mt"><input type="checkbox" id="sy-auto" ${local.autoSync !== false ? 'checked' : ''}> Tự động đồng bộ khi mở app và sau mỗi thay đổi</label>` : ''}
        <p class="muted small">Redirect URI cần khai báo: <code>${esc(location.origin + location.pathname)}</code> (Dropbox) ·
          Authorized JavaScript origin: <code>${esc(location.origin)}</code> (Google).</p>
      </div>

      <div class="card">
        <h3>Hiển thị & tính toán</h3>
        <form id="st-form" class="form-grid">
          <label>Tiền tệ chính <small class="muted">(thu chi, nợ — đổi sau không quy đổi số đã ghi)</small>
            <select name="currency">${Object.keys(CURRENCIES).map((c) => `<option ${s.currency === c ? 'selected' : ''}>${c}</option>`).join('')}</select></label>
          ${s.currency !== 'USD' ? `<label>${esc(s.currency)} / 1 USD <small class="muted">(trống = ${currencyInfo(s.currency).rate.toLocaleString(locale())})</small>
            <input name="fxManual" type="number" step="any" value="${esc(s.fxManual ?? '')}"></label>` : ''}
          <div class="form-actions"><button class="btn primary">Lưu</button></div>
        </form>
      </div>
    </div>

    <div class="card">
      <h3>Sao lưu thủ công</h3>
      <p class="muted small">Xuất / nhập toàn bộ dữ liệu (thu chi, tiền mặt, nợ, cài đặt) dưới dạng JSON. Không chứa token đăng nhập.</p>
      <div class="row gap wrap">
        <button class="btn" id="bk-export">Xuất JSON</button>
        <label class="btn">Nhập JSON<input type="file" id="bk-import" accept="application/json,.json" hidden></label>
        <button class="btn danger" id="bk-reset">Xóa toàn bộ dữ liệu</button>
      </div>
    </div>`;

  root.querySelectorAll('[data-move]').forEach((b) => {
    b.onclick = () => {
      const ids = order.map((n) => n.id);
      const i = Number(b.dataset.move);
      const j = i + Number(b.dataset.dir);
      [ids[i], ids[j]] = [ids[j], ids[i]];
      setTabOrder(ids);
      ctx.rebuildNav();
    };
  });
  root.querySelector('#tab-reset').onclick = () => { resetTabOrder(); ctx.rebuildNav(); };
  root.querySelectorAll('[data-palette]').forEach((b) => { b.onclick = () => ctx.setPalette(b.dataset.palette); });
  root.querySelectorAll('[data-mode]').forEach((b) => { b.onclick = () => ctx.setMode(b.dataset.mode); });
  root.querySelectorAll('[data-lang]').forEach((b) => { b.onclick = () => ctx.setLang(b.dataset.lang); });

  const saveOauth = () => {
    const f = new FormData(root.querySelector('#oauth-form'));
    local.dropboxAppKey = f.get('dropboxAppKey').trim();
    local.googleClientId = f.get('googleClientId').trim();
    saveLocal();
  };
  // fn trả về false = người dùng đã hủy (bấm Hủy ở hộp xác nhận) → không báo gì
  const run = (fn, ok) => async (e) => {
    const btn = e?.currentTarget;
    if (btn) btn.disabled = true; // khóa nút trong lúc chạy, tránh bấm 2 lần
    try {
      const r = await fn();
      if (ok && r !== false) toast(typeof ok === 'function' ? ok(r) : ok, 'ok');
    } catch (err) {
      toast(err.message, 'error', 7000);
    }
    if (btn) btn.disabled = false;
    ctx.rerender();
  };
  const bind = (id, fn) => { const el = root.querySelector(id); if (el) el.onclick = fn; };

  bind('#sy-dropbox', run(async () => { saveOauth(); await sync.dropboxLogin(); }));
  bind('#sy-google', run(async () => { saveOauth(); await sync.googleLogin(true); await ctx.smartSync(); }, 'Đã kết nối Google Drive'));
  bind('#sy-disconnect', run(async () => sync.disconnect(), 'Đã ngắt kết nối'));
  bind('#sy-smart', run(() => ctx.smartSync(), (r) => ({ pulled: 'Đã nhận dữ liệu từ cloud', pushed: 'Đã tải lên cloud', merged: 'Đã gộp dữ liệu 2 bên', same: 'Đã đồng bộ' }[r] || 'OK')));
  bind('#sy-push', run(() => (confirm('Dữ liệu trên cloud sẽ bị thay bằng dữ liệu trên máy này. Tiếp tục?') ? sync.push() : false), 'Đã ghi đè lên cloud'));
  bind('#sy-pull', run(async () => {
    if (!confirm('Dữ liệu trên máy này sẽ bị thay bằng dữ liệu trên cloud. Tiếp tục?')) return false;
    if (!(await sync.pull())) throw new Error('Chưa có file trên cloud');
    ctx.afterStateReplaced();
  }, 'Đã tải từ cloud'));
  const auto = root.querySelector('#sy-auto');
  if (auto) auto.onchange = () => {
    local.autoSync = auto.checked;
    saveLocal();
    toast(auto.checked ? 'Đã bật tự động đồng bộ' : 'Đã tắt tự động đồng bộ', 'ok');
  };

  root.querySelector('#st-form').onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target);
    const currency = f.get('currency');
    Object.assign(s, {
      currency,
      // tỷ giá tự nhập thuộc về 1 cặp tiền: đổi tiền tệ chính thì bỏ
      fxManual: currency === s.currency && f.get('fxManual') ? Number(f.get('fxManual')) : null,
    });
    commit({ edit: true });
    toast('Đã lưu cài đặt', 'ok');
    ctx.rerender();
  };

  root.querySelector('#bk-export').onclick = () => {
    const name = `finance-portfolio-${todayKey()}.json`;
    downloadFile(name, JSON.stringify({ app: 'finance-dashboard', exportedAt: Date.now(), state }));
    toast(`Đã xuất file ${name}`, 'ok');
  };
  root.querySelector('#bk-import').onchange = async (e) => {
    const input = e.target;
    const file = input.files[0];
    if (!file) return;
    if (!confirm('Dữ liệu trên máy này sẽ bị thay bằng dữ liệu trong file. Tiếp tục?')) { input.value = ''; return; }
    try {
      replaceState(sync.parsePayload(await file.text()));
      commit({ edit: true });
      ctx.afterStateReplaced();
      toast('Đã nhập dữ liệu', 'ok');
    } catch (err) {
      toast(err instanceof SyntaxError ? 'File không phải JSON hợp lệ' : err.message, 'error');
    }
    input.value = ''; // chọn lại đúng file đó lần sau vẫn chạy
  };
  root.querySelector('#bk-reset').onclick = () => {
    if (!confirm('Xóa TOÀN BỘ dữ liệu trên máy này? Nếu đang bật tự động đồng bộ, file trên cloud cũng sẽ bị ghi đè. Hãy xuất JSON trước nếu cần.')) return;
    replaceState({});
    commit({ edit: true });
    ctx.afterStateReplaced();
    toast('Đã xóa toàn bộ dữ liệu trên máy này', 'ok');
  };
}
