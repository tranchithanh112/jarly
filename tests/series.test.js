import test from 'node:test';
import assert from 'node:assert/strict';
import { fillDaily, sliceRange, rangeChange } from '../js/series.js';

const DAY = 864e5;
const d0 = Date.UTC(2025, 0, 1);

test('fillDaily lấp ngày trống bằng giá trị trước đó', () => {
  const rows = fillDaily([{ date: '2025-01-01', v: 1 }, { date: '2025-01-04', v: 4 }], ['v']);
  assert.deepEqual(rows.map((r) => r.v), [1, 1, 1, 4]);
  assert.equal(rows[2].date, '2025-01-03');
});

test('fillDaily: ảnh chụp tài sản ròng không theo thứ tự vẫn ra chuỗi đúng', () => {
  const rows = fillDaily([{ date: '2026-09-29', total: 325 }, { date: '2026-09-27', total: 310 }], ['total']);
  assert.deepEqual(rows.map((r) => r.total), [310, 310, 325]);
  assert.deepEqual(fillDaily([], ['total']), []);
});

test('sliceRange / rangeChange', () => {
  const rows = Array.from({ length: 100 }, (_, i) => ({ date: new Date(d0 + i * DAY).toISOString().slice(0, 10), v: i + 1 }));
  assert.equal(sliceRange(rows, '1m').length, 31);
  assert.equal(sliceRange(rows, 'all').length, 100);
  const ch = rangeChange(sliceRange(rows, '1m'), 'v');
  assert.equal(ch.abs, 30);
  assert.equal(rangeChange([rows[0]], 'v'), null);
});
