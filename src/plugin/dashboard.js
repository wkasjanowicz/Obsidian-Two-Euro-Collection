import { MarkdownRenderChild } from 'obsidian';
import { VIEW_TYPE_FILTERS } from '../constants.js';
import { tx, countryName } from '../utils.js';
import { CoinModal } from '../ui/CoinModal.js';
import { CoinCoverManagerModal } from '../ui/CoinCoverManagerModal.js';
import { EuroFiltersView } from '../ui/EuroFiltersView.js';
import { sortRows, groupRows, computeStats, formatMoney, addValueSnapshot } from '../collection.js';

/** @typedef {import('../types').CoinRow} CoinRow */
/** @typedef {import('../types').DashboardState} DashboardState */

/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const dashboardMethods = {
  getDashboardState() {
    return {
      ...(this.dashboardState || {
        mode: 'all',
        country: '',
        year: '',
        searchText: '',
        sortMode: 'yearAsc',
        groupBy: 'none',
        statsOpen: false,
        jointOpen: false,
        set: '',
        cover: '',
      }),
    };
  },

  /*
   * The cover dot in the top right corner of a card:
   * - own: the user's protected cover (blue),
   * - exact: the image is of the coin's own year (green),
   * - reference: the image is borrowed from a coin of another year (orange),
   * - missing: no reference year, or no cover found for it (red).
   */
  /**
   * @param {CoinRow} row
   * @param {{ resolved?: boolean, source?: unknown }} resolution resolveDisplayCover(row, …)
   * @returns {'own' | 'exact' | 'reference' | 'missing'}
   */
  coverStatus(row, resolution) {
    if (row.own_cover) return 'own';
    if (!row.reference_year) return 'missing';
    if (String(row.reference_year) === String(row.year)) return 'exact';
    return resolution.resolved && resolution.source ? 'reference' : 'missing';
  },

  /**
   * @param {Partial<DashboardState>} next
   */
  setDashboardState(next) {
    this.dashboardState = { ...this.getDashboardState(), ...next };
    // Remember filters, sorting, grouping and the statistics panel between sessions.
    this.settings.dashboardState = this.dashboardState;
    this.scheduleSettingsSave();
  },

  /*
   * Dashboards currently rendered (one per open note with the code block,
   * in any window). Filled by registerDashboard, emptied when the note
   * is closed or re-rendered by Obsidian.
   */
  openDashboards() {
    if (!this._dashboards) this._dashboards = new Set();
    for (const el of [...this._dashboards]) if (!el.isConnected) this._dashboards.delete(el);
    return [...this._dashboards];
  },

  /**
   * @param {HTMLElement} el
   * @param {import('obsidian').MarkdownPostProcessorContext} ctx
   */
  registerDashboard(el, ctx) {
    if (!this._dashboards) this._dashboards = new Set();
    this._dashboards.add(el);
    const child = new MarkdownRenderChild(el);
    child.onunload = () => {
      this._dashboards.delete(el);
      this.closeFiltersViewIfDashboardClosed();
    };
    ctx?.addChild?.(child);
  },

  closeFiltersViewIfDashboardClosed() {
    window.setTimeout(() => {
      const hasDashboard = this.openDashboards().length > 0;

      if (hasDashboard) {
        this._dashboardWasOpen = true;
        return;
      }

      /*
       * Close the panel only when the dashboard has just been closed. A panel
       * opened explicitly with the command stays open.
       */
      if (!this._dashboardWasOpen) {
        return;
      }

      this._dashboardWasOpen = false;

      const leaves = this.app.workspace.getLeavesOfType(VIEW_TYPE_FILTERS);

      for (const leaf of leaves) {
        leaf.detach();
      }
    }, 100);
  },

  async activateFiltersView() {
    let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE_FILTERS)[0];
    if (!leaf) {
      leaf = this.app.workspace.getRightLeaf(false);
      await leaf.setViewState({ type: VIEW_TYPE_FILTERS, active: true });
    }
    void this.app.workspace.revealLeaf(leaf);
    if (leaf.view instanceof EuroFiltersView) leaf.view.render();
  },

  refreshFilterViews() {
    for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE_FILTERS)) {
      if (leaf.view instanceof EuroFiltersView) leaf.view.render();
    }
  },

  /**
   * @param {number} [delayMs]
   */
  scheduleDashboardRefresh(delayMs = 300) {
    if (this._refreshTimer) window.clearTimeout(this._refreshTimer);
    this._refreshTimer = window.setTimeout(async () => {
      this._refreshTimer = null;
      if (!this.openDashboards().length) return;
      await this.refreshDashboards();
    }, delayMs);
  },

  refreshDashboards() {
    this.invalidateRows();
    for (const dashboard of this.openDashboards()) {
      try {
        this.renderDashboard(dashboard);
      } catch (error) {
        console.error('2 Euro dashboard refresh', error);
      }
    }
    this.refreshFilterViews();
    return Promise.resolve();
  },

  /**
   * @param {CoinRow[]} rows
   */
  buildReferenceCoverIndex(rows) {
    /** @type {Map<string, CoinRow[]>} */
    const index = new Map();
    for (const row of rows) {
      const key = [
        countryName(row.country).toLowerCase(),
        tx(row.coin_type).toLowerCase(),
        String(row.year),
      ].join('|');
      if (!index.has(key)) index.set(key, []);
      index.get(key)?.push(row);
    }
    return index;
  },

  /**
   * @param {CoinRow} row
   * @param {Map<string, CoinRow[]>} index
   */
  resolveDisplayCover(row, index) {
    const ownSrc = this.coverSrc(row);
    const referenceYear = tx(row.reference_year);
    if (!referenceYear || String(referenceYear) === String(row.year)) {
      return { src: ownSrc, source: row, resolved: Boolean(ownSrc), usesReference: false };
    }
    const key = [
      countryName(row.country).toLowerCase(),
      tx(row.coin_type).toLowerCase(),
      String(referenceYear),
    ].join('|');
    const candidates = index.get(key) || [];
    const sameMint = candidates.find(
      (candidate) =>
        tx(candidate.mint_mark) &&
        tx(candidate.mint_mark) === tx(row.mint_mark) &&
        this.coverSrc(candidate)
    );
    const noMint = candidates.find(
      (candidate) => !tx(candidate.mint_mark) && this.coverSrc(candidate)
    );
    const anyCover = candidates.find((candidate) => this.coverSrc(candidate));
    const source = sameMint || noMint || anyCover || null;
    if (source) {
      return { src: this.coverSrc(source), source, resolved: true, usesReference: true };
    }
    return { src: ownSrc, source: null, resolved: false, usesReference: true };
  },

  /**
   * @param {HTMLElement} el
   * @param {Partial<DashboardState> | null} [initialState]
   */
  renderDashboard(el, initialState = null) {
    const rows = this.getRows();
    const referenceCoverIndex = this.buildReferenceCoverIndex(rows);
    if (initialState) this.setDashboardState(initialState);
    const state = this.getDashboardState();
    el.empty();
    el.addClass('twoeuro-view');
    el.style.setProperty(
      '--twoeuro-columns',
      String(Math.min(10, Math.max(4, Number(this.settings.columns) || 6)))
    );
    const locale = this.getLanguage() === 'pl' ? 'pl' : 'en';
    const list = sortRows(this.filterRowsByState(rows, state), state.sortMode, locale);
    const header = el.createDiv({ cls: 'twoeuro-header' });
    header.createEl('h2', { text: this.t('collection.title') });
    header.createDiv({
      cls: 'twoeuro-summary',
      text: this.t('summary.owned', {
        owned: list.filter((r) => r.owned).length,
        total: list.length,
      }),
    });
    this.renderPriceReminder(el, rows);
    // The map shows every country of the filtered range, so the country filter is left out.
    const mapRows = state.country ? this.filterRowsByState(rows, { ...state, country: '' }) : list;
    this.renderStats(el, list, state, locale, mapRows);
    this.renderJointIssues(el, rows, state);
    this.renderSetsProgress(el, rows, state);
    const groups = groupRows(list, state.groupBy, state.sortMode, locale);
    const grid = el.createDiv({ cls: 'twoeuro-grid' });
    grid.addEventListener('keydown', (event) => this.handleGridKeydown(grid, event));
    for (const group of groups) {
      if (group.label) {
        const heading = grid.createDiv({ cls: 'twoeuro-group-header' });
        heading.createSpan({ cls: 'twoeuro-group-title', text: group.label });
        heading.createSpan({
          cls: 'twoeuro-group-count',
          text: `${group.owned} / ${group.total}`,
        });
      }
      for (const r of group.rows) this.renderCoinCard(grid, r, referenceCoverIndex);
    }
  },

  /*
   * Collapsible statistics for the coins matching the current filters.
   */
  /**
   * @param {HTMLElement} el
   * @param {CoinRow[]} list
   * @param {DashboardState} state
   * @param {string} locale
   * @param {CoinRow[]} [mapRows] coins for the progress map (filters without the country)
   */
  renderStats(el, list, state, locale, mapRows = list) {
    const stats = computeStats(list, locale);
    const details = el.createEl('details', { cls: 'twoeuro-stats' });
    details.open = Boolean(state.statsOpen);
    details.addEventListener('toggle', () => this.setDashboardState({ statsOpen: details.open }));
    details.createEl('summary', { text: this.t('stats.title') });
    details.createDiv({ cls: 'twoeuro-stats-scope', text: this.t('stats.scope') });
    /** @param {import('../types').Amount[]} items */
    const money = (items) =>
      items.length
        ? items.map((item) => formatMoney(item.amount, item.currency, locale)).join(' + ')
        : '–';
    /**
     * @param {number} owned
     * @param {number} total
     */
    const percent = (owned, total) => (total ? Math.round((owned / total) * 100) : 0);
    const tiles = details.createDiv({ cls: 'twoeuro-stats-tiles' });
    /**
     * @param {string} label
     * @param {string} value
     * @param {string} [note]
     */
    const tile = (label, value, note = '') => {
      const box = tiles.createDiv({ cls: 'twoeuro-stats-tile' });
      box.createDiv({ cls: 'twoeuro-stats-label', text: label });
      box.createDiv({ cls: 'twoeuro-stats-value', text: value });
      if (note) box.createDiv({ cls: 'twoeuro-stats-note', text: note });
    };
    tile(
      this.t('stats.owned'),
      `${stats.owned} / ${stats.total} (${percent(stats.owned, stats.total)}%)`
    );
    tile(
      this.t('stats.value'),
      money(stats.value),
      stats.valueMissing ? this.t('stats.valueMissing', { count: stats.valueMissing }) : ''
    );
    tile(
      this.t('stats.spent'),
      money(stats.spent),
      stats.spentMissing ? this.t('stats.spentMissing', { count: stats.spentMissing }) : ''
    );
    tile(
      this.t('stats.toComplete'),
      stats.total === stats.owned ? '✓' : money(stats.toComplete),
      stats.toCompleteMissing
        ? this.t('stats.toCompleteMissing', { count: stats.toCompleteMissing })
        : ''
    );
    tile(
      this.t('stats.swap'),
      String(stats.swapCoins),
      stats.swapCoins ? this.t('stats.swapPieces', { count: stats.swapPieces }) : ''
    );
    this.renderProgressMap(details, mapRows, state);
    const tables = details.createDiv({ cls: 'twoeuro-stats-tables' });
    /**
     * @param {string} title
     * @param {{ key: string, owned: number, total: number }[]} items
     */
    const table = (title, items) => {
      const section = tables.createDiv({ cls: 'twoeuro-stats-table' });
      section.createDiv({ cls: 'twoeuro-stats-label', text: title });
      for (const item of items) {
        const line = section.createDiv({ cls: 'twoeuro-stats-row' });
        line.createSpan({ cls: 'twoeuro-stats-name', text: item.key || '–' });
        const bar = line.createDiv({ cls: 'twoeuro-stats-bar' });
        bar.createDiv({ cls: 'twoeuro-stats-fill' }).style.width =
          `${percent(item.owned, item.total)}%`;
        line.createSpan({ cls: 'twoeuro-stats-count', text: `${item.owned} / ${item.total}` });
      }
    };
    table(this.t('stats.byCountry'), stats.byCountry);
    table(this.t('stats.byYear'), stats.byYear);
    this.renderValueHistory(details, money);
  },

  /* Snapshot of the whole collection, saved after price updates or on demand. */
  async recordValueSnapshot() {
    const stats = computeStats(this.getRows(), this.getLanguage());
    const date = new Date().toISOString().slice(0, 10);
    this.settings.valueHistory = addValueSnapshot(this.settings.valueHistory, stats, date);
    await this.saveSettings();
    return this.settings.valueHistory.at(-1);
  },

  /**
   * @param {HTMLElement} container
   * @param {(items: import('../types').Amount[]) => string} money
   */
  renderValueHistory(container, money) {
    const history = Array.isArray(this.settings.valueHistory) ? this.settings.valueHistory : [];
    const section = container.createDiv({ cls: 'twoeuro-stats-history' });
    section.createDiv({ cls: 'twoeuro-stats-label', text: this.t('stats.history') });
    if (!history.length) {
      section.createDiv({ cls: 'twoeuro-stats-note', text: this.t('stats.historyEmpty') });
      return;
    }
    /** @param {import('../types').ValueSnapshot} entry */
    const mainAmount = (entry) => entry.value?.[0]?.amount ?? null;
    const recent = history.slice(-8).reverse();
    recent.forEach((entry, index) => {
      const previous = recent[index + 1];
      const line = section.createDiv({ cls: 'twoeuro-stats-history-row' });
      line.createSpan({ text: entry.date });
      line.createSpan({ text: money(entry.value || []) });
      line.createSpan({ text: `${entry.owned} / ${entry.total}` });
      const delta =
        previous && mainAmount(entry) !== null && mainAmount(previous) !== null
          ? mainAmount(entry) - mainAmount(previous)
          : null;
      line.createSpan({
        cls: delta > 0 ? 'is-up' : delta < 0 ? 'is-down' : '',
        text: delta ? `${delta > 0 ? '+' : ''}${delta.toFixed(2)}` : '',
      });
    });
  },

  /*
   * Keyboard: arrows move between cards, Enter opens the coin, Space toggles
   * its selection.
   */
  /**
   * @param {HTMLElement} grid
   * @param {KeyboardEvent} event
   */
  handleGridKeydown(grid, event) {
    // instanceOf (not instanceof) also works in pop-out windows.
    const target = /** @type {Node | null} */ (event.target);
    const card = target?.instanceOf(HTMLElement) ? target.closest('.twoeuro-card') : null;
    if (!card?.instanceOf(HTMLElement)) return;
    const cards = Array.from(grid.querySelectorAll('.twoeuro-card')).filter((item) =>
      item.instanceOf(HTMLElement)
    );
    const index = cards.indexOf(card);
    const columns = Math.max(
      1,
      window.getComputedStyle?.(grid)?.gridTemplateColumns?.split(' ').filter(Boolean).length || 1
    );
    /** @param {string} selector */
    const clickIn = (selector) => {
      const element = card.querySelector(selector);
      if (element?.instanceOf(HTMLElement)) element.click();
    };
    /** @type {Record<string, number>} */
    const moves = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns };
    const move = moves[event.key];
    if (move) {
      const next = cards[Math.min(cards.length - 1, Math.max(0, index + move))];
      if (next?.instanceOf(HTMLElement)) next.focus();
      event.preventDefault();
    } else if (event.key === 'Enter') {
      clickIn('.twoeuro-info');
      event.preventDefault();
    } else if (event.key === ' ') {
      clickIn('.twoeuro-card-select input');
      event.preventDefault();
    }
  },

  /**
   * @param {HTMLElement} grid
   * @param {CoinRow} r
   * @param {Map<string, CoinRow[]>} referenceCoverIndex
   */
  renderCoinCard(grid, r, referenceCoverIndex) {
    const card = grid.createDiv({
      cls: `twoeuro-card ${r.owned ? 'is-owned' : 'is-missing'} ${(this.selectedCoinPaths || new Set()).has(r.file.path) ? 'is-selected' : ''}`,
      attr: { tabindex: '0', 'aria-label': `${r.country} ${r.year} ${this.coinTitle(r)}` },
    });
    const selectWrap = card.createDiv({ cls: 'twoeuro-card-select' }),
      selectBox = selectWrap.createEl('input', {
        attr: { type: 'checkbox', 'aria-label': this.t('sidebar.selected', { count: 1 }) },
      });
    selectBox.checked = (this.selectedCoinPaths || new Set()).has(r.file.path);
    selectWrap.onclick = (e) => e.stopPropagation();
    selectBox.onclick = (e) => e.stopPropagation();
    selectBox.onchange = () => {
      this.toggleCoinSelection(r.file.path, selectBox.checked);
      card.toggleClass('is-selected', selectBox.checked);
    };
    const cover = card.createDiv({ cls: 'twoeuro-cover' }),
      coverResolution = this.resolveDisplayCover(r, referenceCoverIndex),
      src = coverResolution.src;
    const status = this.coverStatus(r, coverResolution);
    let indicatorTitle = this.t(`indicator.${status === 'own' ? 'ownCover' : status}`);
    if (status === 'reference' && coverResolution.source)
      indicatorTitle = this.t('indicator.reference', {
        country: coverResolution.source.country,
        type: coverResolution.source.coin_type,
        year: coverResolution.source.year,
      });
    else if (status === 'missing' && r.reference_year)
      indicatorTitle = this.t('indicator.notFound', { year: r.reference_year });
    const indicator = cover.createDiv({ cls: `twoeuro-image-indicator is-cover-${status}` });
    indicator.setAttribute('title', indicatorTitle);
    if (src)
      cover.createEl('img', {
        attr: {
          src,
          alt: this.coinTitle(r),
          // Load covers only when the card scrolls into view (faster on large collections).
          loading: 'lazy',
          decoding: 'async',
          title:
            coverResolution.usesReference && coverResolution.source
              ? this.t('image.reference', { year: coverResolution.source.year })
              : this.coinTitle(r),
        },
      });
    else cover.createDiv({ cls: 'twoeuro-placeholder', text: '2 €' });
    const info = card.createDiv({ cls: 'twoeuro-info' });
    info.createDiv({ cls: 'twoeuro-country', text: r.country });
    info.createDiv({ cls: 'twoeuro-title', text: this.coinTitle(r) });
    info.createDiv({
      cls: 'twoeuro-meta',
      text: `${r.year} · ${r.coin_type === 'national' ? this.t('coin.national') : this.t('coin.commemorative')}${r.mint_mark ? ` · ${r.mint_mark}` : ''}`,
    });
    const quantity = Number(r.quantity) || 1;
    info.createDiv({
      cls: 'twoeuro-status',
      text: r.owned
        ? `✓ ${this.t('status.owned')}${quantity > 1 ? ` ×${quantity}` : ''}`
        : `○ ${this.t('status.missing')}`,
    });
    cover.onclick = (event) => {
      event.stopPropagation();
      this.currentCoinFile = r.file;
      new CoinCoverManagerModal(this.app, this, r, src).open();
    };
    info.onclick = (event) => {
      event.stopPropagation();
      this.currentCoinFile = r.file;
      new CoinModal(this.app, this, r).open();
    };
  },
};
