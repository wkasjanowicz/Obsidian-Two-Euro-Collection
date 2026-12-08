import { Notice, TFile } from 'obsidian';
import { addChangeLog, diffCoinFields } from '../changelog.js';
import { NO_SET, collectSets, readSets } from '../sets.js';

/** @typedef {import('../types').CoinRow} CoinRow */
/** @typedef {import('../types').DashboardState} DashboardState */

/*
 * Sets: the user's own groups of coins (sets property). Selected coins are
 * added to or removed from a set in the side panel; the dashboard can be
 * filtered by a set and shows the progress of every set.
 */
/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const setMethods = {
  /** Every set used in the collection with its progress. */
  getSets() {
    return collectSets(this.getRows(), this.getLanguage());
  },

  /** @param {string} set */
  setLabel(set) {
    return set === NO_SET ? this.t('filter.noSet') : set;
  },

  /**
   * Adds the selected coins to a set, or removes them from it.
   * @param {string} name
   * @param {boolean} add
   * @returns {Promise<number>} coins changed
   */
  async changeSelectedSets(name, add) {
    const [setName] = readSets(name);
    const rows = this.getSelectedCoinFiles();
    if (!setName || !rows.length) {
      new Notice(this.t(rows.length ? 'notice.setNameMissing' : 'notice.noSelection'));
      return 0;
    }
    let changed = 0;
    for (const row of rows) {
      if (!(row.file instanceof TFile)) continue;
      await this.app.fileManager.processFrontMatter(
        row.file,
        (/** @type {Record<string, unknown>} */ fm) => {
          const before = { ...fm };
          const sets = readSets(fm.sets);
          const has = sets.some((s) => s.toLowerCase() === setName.toLowerCase());
          if (add === has) return;
          const next = add
            ? [...sets, setName]
            : sets.filter((s) => s.toLowerCase() !== setName.toLowerCase());
          if (next.length) fm.sets = next;
          else delete fm.sets;
          addChangeLog(fm, diffCoinFields(before, fm));
          changed++;
        }
      );
    }
    this.invalidateRows();
    new Notice(
      this.t(add ? 'notice.setAdded' : 'notice.setRemoved', { count: changed, set: setName })
    );
    await this.refreshDashboards();
    this.refreshFilterViews();
    return changed;
  },

  /**
   * Folded "Sets" section of the dashboard: the progress of every set; a click
   * filters the dashboard by the set. It covers the whole collection.
   * @param {HTMLElement} container
   * @param {CoinRow[]} rows all coins
   * @param {DashboardState} state
   */
  renderSetsProgress(container, rows, state) {
    const sets = collectSets(rows, this.getLanguage());
    if (!sets.length) return null;
    const details = container.createEl('details', { cls: 'twoeuro-stats twoeuro-sets' });
    details.open = Boolean(state.setsOpen);
    details.addEventListener('toggle', () => this.setDashboardState({ setsOpen: details.open }));
    details.createEl('summary', { text: this.t('sets.title', { count: sets.length }) });
    details.createDiv({ cls: 'twoeuro-stats-scope', text: this.t('sets.scope') });
    for (const set of sets) {
      const active = (state.set || '').toLowerCase() === set.name.toLowerCase();
      const item = details.createEl('button', {
        cls: `twoeuro-set-row${active ? ' is-active' : ''}`,
        attr: { type: 'button', 'aria-pressed': String(active) },
      });
      const head = item.createDiv({ cls: 'twoeuro-joint-head' });
      head.createSpan({ cls: 'twoeuro-joint-name', text: set.name });
      head.createSpan({
        cls: 'twoeuro-joint-count',
        text: `${set.owned} / ${set.total} (${Math.round((set.owned / set.total) * 100)}%)`,
      });
      const bar = item.createDiv({ cls: 'twoeuro-joint-bar' });
      bar.style.setProperty(
        '--twoeuro-joint-share',
        `${Math.round((set.owned / set.total) * 100)}%`
      );
      bar.createDiv({ cls: 'twoeuro-joint-bar-fill' });
      item.onclick = async () => {
        this.setDashboardState({ set: active ? '' : set.name });
        await this.refreshDashboards();
        this.refreshFilterViews();
      };
    }
    return details;
  },
};
