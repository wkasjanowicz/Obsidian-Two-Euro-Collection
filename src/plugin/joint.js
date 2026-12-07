import { jointIssues } from '../joint.js';
import { CoinModal } from '../ui/CoinModal.js';

/** @typedef {import('../types').CoinRow} CoinRow */
/** @typedef {import('../types').DashboardState} DashboardState */

/*
 * Folded "Joint issues" section of the dashboard: for each joint issue,
 * how many participating countries you have and a chip per country.
 * It always covers the whole collection, whatever the filters.
 */
/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const jointMethods = {
  /**
   * @param {HTMLElement} container
   * @param {CoinRow[]} rows all coins
   * @param {DashboardState} state
   */
  renderJointIssues(container, rows, state) {
    const issues = jointIssues(rows);
    if (!issues.length) return null;
    const details = container.createEl('details', { cls: 'twoeuro-stats twoeuro-joint' });
    details.open = Boolean(state.jointOpen);
    details.addEventListener('toggle', () => this.setDashboardState({ jointOpen: details.open }));
    const complete = issues.filter((issue) => issue.ownedCountries === issue.countries.length);
    details.createEl('summary', {
      text: this.t('joint.title', { complete: complete.length, total: issues.length }),
    });
    details.createDiv({ cls: 'twoeuro-stats-scope', text: this.t('joint.scope') });
    for (const issue of issues) {
      const box = details.createDiv({ cls: 'twoeuro-joint-issue' });
      const head = box.createDiv({ cls: 'twoeuro-joint-head' });
      head.createSpan({
        cls: 'twoeuro-joint-name',
        text: `${issue.year} · ${this.t(`joint.issue.${issue.id}`)}`,
      });
      const share = issue.ownedCountries / issue.countries.length;
      head.createSpan({
        cls: 'twoeuro-joint-count',
        text: this.t('joint.countries', {
          owned: issue.ownedCountries,
          total: issue.countries.length,
        }),
      });
      const bar = box.createDiv({
        cls: 'twoeuro-joint-bar',
        attr: {
          role: 'progressbar',
          'aria-valuemin': '0',
          'aria-valuemax': String(issue.countries.length),
          'aria-valuenow': String(issue.ownedCountries),
        },
      });
      bar.style.setProperty('--twoeuro-joint-share', `${Math.round(share * 100)}%`);
      bar.createDiv({ cls: 'twoeuro-joint-bar-fill' });
      const chips = box.createDiv({ cls: 'twoeuro-joint-chips' });
      for (const entry of issue.countries) {
        const status =
          entry.owned === 0 ? 'missing' : entry.owned === entry.total ? 'owned' : 'partial';
        const chip = chips.createEl('button', {
          cls: `twoeuro-joint-chip is-${status}`,
          text: `${status === 'missing' ? '○' : '✓'} ${entry.country}${
            entry.total > 1 ? ` ${entry.owned}/${entry.total}` : ''
          }`,
          attr: {
            type: 'button',
            title: this.t(`joint.chip.${status}`, { country: entry.country }),
          },
        });
        // Opens the first coin still missing, so it can be marked as owned.
        const target = entry.rows.find((row) => !row.owned) || entry.rows[0];
        chip.onclick = (event) => {
          event.stopPropagation();
          this.currentCoinFile = target.file;
          new CoinModal(this.app, this, target).open();
        };
      }
    }
    return details;
  },
};
