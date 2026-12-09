import test from 'node:test';
import assert from 'node:assert/strict';
import { goalProgress, snapshotTrend, monthRecap, netWorthChange, staleAccounts } from '../js/insights.js';
import { defaultBudget } from '../js/budget.js';

test('netWorthChange: so với 30 ngày trước, chưa đủ 30 ngày thì so với ảnh chụp đầu tiên, dưới 7 ngày thì không', () => {
  const now = new Date(2026, 10, 25, 12);
  const snaps = [{ date: '2026-10-01', total: 800 }, { date: '2026-10-20', total: 1000 }, { date: '2026-11-25', total: 1100 }];
  assert.deepEqual(netWorthChange(snaps, now), { change: 100, pct: 0.1, days: 36 });
  assert.deepEqual(netWorthChange(snaps.slice(1), now, 90), { change: 100, pct: 0.1, days: 36 });
  assert.equal(netWorthChange([{ date: '2026-11-20', total: 1 }, { date: '2026-11-25', total: 2 }], now), null);
});

test('staleAccounts: tài khoản quá 30 ngày chưa đối chiếu', () => {
  const now = Date.UTC(2026, 10, 25);
  const r = staleAccounts([{ id: 'a', name: 'VCB', anchorAt: now - 34 * 864e5 }, { id: 'b', name: 'TCB', anchorAt: now - 5 * 864e5 }, { id: 'c', name: 'Vàng' }], now);
  assert.deepEqual(r, [{ id: 'a', name: 'VCB', days: 34 }]);
});

test('goalProgress: % và tháng dự kiến đạt', () => {
  const g = goalProgress({ totalUsd: 25000, goalUsd: 40000, monthlyUsd: 1000, now: new Date(2026, 9, 2) });
  assert.equal(g.pct, 0.625);
  assert.equal(g.remaining, 15000);
  assert.equal(g.months, 15);
  assert.equal(g.eta, '2028-01');
  assert.equal(goalProgress({ totalUsd: 1, goalUsd: 10, monthlyUsd: 0 }).eta, null); // không để dành → không ước tính
  assert.equal(goalProgress({ totalUsd: 50, goalUsd: 40, monthlyUsd: 5 }).done, true);
  assert.equal(goalProgress({ totalUsd: 1, goalUsd: 0 }), null);
});

test('snapshotTrend: tăng trung bình mỗi tháng, cần ≥ 30 ngày', () => {
  const snaps = [{ date: '2026-07-04', total: 1000 }, { date: '2026-10-02', total: 1900 }];
  assert.ok(Math.abs(snapshotTrend(snaps, new Date(2026, 9, 2)) - 304.4) < 0.5);
  assert.equal(snapshotTrend([{ date: '2026-09-20', total: 1 }, { date: '2026-10-02', total: 2 }], new Date(2026, 9, 2)), null);
});

test('monthRecap: thu chi so tháng trước, tài sản ròng đầu → cuối tháng', () => {
  const b = defaultBudget();
  const exp = b.categories.find((c) => c.type === 'expense').id;
  b.txs.push({ id: '1', date: '2026-08-10', type: 'expense', amount: 1000, cat: exp });
  b.txs.push({ id: '2', date: '2026-09-10', type: 'expense', amount: 1500, cat: exp });
  b.txs.push({ id: '3', date: '2026-09-01', type: 'income', amount: 5000 });
  const snaps = [
    { date: '2026-08-25', total: 900 }, { date: '2026-08-31', total: 1000 },
    { date: '2026-09-15', total: 1100 }, { date: '2026-09-30', total: 1200 }, { date: '2026-10-01', total: 1300 },
  ];
  const r = monthRecap({ budget: b, ym: '2026-09', snapshots: snaps, now: new Date(2026, 9, 2) });
  assert.equal(r.spend, 1500);
  assert.equal(r.income, 5000);
  assert.equal(r.spendDelta, 0.5);
  assert.deepEqual(r.net && [r.net.start, r.net.end, r.net.change], [1000, 1200, 200]);
  // tháng hiện tại: cuối kỳ = hôm nay
  const c = monthRecap({ budget: b, ym: '2026-10', snapshots: snaps, now: new Date(2026, 9, 2) });
  assert.equal(c.isCurrent, true);
  assert.equal(c.net.change, 100);
});
