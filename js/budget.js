// Quản lý thu chi cá nhân theo phương pháp "hũ" (JARS rút gọn còn 4 hũ).
// Mọi số tiền lưu bằng tiền tệ chính (settings.currency, xem currency.js).

export const DEFAULT_JARS = [
  { id: 'nec', name: 'Thiết yếu', pct: 30, color: '#4f7cff' },
  { id: 'save', name: 'Tiết kiệm', pct: 20, color: '#17c3a5' },
  { id: 'invest', name: 'Đầu tư', pct: 35, color: '#a162f7' },
  { id: 'play', name: 'Hưởng thụ', pct: 15, color: '#f5a524' },
];

// Hũ "tiêu dùng" (tiền thực sự mất đi). Tiết kiệm & Đầu tư là tiền để dành → tính vào tỷ lệ tiết kiệm.
export const SPEND_JARS = new Set(['nec', 'play']);

export const DEFAULT_CATEGORIES = [
  { id: 'food', name: 'Ăn uống', icon: '🍜', type: 'expense', jar: 'nec' },
  { id: 'transport', name: 'Di chuyển', icon: '🛵', type: 'expense', jar: 'nec' },
  { id: 'bills', name: 'Hóa đơn & điện thoại', icon: '📱', type: 'expense', jar: 'nec' },
  { id: 'health', name: 'Sức khỏe', icon: '💊', type: 'expense', jar: 'nec' },
  { id: 'family', name: 'Gửi gia đình', icon: '🏠', type: 'expense', jar: 'nec' },
  { id: 'debtpay', name: 'Trả nợ', icon: '💳', type: 'expense', jar: 'nec' },
  { id: 'cafe', name: 'Cafe & đi chơi', icon: '☕', type: 'expense', jar: 'play' },
  { id: 'shopping', name: 'Mua sắm', icon: '🛍️', type: 'expense', jar: 'play' },
  { id: 'travel', name: 'Du lịch', icon: '✈️', type: 'expense', jar: 'play' },
  { id: 'fun', name: 'Giải trí', icon: '🎮', type: 'expense', jar: 'play' },
  { id: 'gift', name: 'Quà tặng', icon: '🎁', type: 'expense', jar: 'play' },
  { id: 'saving', name: 'Gửi tiết kiệm', icon: '🏦', type: 'expense', jar: 'save' },
  { id: 'emergency', name: 'Quỹ dự phòng', icon: '🛟', type: 'expense', jar: 'save' },
  { id: 'crypto', name: 'Nạp crypto', icon: '🪙', type: 'expense', jar: 'invest' },
  { id: 'stock', name: 'Mua CK / quỹ', icon: '📈', type: 'expense', jar: 'invest' },
  { id: 'salary', name: 'Lương', icon: '💼', type: 'income' },
  { id: 'bonus', name: 'Thưởng', icon: '🎉', type: 'income' },
  { id: 'side', name: 'Thu nhập phụ', icon: '💡', type: 'income' },
  { id: 'invincome', name: 'Lãi đầu tư', icon: '📊', type: 'income' },
  { id: 'otherin', name: 'Thu khác', icon: '➕', type: 'income' },
];

export function defaultBudget() {
  return {
    jars: DEFAULT_JARS.map((j) => ({ ...j })),
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    txs: [], // { id, date:'YYYY-MM-DD', time:'HH:MM'|null, type:'expense'|'income', amount, cat, note, acc (id tài khoản tiền mặt), u (sửa lúc) }
    deleted: {}, // id -> thời điểm xóa (để đồng bộ nhiều máy không "hồi sinh" giao dịch đã xóa)
    recurring: [], // { id, type, amount, cat, note, day, every (tháng), startMonth:'YYYY-MM', acc, active }
    debts: [], // { id, name, balance, rate, monthly, currency }
    emergencyTarget: 6,
    configAt: 0, // lần sửa cấu hình (hũ, danh mục, định kỳ, nợ) gần nhất
  };
}

/** "50k" → 50000, "1.5tr" / "1,5tr" / "2m" → triệu, "150.000" → 150000. */
export function parseAmount(input) {
  let s = String(input ?? '').trim().toLowerCase().replace(/\s+/g, '').replace(/đ|vnd|₫|[$€£¥₹]/g, '');
  if (!s) return NaN;
  const short = s.match(/^(\d+)(k|tr|triệu|m|tỷ|ty)(\d{1,3})$/); // 1tr2 = 1,2 triệu, 2k5 = 2.500
  if (short) s = `${short[1]}.${short[3]}${short[2]}`;
  // Both separators present: the last one is the decimal point ("1,234.56" / "1.234,56").
  const both = s.match(/^(\d{1,3}(?:([.,])\d{3})+)([.,])(\d+)$/);
  if (both && both[2] !== both[3]) return Number(both[1].split(both[2]).join('') + '.' + both[4]);
  const m = s.match(/^([\d.,]+)(k|n|nghìn|ngàn|tr|triệu|m|tỷ|ty|b)?$/);
  if (!m) return NaN;
  const [, num, unit] = m;
  if (unit) {
    const v = Number(num.replace(',', '.'));
    const mult = { k: 1e3, n: 1e3, nghìn: 1e3, ngàn: 1e3, tr: 1e6, triệu: 1e6, m: 1e6, tỷ: 1e9, ty: 1e9, b: 1e9 }[unit];
    return Math.round(v * mult);
  }
  if (/^\d{1,3}([.,]\d{3})+$/.test(num)) return Number(num.replace(/[.,]/g, '')); // 150.000 / 1,500
  if (/^\d+([.,]\d+)?$/.test(num)) return Number(num.replace(',', '.')); // 1.5 / 2,25 là số thập phân
  return NaN;
}

export const monthKey = (d) => String(d).slice(0, 7);
export function shiftMonth(ym, n) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return d.toISOString().slice(0, 7);
}
export const localToday = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Sinh giao dịch định kỳ còn thiếu tới hôm nay. id cố định → nhiều máy cùng sinh cũng không bị trùng. */
export function generateRecurring(b, today = localToday()) {
  const have = new Set(b.txs.map((t) => t.id));
  let n = 0;
  for (const r of b.recurring) {
    if (r.active === false) continue;
    const every = Math.max(1, Number(r.every) || 1); // chu kỳ: 1 = hằng tháng, 3 = mỗi quý…
    for (let ym = r.startMonth; ym <= monthKey(today); ym = shiftMonth(ym, every)) {
      const day = String(Math.min(Math.max(Number(r.day) || 1, 1), 28)).padStart(2, '0');
      const date = `${ym}-${day}`;
      if (date > today) break;
      const id = `rec:${r.id}:${ym}`;
      if (have.has(id) || b.deleted[id]) continue;
      b.txs.push({ id, date, type: r.type, amount: Number(r.amount), cat: r.cat, note: r.note || '', acc: r.acc || null, at: Date.now(), u: 0 }); // u = 0: khoản người dùng đã sửa ở máy khác luôn thắng khi gộp
      have.add(id);
      n++;
    }
  }
  return n;
}

export function catMap(b) {
  return Object.fromEntries(b.categories.map((c) => [c.id, c]));
}

/** Tổng hợp 1 tháng. */
export function monthSummary(b, ym) {
  const cats = catMap(b);
  const txs = b.txs.filter((t) => monthKey(t.date) === ym);
  let income = 0;
  let spend = 0; // tiêu dùng (Thiết yếu + Hưởng thụ)
  let saved = 0; // chuyển vào Tiết kiệm / Đầu tư
  const byJar = Object.fromEntries(b.jars.map((j) => [j.id, 0]));
  const byCat = {};
  for (const t of txs) {
    const a = Number(t.amount) || 0;
    if (t.type === 'income') { income += a; continue; }
    const jar = cats[t.cat]?.jar || 'nec';
    byJar[jar] = (byJar[jar] || 0) + a;
    byCat[t.cat] = (byCat[t.cat] || 0) + a;
    if (SPEND_JARS.has(jar)) spend += a; else saved += a;
  }
  const jars = b.jars.map((j) => {
    const alloc = (income * (Number(j.pct) || 0)) / 100;
    const used = byJar[j.id] || 0;
    return { ...j, alloc, used, left: alloc - used, ratio: alloc ? used / alloc : used ? Infinity : 0 };
  });
  const keep = income - spend; // phần không tiêu dùng (để dành + đầu tư + còn dư)
  return {
    ym, txs, income, spend, saved,
    left: income - spend - saved,
    savingsRate: income > 0 ? keep / income : null,
    jars, byCat,
  };
}

/**
 * Thẻ "Còn tiêu được": ngân sách tiêu dùng = phần thu nhập của hũ Thiết yếu + Hưởng thụ.
 * S = monthSummary(b, ym). status: 'noIncome' (tháng chưa có thu nhập) | 'ok' | 'over'.
 * daysLeft / perDay chỉ có ở tháng hiện tại (tính cả hôm nay).
 */
export function spendingBudget(S, ym, today = localToday()) {
  const jars = S.jars.filter((j) => SPEND_JARS.has(j.id));
  const budget = jars.reduce((a, j) => a + j.alloc, 0);
  const spent = jars.reduce((a, j) => a + j.used, 0);
  const left = budget - spent;
  const status = S.income <= 0 ? 'noIncome' : left < 0 ? 'over' : 'ok';
  let daysLeft = null;
  if (ym === monthKey(today)) {
    const [y, m] = ym.split('-').map(Number);
    daysLeft = new Date(Date.UTC(y, m, 0)).getUTCDate() - Number(today.slice(8, 10)) + 1;
  }
  return { budget, spent, left, status, daysLeft, perDay: daysLeft && left > 0 ? left / daysLeft : null };
}

const addDays = (date, n) => { const d = new Date(date + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

/** Dự báo cuối tháng theo tốc độ tiêu hiện tại (chỉ tháng đang chạy, từ ngày thứ 3 trở đi cho đỡ nhiễu). */
export function spendForecast(sb, ym, today = localToday()) {
  if (sb.status === 'noIncome' || ym !== monthKey(today)) return null;
  const day = Number(today.slice(8, 10));
  if (day < 3 || !(sb.spent > 0)) return null;
  const [y, m] = ym.split('-').map(Number);
  const projected = (sb.spent / day) * new Date(Date.UTC(y, m, 0)).getUTCDate();
  return { projected, over: projected - sb.budget };
}

/** Khoản chi định kỳ sẽ tới hạn trong `days` ngày tới (chưa được sinh ra). */
export function upcomingBills(b, today = localToday(), days = 7) {
  const until = addDays(today, days);
  const out = [];
  for (const r of b.recurring) {
    if (r.active === false || r.type !== 'expense' || !r.startMonth) continue;
    const every = Math.max(1, Number(r.every) || 1);
    const day = String(Math.min(Math.max(Number(r.day) || 1, 1), 28)).padStart(2, '0');
    for (let ym = r.startMonth; ym <= monthKey(until); ym = shiftMonth(ym, every)) {
      const date = `${ym}-${day}`;
      if (date > today && date <= until) { out.push({ ...r, date }); break; }
    }
  }
  return out.sort((x, y) => x.date.localeCompare(y.date));
}

/** Các cặp (danh mục, số tiền) ghi nhiều nhất `days` ngày qua — để chạm 1 lần là điền sẵn. */
export function quickPicks(b, today = localToday(), n = 4, days = 60) {
  const from = addDays(today, -days);
  const m = new Map();
  for (const t of b.txs) {
    if (t.type !== 'expense' || t.date < from || t.date > today || t.id.startsWith('rec:')) continue;
    const k = `${t.cat}|${t.amount}`;
    const cur = m.get(k) || { cat: t.cat, amount: Number(t.amount), count: 0, last: '' };
    cur.count++;
    if (t.date > cur.last) cur.last = t.date;
    m.set(k, cur);
  }
  return [...m.values()].filter((p) => p.count >= 2)
    .sort((x, y) => y.count - x.count || y.last.localeCompare(x.last)).slice(0, n);
}

const fold = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();

// Từ khóa (không dấu) → danh mục mặc định, cho ô gõ nhanh. Tên danh mục cũng được so khớp.
const QUICK_WORDS = {
  food: ['an', 'com', 'pho', 'bun', 'banh mi', 'an sang', 'an trua', 'an toi', 'nhau', 'lau', 'di cho', 'sieu thi',
    'food', 'breakfast', 'lunch', 'dinner', 'groceries', 'grocery', 'restaurant', 'takeout'],
  cafe: ['cafe', 'ca phe', 'cf', 'tra sua', 'tra', 'di choi', 'coffee', 'tea', 'drinks', 'bar'],
  transport: ['xang', 'grab', 'be', 'taxi', 'xe', 'gui xe', 'xe om', 'bus', 'uber', 'gas', 'fuel', 'parking', 'train', 'metro'],
  bills: ['dien', 'nuoc', 'internet', 'wifi', 'mang', 'dien thoai', 'hoa don', 'tien nha', 'thue nha',
    'rent', 'electricity', 'water', 'phone', 'bill', 'bills', 'utilities'],
  health: ['thuoc', 'kham', 'benh vien', 'nha khoa', 'gym', 'pharmacy', 'doctor', 'dentist', 'medicine'],
  family: ['gia dinh', 'bo me', 'gui nha', 'bieu', 'family', 'parents'],
  debtpay: ['tra no', 'the tin dung', 'tra gop', 'loan', 'credit card'],
  shopping: ['mua', 'shopee', 'lazada', 'tiki', 'quan ao', 'giay', 'mua sam', 'shopping', 'amazon', 'clothes', 'shoes'],
  travel: ['du lich', 've may bay', 'khach san', 'homestay', 'travel', 'flight', 'hotel', 'airbnb'],
  fun: ['game', 'phim', 'netflix', 'spotify', 'youtube', 'giai tri', 'movie', 'movies', 'cinema', 'concert'],
  gift: ['qua', 'sinh nhat', 'mung', 'dam cuoi', 'li xi', 'gift', 'birthday', 'wedding'],
  saving: ['tiet kiem', 'gui tiet kiem', 'savings'],
  crypto: ['crypto', 'coin', 'binance', 'nap crypto'],
  stock: ['chung khoan', 'quy', 'dca', 'co phieu', 'stocks', 'etf'],
  salary: ['luong', 'salary', 'paycheck', 'payroll'],
  bonus: ['thuong', 'bonus'],
  side: ['thu nhap phu', 'freelance', 'job', 'side hustle'],
  invincome: ['lai', 'co tuc', 'interest', 'dividend', 'dividends'],
};

const AMOUNT_UNITS = new Set(['k', 'nghin', 'ngan', 'tr', 'trieu', 'cu', 'ty']);
const DAY_WORDS = { 'hom nay': 0, hnay: 0, today: 0, 'hom qua': -1, hqua: -1, yesterday: -1, 'hom kia': -2, hkia: -2 };
const EN_DAYS = { sun: 0, mon: 1, tue: 2, wed: 3, thu: 4, fri: 5, sat: 6 };

/** Thứ trong tuần (0 = CN) → ngày gần nhất không sau hôm nay. */
function lastWeekday(today, wd) {
  const back = (new Date(today + 'T00:00:00Z').getUTCDay() - wd + 7) % 7;
  return addDays(today, -back);
}

/** Từ ở vị trí i (đã bỏ dấu) chỉ ngày → { date, len } (len = số từ đã dùng). dayFirst: 3/12 = ngày 3 tháng 12. */
function readDay(f, i, today, dayFirst) {
  const two = `${f[i]} ${f[i + 1] || ''}`;
  if (two in DAY_WORDS) return { date: addDays(today, DAY_WORDS[two]), len: 2 };
  if (f[i] in DAY_WORDS) return { date: addDays(today, DAY_WORDS[f[i]]), len: 1 };
  if (f[i] === 'cn') return { date: lastWeekday(today, 0), len: 1 };
  if (two === 'chu nhat') return { date: lastWeekday(today, 0), len: 2 };
  let m = f[i].match(/^t([2-7])$/);
  if (m) return { date: lastWeekday(today, m[1] - 1), len: 1 };
  if (f[i] === 'thu' && /^[2-7]$/.test(f[i + 1] || '')) return { date: lastWeekday(today, f[i + 1] - 1), len: 2 };
  m = f[i].match(/^(sun|mon|tue|wed|thu|fri|sat)(day|nesday|sday|rsday|urday|s|r|rs)?$/);
  if (m && !dayFirst) return { date: lastWeekday(today, EN_DAYS[m[1]]), len: 1 };
  m = f[i].match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?$/);
  if (m) {
    const [d, mo] = dayFirst ? [Number(m[1]), Number(m[2])] : [Number(m[2]), Number(m[1])];
    let y = Number(m[3]) || Number(today.slice(0, 4));
    const iso = (yy) => `${yy}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (!m[3] && iso(y) > today) y--; // "28/12" gõ vào đầu tháng 1 → năm ngoái
    const date = iso(y);
    if (d >= 1 && d <= 31 && mo >= 1 && mo <= 12 && !Number.isNaN(new Date(date + 'T00:00:00Z').getTime())) return { date, len: 1 };
  }
  return null;
}

/** "8h", "8h30", "20:15", "8pm", "8:30am" (+ "sáng / trưa / chiều / tối / đêm" theo sau) → { time: 'HH:MM', len }. */
function readTime(f, i) {
  const m = f[i].match(/^(\d{1,2})(?:(?:h|g|:)(\d{2})?p?|(?::(\d{2}))?(am|pm))$/);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2] || m[3] || 0);
  if (h > 23 || min > 59) return null;
  if (m[4]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[4] === 'pm' ? 12 : 0);
  }
  const part = f[i + 1];
  let len = 1;
  if (!m[4] && ['sang', 'trua', 'chieu', 'toi', 'dem'].includes(part)) {
    len = 2;
    if ((part === 'chieu' || part === 'toi') && h < 12) h += 12;
    if (part === 'trua' && h < 3) h += 12;
    if (part === 'dem' && h >= 6 && h < 12) h += 12;
  }
  return { time: `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`, len };
}

/**
 * Ô gõ nhanh: "cà phê 35k", "lương 25tr", "grab 45k hôm qua 8h tối momo", "coffee 4.5 yesterday 8am"
 * → { amount, cat, type, note, date, time, acc } (date / time / acc = null khi không gõ).
 * Ghi chú đã từng ghi → lấy lại danh mục (và số tiền, nếu chưa gõ) của lần gần nhất;
 * không thì danh mục khớp từ khóa dài nhất. Phần chữ còn lại (giữ dấu) làm ghi chú.
 */
export function parseQuickEntry(text, b, { today = localToday(), accounts = [], dayFirst = true } = {}) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  const f = words.map(fold);
  let amount = NaN;
  let date = null;
  let time = null;
  let rest = [];
  for (let i = 0; i < words.length;) {
    const day = !date && readDay(f, i, today, dayFirst);
    if (day) { date = day.date; i += day.len; continue; }
    const t = !time && readTime(f, i);
    if (t) { time = t.time; i += t.len; continue; }
    if (Number.isNaN(amount) && /\d/.test(words[i])) {
      const unit = AMOUNT_UNITS.has(f[i + 1]) ? f[i + 1] : '';
      const v = parseAmount(words[i] + ({ cu: 'tr', trieu: 'tr', nghin: 'k', ngan: 'k' }[unit] ?? unit));
      if (v > 0) { amount = v; i += unit ? 2 : 1; continue; }
    }
    rest.push(words[i]);
    i++;
  }

  // tài khoản: khớp nguyên tên (không dấu), lấy tên dài nhất, bỏ khỏi ghi chú
  let acc = null;
  const rf = rest.map(fold);
  let hit = null;
  for (const c of accounts) {
    const name = fold(c.name).split(/\s+/).filter(Boolean);
    if (!name.length) continue;
    for (let i = 0; i + name.length <= rf.length; i++) {
      if (name.every((w, j) => rf[i + j] === w) && (!hit || name.length > hit.len)) hit = { id: c.id, i, len: name.length };
    }
  }
  if (hit) { acc = hit.id; rest = rest.filter((_, j) => j < hit.i || j >= hit.i + hit.len); }

  const note = rest.join(' ');
  const key = fold(note).trim();
  let past = null;
  if (key) for (const t of b.txs) if (fold(t.note).trim() === key && (!past || t.date >= past.date)) past = t;
  const cats = catMap(b);
  let cat = past && cats[past.cat] ? cats[past.cat] : null;
  if (!cat) {
    const phrase = ` ${fold(note)} `;
    let best = null;
    for (const c of b.categories) {
      for (const k of [fold(c.name), ...(QUICK_WORDS[c.id] || [])]) {
        if (k && phrase.includes(` ${k} `) && (!best || k.length > best.k.length)) best = { c, k };
      }
    }
    cat = best?.c || null;
  }
  if (!(amount > 0) && past && cat?.id === past.cat) amount = Number(past.amount);
  return {
    amount: amount > 0 ? amount : null,
    cat: cat?.id || null,
    type: cat?.type || 'expense',
    note, date, time, acc,
  };
}

/** Gõ nhiều khoản 1 lần: mỗi dòng hoặc mỗi đoạn cách nhau bằng ";" là 1 khoản. */
export function parseQuickBatch(text, b, opts) {
  return String(text || '').split(/[\n;]+/).map((s) => s.trim()).filter(Boolean).map((s) => parseQuickEntry(s, b, opts));
}

/** Giờ của khoản ('HH:MM' hoặc ''): giờ đã nhập, không thì giờ ghi nếu ghi đúng ngày đó (ghi bù ngày cũ thì không biết giờ). */
export function txClock(t) {
  if (t.time) return t.time;
  const at = t.at ?? t.u;
  if (!at || String(t.id).startsWith('rec:')) return '';
  const d = new Date(at);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` === t.date ? `${p(d.getHours())}:${p(d.getMinutes())}` : '';
}

/** Mức thường của 1 danh mục (trung vị 90 ngày, cần ≥ 5 khoản). Khoản mới > 3× mức này → hỏi lại cho chắc. */
export function unusualAmount(b, cat, amount, today = localToday(), minDiff = 100000) {
  const from = addDays(today, -90);
  const list = b.txs.filter((t) => t.cat === cat && t.type === 'expense' && t.date >= from).map((t) => Number(t.amount)).sort((x, y) => x - y);
  if (list.length < 5) return null;
  const typical = list[Math.floor(list.length / 2)];
  return amount > typical * 3 && amount - typical >= minDiff ? { typical, times: amount / typical } : null;
}

/** Tìm giao dịch ở mọi tháng theo ghi chú, tên danh mục hoặc tên tài khoản (không phân biệt dấu). */
export function searchTxs(b, query, accName = () => '') {
  const q = fold(query).trim();
  if (!q) return [];
  const cats = catMap(b);
  return b.txs.filter((t) => fold(`${t.note} ${cats[t.cat]?.name || t.cat} ${accName(t.acc)}`).includes(q));
}

/** Nhãn nhóm ngày trong danh sách: "Hôm nay", "Hôm qua", hoặc thứ + ngày/tháng. */
export function dayLabel(date, today = localToday(), loc = 'vi-VN') {
  if (date === today) return 'Hôm nay';
  const y = new Date(today + 'T00:00:00Z');
  y.setUTCDate(y.getUTCDate() - 1);
  if (date === y.toISOString().slice(0, 10)) return 'Hôm qua';
  const s = new Date(date + 'T00:00').toLocaleDateString(loc, { weekday: 'short', day: '2-digit', month: '2-digit' });
  return s.charAt(0).toUpperCase() + s.slice(1); // "th 7, 03/10" → "Th 7, 03/10"
}

// sep = dấu nhóm nghìn: '.' (tiếng Việt: 45.000, "1,5" là một phẩy năm) hoặc ',' (tiếng Anh: 45,000, "1.5")
const grouped = (raw, sep) => (sep === ',' ? /^[\d,]+$/ : /^[\d.]+$/).test(raw);

/** Ô số tiền: chỉ có chữ số và dấu nhóm nghìn → nhóm lại cho dễ đọc; kiểu gõ tắt (45k, 1,5tr) giữ nguyên. */
export function formatAmountInput(s, sep = '.') {
  const raw = String(s ?? '');
  if (!grouped(raw, sep)) return raw;
  return raw.split(sep).join('').replace(/^0+(?=\d)/, '').replace(/\B(?=(\d{3})+(?!\d))/g, sep);
}

/** Nút nhanh dưới ô số tiền: '000' thêm 3 số 0; 'k' / 'tr' nhân số đang gõ với nghìn / triệu. */
export function applyAmountKey(s, key, sep = '.') {
  const raw = String(s ?? '').trim();
  if (!raw) return '';
  const isGrouped = grouped(raw, sep);
  if (key === '000') return isGrouped ? formatAmountInput(raw + '000', sep) : raw;
  // số đã nhóm ("4.500") là số nguyên; còn lại là số thập phân đang gõ ("1,5" / "1.5")
  const n = isGrouped ? Number(raw.split(sep).join('')) : Number(sep === '.' ? raw.replace(',', '.') : raw);
  if (!(n > 0)) return raw;
  return formatAmountInput(String(Math.round(n * (key === 'tr' ? 1e6 : 1e3))), sep);
}

/**
 * Hoàn tác xóa giao dịch: thêm lại bản sao với id mới. Không gỡ dấu xóa của id cũ được, vì dấu xóa
 * được gộp giữa các máy (mergeBudget) — máy kia vẫn còn dấu xóa sẽ xóa lại ở lần đồng bộ sau.
 */
export function restoreTx(b, tx, id) {
  const copy = { ...tx, id, at: tx.at ?? tx.u, u: Date.now() }; // giữ lúc ghi gốc: số dư tài khoản không bị trừ lại
  b.txs.push(copy);
  return copy;
}

/** Trung bình các tháng đầy đủ gần nhất (bỏ tháng hiện tại nếu còn dang dở). */
export function recentAverage(b, months = 3, today = localToday()) {
  const cur = monthKey(today);
  const list = [];
  for (let i = 1; i <= months; i++) list.push(monthSummary(b, shiftMonth(cur, -i)));
  const withData = list.filter((m) => m.txs.length);
  if (!withData.length) return null;
  const avg = (k) => withData.reduce((a, m) => a + m[k], 0) / withData.length;
  const income = avg('income');
  const spend = avg('spend');
  return { months: withData.length, income, spend, saved: avg('saved'), savingsRate: income > 0 ? (income - spend) / income : null };
}

// Tổng nợ theo tiền tệ chính; rate = số tiền chính / 1 USD
export const debtTotal = (b, rate) => b.debts.reduce((a, d) => a + (Number(d.balance) || 0) * (d.currency === 'USD' ? rate : 1), 0);
export const debtMonthly = (b, rate) => b.debts.reduce((a, d) => a + (Number(d.monthly) || 0) * (d.currency === 'USD' ? rate : 1), 0);

/**
 * Điểm sức khỏe tài chính 0–100. Mỗi tiêu chí thiếu dữ liệu sẽ bị bỏ qua và điểm được quy đổi theo phần còn lại.
 * input: { savingsRate, emergencyMonths, emergencyTarget, debtToIncome, jarsOver }
 */
export function healthScore(x) {
  const parts = [];
  const clamp = (v) => Math.max(0, Math.min(1, v));
  if (x.savingsRate != null) {
    parts.push({
      key: 'savings', label: 'Tỷ lệ tiết kiệm', weight: 30, score: clamp(x.savingsRate / 0.3),
      tip: x.savingsRate < 0.1 ? 'Tỷ lệ tiết kiệm dưới 10% — thử giảm hũ Hưởng thụ hoặc tăng thu nhập.'
        : x.savingsRate < 0.3 ? 'Nên nâng tỷ lệ tiết kiệm lên ≥ 30% khi còn sống cùng gia đình.' : null,
    });
  }
  if (x.emergencyMonths != null) {
    const target = x.emergencyTarget || 6;
    parts.push({
      key: 'emergency', label: 'Quỹ dự phòng', weight: 30, score: clamp(x.emergencyMonths / target),
      tip: x.emergencyMonths < target ? `Quỹ dự phòng mới đủ ${x.emergencyMonths.toFixed(1).replace('.', ',')} tháng chi tiêu, mục tiêu ${target} tháng (tiền mặt).` : null,
    });
  }
  if (x.debtToIncome != null) {
    parts.push({
      key: 'debt', label: 'Nợ / thu nhập', weight: 20, score: clamp(1 - (x.debtToIncome - 0.1) / 0.3),
      tip: x.debtToIncome > 0.3 ? `Tiền trả nợ chiếm ${(x.debtToIncome * 100).toFixed(0)}% thu nhập — nên dưới 30%.` : null,
    });
  }
  if (x.jarsOver != null) {
    parts.push({
      key: 'jars', label: 'Giữ đúng ngân sách hũ', weight: 20, score: x.jarsOver ? clamp(1 - x.jarsOver * 0.5) : 1,
      tip: x.jarsOver ? `${x.jarsOver} hũ tiêu dùng (Thiết yếu / Hưởng thụ) đang vượt hạn mức tháng này.` : null,
    });
  }
  const totalW = parts.reduce((a, p) => a + p.weight, 0);
  const score = totalW ? Math.round((parts.reduce((a, p) => a + p.score * p.weight, 0) / totalW) * 100) : null;
  const label = score == null ? 'Chưa đủ dữ liệu' : score >= 80 ? 'Rất tốt' : score >= 60 ? 'Khá' : score >= 40 ? 'Trung bình' : 'Cần cải thiện';
  return { score, label, parts, tips: parts.map((p) => p.tip).filter(Boolean) };
}

/** Gộp dữ liệu thu chi của 2 thiết bị: giao dịch hợp nhất (tôn trọng xóa), cấu hình theo lần sửa sau cùng. */
export function mergeBudget(a, b) {
  if (!a) return b;
  if (!b) return a;
  const cfg = (a.configAt || 0) >= (b.configAt || 0) ? a : b;
  const deleted = { ...b.deleted, ...a.deleted };
  const txs = new Map();
  for (const t of [...(b.txs || []), ...(a.txs || [])]) {
    const cur = txs.get(t.id);
    if (!cur || (t.u || 0) > (cur.u || 0)) txs.set(t.id, t);
  }
  return {
    ...cfg,
    txs: [...txs.values()].filter((t) => !deleted[t.id]).sort((x, y) => x.date.localeCompare(y.date)),
    deleted,
    configAt: Math.max(a.configAt || 0, b.configAt || 0),
  };
}

// ================= Số dư tài khoản tự cộng / trừ =================
// Tài khoản (state.cash): { id, name, currency, amount, anchorAt (ms), anchorDate ('YYYY-MM-DD') }
// amount là số dư "chốt" lần gần nhất người dùng nhập. Số dư hiện tại = amount + thu − chi
// của các giao dịch gắn với tài khoản và phát sinh SAU mốc chốt (ngày sau, hoặc cùng ngày nhưng nhập sau).

export function afterAnchor(t, c) {
  if (!c.anchorDate) return false;
  // at = lúc ghi khoản này lần đầu (u đổi mỗi lần sửa → không dùng u, kẻo sửa xong bị trừ lần nữa)
  return t.date > c.anchorDate || (t.date === c.anchorDate && (t.at ?? t.u ?? 0) > (c.anchorAt || 0));
}

/** { balance, delta, count } — balance theo đơn vị tiền của tài khoản (giao dịch thu chi theo tiền tệ chính). */
export function accountBalance(c, txs, usdVnd = 25500) {
  let delta = 0;
  let count = 0;
  for (const t of txs || []) {
    if (t.acc !== c.id || !afterAnchor(t, c)) continue;
    const v = (Number(t.amount) || 0) * (t.type === 'income' ? 1 : -1);
    delta += c.currency === 'USD' ? v / usdVnd : v;
    count++;
  }
  return { balance: (Number(c.amount) || 0) + delta, delta, count };
}

/** Chốt số dư mới (người dùng vừa đối chiếu với ngân hàng). */
export function setAnchor(c, amount, now = Date.now(), today = localToday()) {
  c.amount = amount;
  c.anchorAt = now;
  c.anchorDate = today;
}
