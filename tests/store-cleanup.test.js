import { test } from 'node:test';
import assert from 'node:assert/strict';

// store.js dùng IndexedDB/localStorage; chỉ cần stub tối thiểu để import được.
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { state, replaceState, commit } = await import('../js/store.js');

test('ghi thu chi không đánh dấu tiền mặt là vừa sửa', () => {
  replaceState({ editedAt: 50, cash: [{ id: 'c1' }], settings: { displayCurrency: 'USD' } });
  state.budget.txs.push({ id: 'b1', amount: 30000 });
  commit({ edit: true });
  assert.deepEqual([state.edits.settings, state.edits.cash], [50, 50]);
  state.cash.push({ id: 'c2' });
  commit({ edit: true });
  assert.ok(state.edits.cash > 50);
  assert.equal(state.edits.settings, 50);
});

test('dữ liệu cũ (crypto, chứng khoán, tỷ giá tự động) được bỏ khi nạp', () => {
  replaceState({
    crypto: { holdings: [{ asset: 'BTC' }] },
    history: { trades: { BTCUSDT: {} } },
    futures: { income: [] },
    stocks: { funds: [{ ticker: 'VOO' }], txs: [] },
    fx: { USDVND: 26000 },
    settings: { displayCurrency: 'VND', dustUsd: 1, hideFutures: true, scanQuotes: ['USDT'] },
    edits: { settings: 1, stocks: 2, cash: 3 },
    cash: [{ id: 'c1', name: 'VCB' }],
  });
  for (const k of ['crypto', 'history', 'futures', 'stocks', 'fx']) assert.equal(state[k], undefined, k);
  for (const k of ['dustUsd', 'hideFutures', 'scanQuotes']) assert.equal(state.settings[k], undefined, k);
  assert.equal(state.edits.stocks, undefined);
  // dữ liệu còn dùng vẫn nguyên
  assert.equal(state.settings.displayCurrency, 'VND');
  assert.equal(state.cash[0].name, 'VCB');
});
