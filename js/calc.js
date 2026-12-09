import { state } from './store.js';
import { debtTotalVnd, accountBalance } from './budget.js';

export const fxRate = () => Number(state.settings.fxManual) || 25500;

export function toUSD(amount, cur, fx = fxRate()) {
  if (!amount) return 0;
  return cur === 'VND' ? amount / fx : amount;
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
  const debt = state.budget ? debtTotalVnd(state.budget, fxRate()) / fxRate() : 0;
  return { cash, debt, assets: cash, total: cash - debt };
}
