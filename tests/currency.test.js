import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const { CURRENCIES, defaultCurrency, currencyOptions } = await import('../js/currency.js');
const { setCurrencies, fmtHome, fmtMoney } = await import('../js/util.js');
const { parseAmount, unusualAmount, defaultBudget, debtTotal } = await import('../js/budget.js');
const { state, replaceState } = await import('../js/store.js');
const { toUSD } = await import('../js/calc.js');

test('home currency defaults to VND for Vietnamese browsers and USD otherwise', () => {
  assert.equal(defaultCurrency('vi-VN'), 'VND');
  assert.equal(defaultCurrency('en-GB'), 'USD');
  assert.equal(defaultCurrency(undefined), 'USD');
});

test('every currency has a default rate per USD; only USD home offers a single option', () => {
  for (const [code, c] of Object.entries(CURRENCIES)) assert.ok(c.rate > 0, code);
  assert.equal(CURRENCIES.USD.rate, 1);
  assert.deepEqual(currencyOptions('USD'), ['USD']);
  assert.deepEqual(currencyOptions('EUR'), ['EUR', 'USD']);
});

test('budget amounts format in the home currency', () => {
  setCurrencies({ home: 'EUR', display: 'EUR', rate: 0.9 });
  assert.equal(fmtHome(12.5), '€12.50');
  assert.equal(fmtHome(-1200), '−€1,200.00');
  setCurrencies({ home: 'USD', display: 'USD', rate: 1 });
  assert.equal(fmtHome(45), '$45.00');
  setCurrencies({ home: 'VND', display: 'VND', rate: 25500 });
  assert.equal(fmtHome(45000), '45,000 ₫');
});

test('display in the home currency converts from USD with the rate', () => {
  setCurrencies({ home: 'EUR', display: 'EUR', rate: 0.9 });
  assert.equal(fmtMoney(100), '€90.00');
  setCurrencies({ home: 'EUR', display: 'USD', rate: 0.9 });
  assert.equal(fmtMoney(100), '$100.00');
});

test('parseAmount reads numbers that have both a thousands and a decimal separator', () => {
  assert.equal(parseAmount('1,234.56'), 1234.56);
  assert.equal(parseAmount('1.234,56'), 1234.56);
  assert.equal(parseAmount('$12.50'), 12.5);
  assert.equal(parseAmount('€8'), 8);
});

test('unusual-amount check uses a floor in the home currency', () => {
  const b = defaultBudget();
  for (const [i, a] of [4, 4.5, 5, 4, 5].entries()) b.txs.push({ cat: 'cafe', type: 'expense', amount: a, date: `2026-11-0${i + 1}` });
  assert.ok(unusualAmount(b, 'cafe', 20, '2026-11-25', 4));
  assert.equal(unusualAmount(b, 'cafe', 20, '2026-11-25'), null); // default floor is 100,000 (VND)
});

test('debts in USD convert to the home currency; home amounts stay as they are', () => {
  const b = defaultBudget();
  b.debts = [{ balance: 100, currency: 'USD' }, { balance: 50, currency: 'EUR' }];
  assert.equal(debtTotal(b, 0.9), 140);
});

test('saved data without a currency was recorded in VND; fresh data uses the default', () => {
  replaceState({ settings: { displayCurrency: 'VND' }, budget: { txs: [{ id: 't1', amount: 50000 }] } });
  assert.equal(state.settings.currency, 'VND');
  replaceState({});
  assert.equal(state.settings.currency, defaultCurrency(globalThis.navigator?.language));
  replaceState({ settings: { currency: 'EUR' }, cash: [{ id: 'c1' }] });
  assert.equal(state.settings.currency, 'EUR');
});

test('toUSD converts the home currency and leaves USD as it is', () => {
  replaceState({ settings: { currency: 'EUR', fxManual: 0.8 } });
  assert.equal(toUSD(80, 'EUR'), 100);
  assert.equal(toUSD(80, 'USD'), 80);
});
