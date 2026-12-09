import { DAY, todayKey } from './util.js';

// Chuỗi dữ liệu theo ngày cho các biểu đồ "tài sản theo thời gian".

const dayKey = (d) => todayKey(d * DAY);

/** Lấp ngày trống bằng giá trị gần nhất trước đó → trục thời gian đều nhau. */
export function fillDaily(rows, keys) {
  if (!rows.length) return [];
  const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));
  const out = [];
  let i = 0;
  let prev = null;
  const start = Math.floor(Date.parse(sorted[0].date) / DAY);
  const end = Math.floor(Date.parse(sorted[sorted.length - 1].date) / DAY);
  for (let d = start; d <= end; d++) {
    const key = dayKey(d);
    while (i < sorted.length && sorted[i].date <= key) prev = sorted[i++];
    const row = { date: key };
    for (const k of keys) row[k] = Number(prev?.[k]) || 0;
    out.push(row);
  }
  return out;
}

export const RANGES = [['1m', '1T', 30], ['3m', '3T', 91], ['6m', '6T', 182], ['1y', '1N', 365], ['all', 'Tất cả', Infinity]];

/** Cắt chuỗi theo khoảng thời gian (tính lùi từ điểm cuối). */
export function sliceRange(rows, range) {
  const days = RANGES.find((r) => r[0] === range)?.[2] ?? Infinity;
  if (!rows.length || days === Infinity) return rows;
  const last = Date.parse(rows[rows.length - 1].date);
  const from = todayKey(last - days * DAY);
  return rows.filter((r) => r.date >= from);
}

/** Thay đổi giữa điểm đầu và cuối của khoảng đang xem. */
export function rangeChange(rows, key) {
  if (rows.length < 2) return null;
  const a = rows[0][key];
  const b = rows[rows.length - 1][key];
  return { abs: b - a, pct: a > 0 ? (b - a) / a : null };
}
