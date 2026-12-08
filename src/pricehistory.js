/*
 * Price history of a coin, kept in its note as the price_history property:
 * a list of { date, currency, prices: { grade: price } }, oldest first and
 * without a limit. A new entry is added when Numista prices are downloaded
 * and differ from the last entry; on the same day the last entry is replaced.
 */

import { tx, localDateTime } from './utils.js';

/** @typedef {import('./types').PriceHistoryEntry} PriceHistoryEntry */
/** @typedef {import('./types').NumistaValue} NumistaValue */

/**
 * Prices by grade, e.g. { vf: 2.5, unc: 3.2 }.
 * @param {NumistaValue[]} values
 * @returns {Record<string, number>}
 */
const pricesByGrade = (values) => {
  /** @type {Record<string, number>} */
  const prices = {};
  for (const item of values) {
    const grade = tx(item?.grade).toLowerCase(),
      price = Number(item?.price);
    if (grade && Number.isFinite(price)) prices[grade] = price;
  }
  return prices;
};

/** @param {Record<string, number>} prices */
const pricesKey = (prices) =>
  JSON.stringify(
    Object.keys(prices)
      .sort()
      .map((grade) => [grade, prices[grade]])
  );

/**
 * Valid entries of a note's price_history, oldest first.
 * @param {unknown} value
 * @returns {PriceHistoryEntry[]}
 */
export function readPriceHistory(value) {
  if (!Array.isArray(value)) return [];
  /** @type {PriceHistoryEntry[]} */
  const entries = [];
  for (const item of /** @type {unknown[]} */ (value)) {
    if (!item || typeof item !== 'object') continue;
    const entry = /** @type {Record<string, unknown>} */ (item),
      date = tx(entry.date).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
    /** @type {Record<string, number>} */
    const prices = {};
    if (entry.prices && typeof entry.prices === 'object') {
      for (const [grade, price] of Object.entries(entry.prices)) {
        const n = Number(price);
        if (grade && price !== null && price !== '' && Number.isFinite(n))
          prices[grade.toLowerCase()] = n;
      }
    }
    if (!Object.keys(prices).length) continue;
    entries.push({ date, currency: tx(entry.currency) || 'EUR', prices });
  }
  return entries.sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * Adds the downloaded prices to frontmatter.price_history when they differ
 * from the last entry. Returns true when the history changed.
 * @param {Record<string, unknown>} frontmatter
 * @param {{ currency: string, values: NumistaValue[] }} valuation
 * @param {Date} [now]
 */
export function addPriceHistory(frontmatter, valuation, now = new Date()) {
  const prices = pricesByGrade(valuation.values || []);
  if (!Object.keys(prices).length) return false;
  const history = readPriceHistory(frontmatter.price_history),
    date = localDateTime(now).slice(0, 10),
    currency = tx(valuation.currency) || 'EUR',
    last = history[history.length - 1];
  if (last && last.currency === currency && pricesKey(last.prices) === pricesKey(prices))
    return false;
  if (last && last.date === date) history.pop();
  history.push({ date, currency, prices });
  frontmatter.price_history = history;
  return true;
}
