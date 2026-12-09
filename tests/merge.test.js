import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mergeStates } from '../js/merge.js';
import { defaultBudget } from '../js/budget.js';

const base = (o = {}) => ({
  version: 1, updatedAt: 0, editedAt: 0,
  settings: { displayCurrency: 'USD' },
  cash: [], budget: defaultBudget(), snapshots: [],
  ...o,
});

test('máy mới (trống nhưng mới hơn) không xóa dữ liệu nhập tay trên cloud', () => {
  const cloud = base({
    updatedAt: 100, editedAt: 50,
    settings: { displayCurrency: 'VND' },
    cash: [{ id: 'c1', name: 'VCB' }],
  });
  const fresh = base({ updatedAt: 999 });
  const m = mergeStates(fresh, cloud);
  assert.equal(m.settings.displayCurrency, 'VND');
  assert.equal(m.cash.length, 1);
  assert.equal(m.updatedAt, 999);
});

test('dữ liệu nhập tay: bên sửa sau cùng thắng', () => {
  const a = base({ editedAt: 300, cash: [{ id: 'x', name: 'mới' }] });
  const b = base({ editedAt: 200, cash: [{ id: 'y', name: 'cũ' }] });
  assert.equal(mergeStates(a, b).cash[0].name, 'mới');
  assert.equal(mergeStates(b, a).cash[0].name, 'mới');
});

test('đổi cài đặt ở máy tính không bị lần sửa tiền mặt trên điện thoại đè mất', () => {
  const desktop = base({ editedAt: 200, edits: { settings: 200, cash: 10 }, settings: { displayCurrency: 'VND' } });
  const phone = base({ editedAt: 300, edits: { settings: 10, cash: 300 }, cash: [{ id: 'c', name: 'VCB mới' }] });
  for (const m of [mergeStates(desktop, phone), mergeStates(phone, desktop)]) {
    assert.equal(m.settings.displayCurrency, 'VND');
    assert.equal(m.cash[0].name, 'VCB mới');
    assert.deepEqual(m.edits, { settings: 200, cash: 300 });
  }
  // file cũ trên cloud chưa có `edits` → dùng `editedAt` chung
  assert.equal(mergeStates(desktop, base({ editedAt: 250 })).settings.displayCurrency, 'USD');
});

test('thu chi của 2 máy được gộp; ảnh chụp tài sản gộp theo ngày', () => {
  const a = base({ budget: { ...defaultBudget(), txs: [{ id: 't1', date: '2026-09-01', amount: 1 }] }, snapshots: [{ date: '2026-09-01', total: 10 }] });
  const b = base({ budget: { ...defaultBudget(), txs: [{ id: 't2', date: '2026-09-02', amount: 2 }] }, snapshots: [{ date: '2026-09-02', total: 20 }] });
  const m = mergeStates(a, b);
  assert.deepEqual(m.budget.txs.map((t) => t.id), ['t1', 't2']);
  assert.deepEqual(m.snapshots.map((s) => s.date), ['2026-09-01', '2026-09-02']);
});
