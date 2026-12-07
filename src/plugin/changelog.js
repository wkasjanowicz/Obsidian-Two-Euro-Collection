import { describeChange, formatChangeDate } from '../ui/changeLogView.js';

/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const changeLogMethods = {
  /**
   * The folded "Change history" section of the coin editors.
   * @param {HTMLElement} container
   * @param {import('../types').CoinRow | null | undefined} row
   */
  renderChangeLog(container, row) {
    const entries = row?.change_log || [];
    if (!entries.length) return null;
    const t = (/** @type {string} */ key) => this.t(key),
      locale = this.getLanguage(),
      details = container.createEl('details', { cls: 'twoeuro-change-log' });
    details.createEl('summary', { text: this.t('changeLog.title', { count: entries.length }) });
    const list = details.createEl('ul');
    for (const entry of entries) {
      const item = list.createEl('li');
      item.createSpan({
        cls: 'twoeuro-change-log-date',
        text: formatChangeDate(entry.date, locale),
      });
      item.createSpan({ cls: 'twoeuro-change-log-text', text: describeChange(entry, t) });
    }
    return details;
  },
};
