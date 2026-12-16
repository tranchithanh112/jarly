import { state, commit } from '../store.js';
import { openSheet } from '../sheet.js';
import {
  parseAmount, formatAmountInput, applyAmountKey, localToday, dayLabel, restoreTx, catMap, quickPicks, parseQuickEntry, parseQuickBatch, unusualAmount, txClock,
} from '../budget.js';
import { esc, uid, toast, fmtHome } from '../util.js';
import { tr, translateDom, locale, getLang } from '../i18n.js';
import { homeCurrency, fxRate } from '../calc.js';
import { currencyInfo, currencySymbol } from '../currency.js';

// Bảng ghi / sửa 1 khoản thu chi + các phần dùng chung với bảng "khoản tự động" (Thiết lập).

const KIND = { expense: 'chi', income: 'thu' };

/** Dấu nhóm nghìn trong ô số tiền theo ngôn ngữ: 45.000 (tiếng Việt) / 45,000 (tiếng Anh). */
const amountSep = () => (getLang() === 'en' ? ',' : '.');
/** Số tiền có sẵn (khi sửa) → chữ hiện trong ô số tiền. */
export const amountText = (n) => (Number.isInteger(Number(n))
  ? formatAmountInput(String(n), amountSep())
  : String(n).replace('.', amountSep() === '.' ? ',' : '.'));

/** Tài khoản theo tiền tệ chính có thể gắn với thu chi (tự cộng / trừ số dư). */
const homeAccounts = () => state.cash.filter((c) => c.currency === homeCurrency());

/** Tài khoản dùng lần trước trên máy này. */
export function lastAccount() {
  const list = homeAccounts();
  let id;
  try { id = localStorage.getItem('fin.acc'); } catch { /* bỏ qua */ }
  if (id === 'none') return 'none';
  return list.some((c) => c.id === id) ? id : list[0]?.id || 'none';
}

/** Ô chọn tài khoản — chỉ hiện khi đã có tài khoản theo tiền tệ chính (mục Tiền mặt ở Tổng quan). */
export function accountField(sel) {
  const list = homeAccounts();
  if (!list.length) return '';
  if (!list.some((c) => c.id === sel)) sel = 'none'; // tài khoản đã bị xóa → không tự gắn sang tài khoản khác
  return `<label class="field"><span>Tài khoản</span><select name="acc">
    ${list.map((c) => `<option value="${esc(c.id)}" ${c.id === sel ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}
    <option value="none" ${sel === 'none' ? 'selected' : ''}>Không trừ vào tài khoản</option></select></label>`;
}

/** Ô số tiền chữ to; tiền có kiểu gõ tắt (VND) thêm nút nhanh 000 / nghìn / triệu. */
export function amountField(value = '', autofocus = false, currency = homeCurrency()) {
  return `<div class="amt">
    <div class="amt-row"><input name="amount" class="amt-input" inputmode="decimal" autocomplete="off" placeholder="0"
      aria-label="Số tiền" value="${esc(value)}" ${autofocus ? 'autofocus' : ''}><span class="amt-cur">${esc(currencySymbol(currency))}</span></div>
    <div class="amt-preview small muted" aria-live="polite"></div>
    ${currencyInfo(currency).shortcuts ? `<div class="amt-keys">
      <button type="button" data-key="000">000</button>
      <button type="button" data-key="k">nghìn</button>
      <button type="button" data-key="tr">triệu</button>
    </div>` : ''}
  </div>`;
}

export function bindAmount(root) {
  const input = root.querySelector('.amt-input');
  const preview = root.querySelector('.amt-preview');
  const update = () => {
    const sep = amountSep();
    const shown = formatAmountInput(input.value, sep);
    if (shown !== input.value) {
      // giữ con trỏ sau đúng số chữ số bên trái nó (dấu chấm tự thêm / bớt không làm con trỏ nhảy về cuối)
      const digits = input.value.slice(0, input.selectionStart ?? input.value.length).replace(/\D/g, '').length;
      input.value = shown;
      let i = 0;
      for (let n = 0; i < shown.length && n < digits; i++) if (/\d/.test(shown[i])) n++;
      input.setSelectionRange(i, i);
    }
    const v = parseAmount(input.value);
    // "= 45.000 ₫" chỉ cần khi gõ kiểu tắt (45k, 1,5tr) — gõ số thường thì ô đã tự nhóm nghìn
    preview.textContent = /[^\d.,]/.test(input.value.split(sep).join('')) && v > 0 ? `= ${fmtHome(v)}` : '';
    input.classList.remove('invalid');
  };
  input.addEventListener('input', update);
  root.querySelectorAll('[data-key]').forEach((b) => {
    b.onclick = () => { input.value = applyAmountKey(input.value, b.dataset.key, amountSep()); update(); input.focus(); };
  });
  update();
  return input;
}

/** Lưới danh mục (thấy hết, không cuộn ngang). */
export function catGrid(b, type, sel) {
  return `<div class="cat-grid" role="radiogroup" aria-label="Danh mục">${b.categories.filter((c) => c.type === type).map((c) => `
    <button type="button" class="cat-btn ${c.id === sel ? 'on' : ''}" data-cat="${esc(c.id)}" role="radio" aria-checked="${c.id === sel}">
      <span class="cat-ic">${esc(c.icon || '•')}</span><span class="cat-name">${esc(c.name)}</span></button>`).join('')}</div>`;
}

/**
 * Nút Chi | Thu + lưới danh mục, vẽ lại khi đổi lựa chọn. ui = { type, cat } (sửa tại chỗ).
 * onChange() sau mỗi lần vẽ (vd đổi chữ trên nút Lưu).
 */
export function bindTypeAndCats(el, b, ui, onChange = () => {}) {
  const box = el.querySelector('.entry-cats');
  const paint = () => {
    el.querySelectorAll('[data-type]').forEach((x) => {
      x.classList.toggle('on', x.dataset.type === ui.type);
      x.setAttribute('aria-pressed', String(x.dataset.type === ui.type));
    });
    box.innerHTML = catGrid(b, ui.type, ui.cat);
    box.classList.remove('invalid');
    translateDom(box);
    box.querySelectorAll('[data-cat]').forEach((x) => {
      // đổi trạng thái tại chỗ (không vẽ lại lưới) để giữ focus bàn phím và để trình đọc màn hình đọc được lựa chọn
      x.onclick = () => {
        ui.cat = x.dataset.cat;
        box.classList.remove('invalid');
        box.querySelectorAll('[data-cat]').forEach((y) => {
          y.classList.toggle('on', y === x);
          y.setAttribute('aria-checked', String(y === x));
        });
      };
    });
    onChange();
  };
  el.querySelectorAll('[data-type]').forEach((x) => {
    x.onclick = () => {
      if (ui.type === x.dataset.type) return;
      ui.type = x.dataset.type;
      ui.cat = null; // danh mục chi và thu khác nhau → chọn lại
      paint();
    };
  });
  paint();
  return box;
}

export const typeSwitch = () => `<div class="seg full entry-type">
  <button type="button" data-type="expense">Chi</button><button type="button" data-type="income">Thu</button></div>`;

/** Thêm các khoản mới (thiếu id / at / u) rồi báo kèm nút Hoàn tác bỏ hết các khoản vừa thêm. */
function addTxs(items, message, onDone) {
  const b = state.budget;
  const now = Date.now();
  const ids = items.map((x) => { const id = uid(); b.txs.push({ ...x, id, at: now, u: now }); return id; });
  commit({ edit: true });
  const date = items[0].date;
  onDone({ date });
  toast(message, 'ok', {
    action: {
      label: 'Hoàn tác',
      run: () => {
        const bb = state.budget;
        const gone = new Set(ids);
        bb.txs = bb.txs.filter((t) => !gone.has(t.id));
        for (const id of ids) bb.deleted[id] = Date.now();
        commit({ edit: true });
        onDone({ date });
        toast(ids.length > 1 ? 'Đã bỏ các khoản vừa ghi' : 'Đã bỏ khoản vừa ghi', 'ok');
      },
    },
  });
}

/** Tóm tắt 1 khoản đã hiểu từ ô gõ nhanh: "🛵 Di chuyển · 45.000 ₫ · Hôm qua 20:00 · Momo". */
function quickSummary(q, cats) {
  const c = cats[q.cat];
  const time = q.time ? new Date(`2000-01-01T${q.time}`).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' }) : '';
  const when = [q.date ? tr(dayLabel(q.date, localToday(), locale())) : '', time].filter(Boolean).join(' ');
  return [
    c ? `${c.icon || '•'} ${tr(c.name)}` : tr('chưa rõ danh mục'),
    q.amount ? fmtHome(q.amount) : tr('chưa có số tiền'),
    when,
    q.acc ? homeAccounts().find((a) => a.id === q.acc)?.name : '',
  ].filter(Boolean).join(' · ');
}

/**
 * Bảng ghi / sửa 1 khoản. tx có sẵn = sửa. type / date: mặc định cho khoản mới.
 * onDone({ date }) sau khi lưu / xóa / hoàn tác — thường là vẽ lại tab.
 */
export function openEntry({ tx = null, type = 'expense', date = null, onDone = () => {} } = {}) {
  const editing = Boolean(tx);
  const ui = { type: tx?.type || type, cat: tx?.cat || null };
  const title = () => (editing ? `Sửa khoản ${KIND[ui.type]}` : 'Ghi khoản mới');
  const cats = catMap(state.budget);
  const picks = editing ? [] : quickPicks(state.budget);
  openSheet({
    title: title(),
    body: `<form class="entry" novalidate>
      ${editing ? '' : `<textarea class="quick-in" name="quick" rows="1" autocomplete="off" enterkeyhint="done"
        placeholder="Gõ nhanh: cà phê 35k, grab 50k hôm qua 8h tối…" aria-label="Gõ nhanh số tiền và danh mục"></textarea>
      <div class="quick-sum small muted" aria-live="polite"></div>`}
      ${typeSwitch()}
      ${picks.length ? `<div class="quick-picks" aria-label="Hay ghi">${picks.map((p) => `
        <button type="button" class="chip" data-pick="${esc(p.cat)}|${p.amount}">${esc(cats[p.cat]?.icon || '•')} ${esc(cats[p.cat]?.name || p.cat)} · ${fmtHome(p.amount, { compact: true })}</button>`).join('')}
      </div>` : ''}
      ${amountField(tx ? amountText(tx.amount) : '', !editing)}
      <div class="entry-cats"></div>
      <label class="field entry-note"><span>Ghi chú</span>
        <input name="note" placeholder="Không bắt buộc" autocomplete="off" maxlength="120" value="${esc(tx?.note || '')}"></label>
      <div class="field-row">
        <label class="field"><span>Ngày <small class="day-hint muted"></small></span>
          <input name="date" type="date" required value="${esc(tx?.date || date || localToday())}"></label>
        <label class="field"><span>Giờ</span>
          <input name="time" type="time" value="${esc(tx ? txClock(tx) : '')}"></label>
      </div>
      ${accountField(tx ? tx.acc || 'none' : lastAccount())}
      <button class="btn primary big entry-save"></button>
      ${editing ? `<button type="button" class="btn big entry-again">Ghi lại khoản này hôm nay</button>
        <button type="button" class="link danger entry-del">Xóa khoản này</button>` : ''}
    </form>`,
    onMount: (el, close) => {
      const form = el.querySelector('form');
      const amount = bindAmount(el);
      const save = el.querySelector('.entry-save');
      let batch = []; // ≥ 2 khoản gõ nhanh cùng lúc
      const saveLabel = () => {
        save.textContent = tr(batch.length > 1 ? `Lưu ${batch.length} khoản` : editing ? 'Lưu thay đổi' : `Lưu khoản ${KIND[ui.type]}`);
      };
      const catBox = bindTypeAndCats(el, state.budget, ui, () => {
        saveLabel();
        el.querySelector('#sheet-title').textContent = tr(title());
      });
      const dateInput = form.elements.date;
      const hint = el.querySelector('.day-hint');
      const showHint = () => {
        const l = dayLabel(dateInput.value, localToday(), locale());
        hint.textContent = l === 'Hôm nay' || l === 'Hôm qua' ? `(${tr(l)})` : '';
      };
      dateInput.addEventListener('input', showHint);
      showHint();

      // Gõ nhanh (gõ tay hoặc đọc bằng micro của bàn phím): tự điền số tiền, danh mục, ghi chú
      const quick = el.querySelector('.quick-in');
      // ngày / giờ / tài khoản: chỉ ghi đè khi câu gõ nhanh có nhắc tới; xóa chữ đó đi thì trả lại giá trị ban đầu
      const fields = ['date', 'time', 'acc'].map((k) => form.elements[k]).filter(Boolean);
      const base = new Map(fields.map((x) => [x, x.value]));
      fields.forEach((x) => x.addEventListener('change', () => base.set(x, x.value)));
      const sum = el.querySelector('.quick-sum');
      quick?.addEventListener('input', () => {
        quick.style.height = 'auto';
        quick.style.height = `${quick.scrollHeight}px`;
        // tiếng Anh: 12/3 = 3 tháng 12 và hiểu "mon", "tue"…
        const opts = { accounts: homeAccounts(), dayFirst: getLang() !== 'en' };
        const list = parseQuickBatch(quick.value, state.budget, opts);
        batch = list.length > 1 ? list : [];
        form.classList.toggle('multi', batch.length > 1);
        if (batch.length) {
          // nhiều khoản: ngày / giờ / tài khoản trên bảng là mặc định cho dòng nào không nhắc tới
          for (const x of fields) x.value = base.get(x);
          sum.innerHTML = `<b>${esc(tr('Hiểu là'))}:</b><ol>${batch.map((q) => `<li>${esc(quickSummary(q, cats))}</li>`).join('')}</ol>`;
        } else {
          const q = list[0] || parseQuickEntry('', state.budget, opts);
          if (q.cat && ui.type !== q.type) el.querySelector(`[data-type="${q.type}"]`).click();
          if (q.amount) { amount.value = amountText(q.amount); amount.dispatchEvent(new Event('input')); }
          if (q.cat && ui.cat !== q.cat) catBox.querySelector(`[data-cat="${CSS.escape(q.cat)}"]`)?.click();
          form.elements.note.value = q.note;
          for (const x of fields) x.value = q[x.name] || base.get(x);
          sum.textContent = list.length ? `${tr('Hiểu là')}: ${quickSummary(q, cats)}` : '';
        }
        showHint();
        saveLabel();
      });
      // Enter = lưu; Shift+Enter = xuống dòng để gõ thêm khoản (hoặc ngăn cách bằng ";")
      quick?.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); save.click(); } });

      el.querySelectorAll('[data-pick]').forEach((chip) => {
        chip.onclick = () => {
          const [cat, value] = chip.dataset.pick.split('|');
          if (ui.type !== 'expense') el.querySelector('[data-type="expense"]').click();
          amount.value = amountText(Number(value));
          amount.dispatchEvent(new Event('input'));
          catBox.querySelector(`[data-cat="${CSS.escape(cat)}"]`)?.click();
          save.focus();
        };
      });

      form.onsubmit = (e) => {
        e.preventDefault();
        const f = new FormData(form);
        if (batch.length > 1) {
          const bad = batch.findIndex((q) => !q.amount || !q.cat);
          if (bad >= 0) return toast(`Dòng ${bad + 1}: ${batch[bad].amount ? 'chưa rõ danh mục' : 'chưa có số tiền'}`, 'error');
          const acc = f.get('acc') || 'none';
          if (!editing) try { localStorage.setItem('fin.acc', acc); } catch { /* bỏ qua */ }
          const items = batch.map((q) => ({
            date: q.date || f.get('date') || localToday(), time: q.time || f.get('time') || null, type: q.type,
            amount: q.amount, cat: q.cat, note: q.note, acc: q.acc || (acc === 'none' ? null : acc),
          }));
          close();
          return addTxs(items, `Đã lưu ${items.length} khoản`, onDone);
        }
        const value = parseAmount(f.get('amount'));
        if (!(value > 0)) {
          amount.classList.add('invalid');
          amount.focus();
          return toast('Nhập số tiền lớn hơn 0', 'error');
        }
        if (!ui.cat) {
          catBox.classList.add('invalid');
          return toast('Chọn danh mục', 'error');
        }
        const d = f.get('date');
        if (!d) return toast('Chọn ngày', 'error');
        // Khoản cao bất thường so với mức thường của danh mục (hay gặp: gõ thừa số 0) → hỏi lại 1 lần
        const odd = ui.type === 'expense' && (!editing || Number(tx.amount) !== value) && unusualAmount(state.budget, ui.cat, value, undefined, 4 * fxRate());
        const oddKey = `${ui.cat}|${value}`;
        if (odd && form.dataset.confirmed !== oddKey) {
          form.dataset.confirmed = oddKey;
          amount.classList.add('invalid');
          amount.focus();
          return toast(`${fmtHome(value)} cao gấp ${Math.round(odd.times)} lần mức thường (~${fmtHome(odd.typical)}). Đúng thì bấm Lưu lần nữa.`, 'error', 8000);
        }
        const acc = f.get('acc') || 'none';
        // nhớ tài khoản cho lần ghi sau — chỉ khi ghi mới, sửa khoản cũ không đổi mặc định
        if (!editing) try { localStorage.setItem('fin.acc', acc); } catch { /* bỏ qua */ }
        const b = state.budget; // đọc lại lúc lưu: đồng bộ nền có thể đã thay state.budget
        const data = {
          date: d, time: f.get('time') || null, type: ui.type, amount: value, cat: ui.cat, note: String(f.get('note') || '').trim(),
          acc: acc === 'none' ? null : acc,
        };
        if (!editing) {
          close();
          return addTxs([data], `Đã lưu khoản ${KIND[ui.type]} ${fmtHome(value)} · ${catMap(b)[ui.cat]?.name || ''}`, onDone);
        }
        const cur = b.txs.find((t) => t.id === tx.id);
        if (!cur) return toast('Không tìm thấy khoản này — có thể vừa bị xóa trên máy khác', 'error');
        cur.at ??= cur.u; // lúc ghi gốc (khoản cũ chưa có at) — giữ nguyên để số dư tài khoản không trừ lại
        Object.assign(cur, data, { u: Date.now() });
        commit({ edit: true });
        close();
        onDone({ date: d });
        toast(`Đã cập nhật khoản ${KIND[ui.type]}`, 'ok');
      };

      el.querySelector('.entry-again')?.addEventListener('click', () => {
        const cur = state.budget.txs.find((t) => t.id === tx.id) || tx;
        close();
        addTxs([{ date: localToday(), time: null, type: cur.type, amount: Number(cur.amount), cat: cur.cat, note: cur.note || '', acc: cur.acc || null }],
          `Đã lưu khoản ${KIND[cur.type]} ${fmtHome(cur.amount)} · ${catMap(state.budget)[cur.cat]?.name || ''}`, onDone);
      });

      el.querySelector('.entry-del')?.addEventListener('click', () => {
        const b = state.budget;
        const cur = b.txs.find((t) => t.id === tx.id) || tx;
        b.txs = b.txs.filter((t) => t.id !== cur.id);
        b.deleted[cur.id] = Date.now(); // dấu xóa: máy khác đồng bộ về cũng không "hồi sinh"
        commit({ edit: true });
        close();
        onDone({ date: cur.date });
        toast(`Đã xóa khoản ${KIND[cur.type]} ${fmtHome(cur.amount)}`, 'ok', {
          action: {
            label: 'Hoàn tác',
            run: () => {
              restoreTx(state.budget, cur, uid());
              commit({ edit: true });
              onDone({ date: cur.date });
              toast(`Đã khôi phục khoản ${KIND[cur.type]}`, 'ok');
            },
          },
        });
      });
    },
  });
}
