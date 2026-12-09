// Các phép tính cho thẻ "Mục tiêu", "Tóm tắt tháng" và nhắc mua định kỳ — hàm thuần, không đụng DOM / state.
import { monthSummary, shiftMonth } from './budget.js';

const DAY = 864e5;
const ymOf = (date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
const endOfMonth = (ym) => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0); }; // ngày cuối tháng (giờ máy)
const dayKey = (d) => `${ymOf(d)}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Tiến độ mục tiêu tài sản ròng.
 * monthlyUsd: mức tài sản tăng thêm mỗi tháng (để dành / xu hướng) — không có hoặc ≤ 0 thì không ước tính ngày đạt.
 */
export function goalProgress({ totalUsd, goalUsd, monthlyUsd, now = new Date() }) {
  if (!(goalUsd > 0)) return null;
  const pct = Math.max(0, totalUsd / goalUsd);
  const remaining = Math.max(0, goalUsd - totalUsd);
  const done = remaining === 0;
  let months = null;
  let eta = null;
  if (!done && monthlyUsd > 0) {
    months = Math.ceil(remaining / monthlyUsd);
    if (months <= 600) eta = ymOf(new Date(now.getFullYear(), now.getMonth() + months, 1));
    else months = null; // > 50 năm: coi như không ước tính được
  }
  return { pct, remaining, done, months, eta };
}

/**
 * Tài sản ròng tăng trung bình mỗi tháng theo các ảnh chụp hằng ngày (dùng khi chưa nhập thu chi).
 * Cần ít nhất ~30 ngày dữ liệu.
 */
export function snapshotTrend(snapshots, now = new Date(), days = 90) {
  if (!snapshots?.length) return null;
  const last = snapshots.at(-1);
  const from = dayKey(new Date(now.getTime() - days * DAY));
  const first = snapshots.find((s) => s.date >= from) || snapshots[0];
  const span = (Date.parse(last.date) - Date.parse(first.date)) / DAY;
  if (span < 30) return null;
  return ((last.total - first.total) / span) * 30.44;
}

/** Ảnh chụp cuối cùng có ngày ≤ date (yyyy-mm-dd). */
const snapAt = (snapshots, date) => {
  let hit = null;
  for (const s of snapshots || []) if (s.date <= date) hit = s; else break;
  return hit;
};

/**
 * Tài sản ròng thay đổi bao nhiêu trong `days` ngày qua (so với ảnh chụp cũ nhất trong khoảng đó nếu chưa đủ ngày).
 * Cần ít nhất 7 ngày dữ liệu. → { change, pct, days } | null
 */
export function netWorthChange(snapshots, now = new Date(), days = 30) {
  const last = snapshots?.at(-1);
  if (!last) return null;
  const base = snapAt(snapshots, dayKey(new Date(now.getTime() - days * DAY))) || snapshots[0];
  const span = Math.round((Date.parse(last.date) - Date.parse(base.date)) / DAY);
  if (span < 7) return null;
  const change = last.total - base.total;
  return { change, pct: base.total ? change / Math.abs(base.total) : null, days: span };
}

/** Tài khoản tiền mặt lâu chưa đối chiếu với ngân hàng (số dư tự cộng/trừ dễ lệch dần). */
export function staleAccounts(cash = [], now = Date.now(), days = 30) {
  return cash
    .filter((c) => c.anchorAt && now - c.anchorAt > days * DAY)
    .map((c) => ({ id: c.id, name: c.name, days: Math.floor((now - c.anchorAt) / DAY) }));
}

/** Tóm tắt 1 tháng: thu chi (so với tháng trước), tài sản ròng đầu → cuối tháng. */
export function monthRecap({ budget, ym, snapshots = [], now = new Date() }) {
  const cur = monthSummary(budget, ym);
  const prev = monthSummary(budget, shiftMonth(ym, -1));
  const isCurrent = ym === ymOf(now);
  const endDate = isCurrent ? now : endOfMonth(ym);
  const startDate = endOfMonth(shiftMonth(ym, -1)); // chốt cuối tháng trước

  const s0 = snapAt(snapshots, dayKey(startDate));
  const s1 = snapAt(snapshots, dayKey(endDate));
  const net = s0 && s1 && s1.date > s0.date
    ? { start: s0.total, end: s1.total, change: s1.total - s0.total, pct: s0.total ? (s1.total - s0.total) / Math.abs(s0.total) : null }
    : null;

  return {
    ym, isCurrent,
    income: cur.income, spend: cur.spend, saved: cur.saved, hasBudget: cur.txs.length > 0,
    spendPrev: prev.txs.length ? prev.spend : null,
    spendDelta: prev.txs.length && prev.spend > 0 ? cur.spend / prev.spend - 1 : null,
    net,
  };
}
