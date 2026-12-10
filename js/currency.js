// Home currency: budget entries, recurring entries, debts and goals are stored in it.
// USD is the one other currency, for accounts held in dollars and for display.
// rate = default units of the home currency per 1 USD (the user can set their own in Settings).
// shortcuts = VND entry helpers (000 / thousand / million buttons); step = rounding for "per day" hints.
export const CURRENCIES = {
  USD: { rate: 1, step: 1 },
  EUR: { rate: 0.92, step: 1 },
  GBP: { rate: 0.79, step: 1 },
  CAD: { rate: 1.37, step: 1 },
  AUD: { rate: 1.5, step: 1 },
  SGD: { rate: 1.34, step: 1 },
  JPY: { rate: 150, step: 100 },
  INR: { rate: 84, step: 10 },
  VND: { rate: 25500, step: 1000, shortcuts: true },
};

export const defaultCurrency = (lang) => (/^vi\b/i.test(lang || '') ? 'VND' : 'USD');

/** Currencies an account, debt or goal can be in. */
export const currencyOptions = (home) => (home === 'USD' ? ['USD'] : [home, 'USD']);

export const currencyInfo = (code) => CURRENCIES[code] || CURRENCIES.USD;

export const currencySymbol = (code) =>
  new Intl.NumberFormat('en', { style: 'currency', currency: code, currencyDisplay: 'narrowSymbol' })
    .formatToParts(0).find((p) => p.type === 'currency')?.value || code;
