import { state } from './store.js';
import { debtTotal, accountBalance } from './budget.js';
import { currencyInfo } from './currency.js';

export const homeCurrency = () => state.settings.currency;

/** Số tiền chính đổi được 1 USD (tự nhập, hoặc mặc định của tiền tệ chính). */
export const fxRate = () => (homeCurrency() === 'USD' ? 1 : Number(state.settings.fxManual) || currencyInfo(homeCurrency()).rate);

export function toUSD(amount, cur, fx = fxRate()) {
  if (!amount) return 0;
  return cur === 'USD' ? amount : amount / fx;
}

/** Số dư hiện tại của 1 tài khoản tiền mặt (đã tự cộng/trừ thu chi sau lần chốt). */
export function cashBalance(c) {
  return accountBalance(c, state.budget?.txs, fxRate());
}

export function cashTotal() {
  return state.cash.reduce((a, c) => a + toUSD(cashBalance(c).balance, c.currency), 0);
}

export function totals() {
  const cash = cashTotal();
  const debt = state.budget ? debtTotal(state.budget, fxRate()) / fxRate() : 0;
  return { cash, debt, assets: cash, total: cash - debt };
}
