/*
 * Joint issues: commemorative coins issued together by all euro countries,
 * with the same design. A coin belongs to a joint issue when its year and
 * its (English, Numista) title match. The participants are the countries
 * that have a coin of the issue in the collection.
 */

import { countryName, tx } from './utils.js';

/** @typedef {import('./types').CoinRow} CoinRow */

/** @type {{ id: string, year: string, pattern: RegExp }[]} */
export const JOINT_ISSUES = [
  { id: 'rome', year: '2007', pattern: /treaty of rome/i },
  { id: 'emu', year: '2009', pattern: /economic and monetary union/i },
  { id: 'cash', year: '2012', pattern: /euro cash/i },
  { id: 'flag', year: '2015', pattern: /european union flag/i },
  { id: 'erasmus', year: '2022', pattern: /erasmus/i },
];

/**
 * @typedef {object} JointCountry
 * @property {string} country
 * @property {number} owned coins of the issue owned in this country (mints, variants)
 * @property {number} total coins of the issue in this country
 * @property {CoinRow[]} rows
 */

/**
 * @typedef {object} JointIssue
 * @property {string} id
 * @property {string} year
 * @property {JointCountry[]} countries participants, alphabetically
 * @property {number} ownedCountries countries with at least one owned coin
 */

/**
 * The joint issues found in the collection with each country's progress.
 * Issues without any coin in the collection are left out.
 * @param {CoinRow[]} rows
 * @returns {JointIssue[]}
 */
export function jointIssues(rows) {
  /** @type {JointIssue[]} */
  const result = [];
  for (const issue of JOINT_ISSUES) {
    /** @type {Map<string, JointCountry>} */
    const byCountry = new Map();
    for (const row of rows) {
      if (tx(row.year) !== issue.year || !issue.pattern.test(tx(row.title))) continue;
      const country = countryName(row.country);
      const entry = byCountry.get(country) || { country, owned: 0, total: 0, rows: [] };
      entry.total++;
      if (row.owned) entry.owned++;
      entry.rows.push(row);
      byCountry.set(country, entry);
    }
    if (!byCountry.size) continue;
    const countries = [...byCountry.values()].sort((a, b) => a.country.localeCompare(b.country));
    result.push({
      id: issue.id,
      year: issue.year,
      countries,
      ownedCountries: countries.filter((entry) => entry.owned > 0).length,
    });
  }
  return result;
}
