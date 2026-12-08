import { ItemView } from 'obsidian';
import { VIEW_TYPE_FILTERS } from '../constants.js';
import { DataQualityModal } from './DataQualityModal.js';
import { NO_SET } from '../sets.js';
import { CoinModal } from './CoinModal.js';

export class EuroFiltersView extends ItemView {
  /**
   * @param {import('obsidian').WorkspaceLeaf} leaf
   * @param {import('../types').TwoEuroPlugin} plugin
   */
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
  }
  getViewType() {
    return VIEW_TYPE_FILTERS;
  }
  getDisplayText() {
    return this.plugin.t('sidebar.title');
  }
  getIcon() {
    return 'sliders-horizontal';
  }
  onOpen() {
    this.render();
    return Promise.resolve();
  }
  render() {
    const p = this.plugin,
      t = (/** @type {string} */ k, /** @type {Record<string, unknown>} */ v = {}) => p.t(k, v),
      c = this.contentEl;
    c.empty();
    c.addClass('twoeuro-sidebar');
    c.createEl('h3', { cls: 'twoeuro-sidebar-section-title', text: t('sidebar.actions') });
    const actions = c.createDiv({ cls: 'twoeuro-sidebar-actions' });
    if (p.isOperationRunning()) {
      actions.createEl('button', { text: t('action.abort'), cls: 'mod-warning' }).onclick = () =>
        p.abortOperation();
    }
    actions.createEl('button', { text: `+ ${t('action.add')}`, cls: 'mod-cta' }).onclick = () =>
      new CoinModal(this.app, p).open();
    actions.createEl('button', {
      text: t('action.sync'),
    }).onclick = () => p.syncNumista();
    actions.createEl('button', {
      text: t('action.syncFiltered'),
    }).onclick = () => p.syncNumista(p.getNumistaSyncScope());
    actions.createEl('button', { text: t('action.downloadCovers') }).onclick = () =>
      p.backfillCovers();
    actions.createEl('button', { text: t('action.updatePrices') }).onclick = () =>
      p.updateNumistaPrices();
    const exportRow = actions.createDiv({ cls: 'twoeuro-sidebar-export' });
    const exportKind = exportRow.createEl('select', { cls: 'twoeuro-sidebar-select' });
    [
      ['missing', 'export.kindMissing'],
      ['owned', 'export.kindOwned'],
      ['swap', 'export.kindSwap'],
      ['list', 'export.kindList'],
      ['shopping', 'export.kindShopping'],
      ['html', 'export.kindHtml'],
    ].forEach(([v, k]) => exportKind.createEl('option', { text: t(k), attr: { value: v } }));
    exportKind.value = p.exportKind || 'missing';
    exportKind.onchange = () => {
      p.exportKind = exportKind.value;
    };
    exportRow.createEl('button', { text: t('action.exportList') }).onclick = () =>
      p.exportCoinList(exportKind.value);
    const selectedCount = p.getSelectedCoinFiles().length;
    c.createDiv({
      cls: 'twoeuro-sidebar-selected',
      text: t('sidebar.selected', { count: selectedCount }),
    });
    const batch = c.createDiv({ cls: 'twoeuro-sidebar-batch-actions' });
    const imageAction = c.createDiv({ cls: 'twoeuro-sidebar-image-action' });
    imageAction.createDiv({ cls: 'twoeuro-sidebar-label', text: t('action.imagePreset') });
    const imagePreset = imageAction.createEl('select', { cls: 'twoeuro-sidebar-select' });
    imagePreset.createEl('option', {
      text: t('action.removeBackgroundSelected'),
      attr: { value: 'background' },
    });
    imagePreset.createEl('option', {
      text: t('action.catalogPresetSelected'),
      attr: { value: 'catalog' },
    });
    // Default: background removal; the choice is remembered until Obsidian restarts.
    imagePreset.value = p.imagePreset === 'catalog' ? 'catalog' : 'background';
    imagePreset.onchange = () => {
      p.imagePreset = imagePreset.value;
    };
    const processBtn = imageAction.createEl('button', {
      text: t('action.processImage'),
      cls: 'twoeuro-sidebar-process',
    });
    processBtn.disabled = selectedCount === 0;
    processBtn.onclick = () => p.processSelectedImages(imagePreset.value);
    const duplicateBtn = batch.createEl('button', { text: t('action.duplicateSelected') });
    duplicateBtn.disabled = selectedCount === 0;
    duplicateBtn.onclick = () => p.duplicateSelectedCoins();
    const deleteBtn = batch.createEl('button', { text: t('action.deleteSelected') });
    deleteBtn.disabled = selectedCount === 0;
    deleteBtn.onclick = () => p.deleteSelectedCoins();
    // Add the selected coins to a set or remove them from it.
    const setAction = c.createDiv({ cls: 'twoeuro-sidebar-set-action' });
    setAction.createDiv({ cls: 'twoeuro-sidebar-label', text: t('sets.selected') });
    const knownSets = p.getSets();
    const setName = setAction.createEl('input', {
      cls: 'twoeuro-sidebar-search',
      attr: { type: 'text', placeholder: t('sets.namePlaceholder'), list: 'twoeuro-set-names' },
    });
    const names = setAction.createEl('datalist', { attr: { id: 'twoeuro-set-names' } });
    for (const set of knownSets) names.createEl('option', { attr: { value: set.name } });
    const setButtons = setAction.createDiv({ cls: 'twoeuro-sidebar-batch-actions' });
    const addSet = setButtons.createEl('button', { text: t('sets.add') });
    const removeSet = setButtons.createEl('button', { text: t('sets.remove') });
    addSet.disabled = removeSet.disabled = selectedCount === 0;
    addSet.onclick = () => void p.changeSelectedSets(setName.value, true);
    removeSet.onclick = () => void p.changeSelectedSets(setName.value, false);
    const clearBtn = c.createEl('button', {
      text: t('sidebar.clearSelection'),
      cls: 'twoeuro-sidebar-clear',
    });
    clearBtn.disabled = selectedCount === 0;
    clearBtn.onclick = () => {
      p.clearCoinSelection();
      void p.refreshDashboards();
      p.refreshFilterViews();
    };
    c.createEl('hr');
    c.createEl('h3', { cls: 'twoeuro-sidebar-section-title', text: t('sidebar.filtersSorting') });
    const state = p.getDashboardState();
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('filter.search') });
    const search = c.createEl('input', {
      cls: 'twoeuro-sidebar-search',
      attr: { type: 'search', placeholder: t('filter.search') },
    });
    search.value = state.searchText || '';
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('coin.country') });
    const country = c.createEl('select', { cls: 'twoeuro-sidebar-select' });
    country.createEl('option', { text: t('filter.countries'), attr: { value: '' } });
    p.getReferenceIssuers().forEach((value) => {
      country.createEl('option', {
        text: value,
        attr: {
          value,
        },
      });
    });
    country.value = state.country || '';
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('coin.year') });
    const year = c.createEl('select', { cls: 'twoeuro-sidebar-select' });
    year.createEl('option', { text: t('filter.years'), attr: { value: '' } });
    p.getReferenceYears().forEach((value) => {
      year.createEl('option', {
        text: value,
        attr: {
          value,
        },
      });
    });
    year.value = state.year || '';
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('coin.type') });
    const mode = c.createEl('select', { cls: 'twoeuro-sidebar-select' });
    [
      ['all', 'filter.all'],
      ['owned', 'filter.owned'],
      ['missing', 'filter.missing'],
      ['commemorative', 'filter.commemorative'],
      ['national', 'filter.national'],
      ['swap', 'filter.swap'],
    ].forEach(([v, k]) => mode.createEl('option', { text: t(k), attr: { value: v } }));
    mode.value = state.mode || 'all';
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('filter.set') });
    const set = c.createEl('select', { cls: 'twoeuro-sidebar-select' });
    set.createEl('option', { text: t('filter.allSets'), attr: { value: '' } });
    for (const item of knownSets)
      set.createEl('option', {
        text: `${item.name} (${item.owned}/${item.total})`,
        attr: { value: item.name },
      });
    if (knownSets.length)
      set.createEl('option', { text: t('filter.noSet'), attr: { value: NO_SET } });
    // A set that no longer exists is still shown, so the filter can be cleared.
    if (state.set && !Array.from(set.options).some((o) => o.value === state.set))
      set.createEl('option', { text: p.setLabel(state.set), attr: { value: state.set } });
    set.value = state.set || '';
    // Filter by the cover dot in the top right corner of a card.
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('filter.cover') });
    const cover = c.createEl('select', { cls: 'twoeuro-sidebar-select' });
    [
      ['', 'filter.cover.all'],
      ['exact', 'filter.cover.exact'],
      ['reference', 'filter.cover.reference'],
      ['missing', 'filter.cover.missing'],
      ['own', 'filter.cover.own'],
    ].forEach(([v, k]) => cover.createEl('option', { text: t(k), attr: { value: v } }));
    cover.value = state.cover || '';
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('sort.label') });
    const sort = c.createEl('select', { cls: 'twoeuro-sidebar-select' });
    [
      ['yearAsc', 'sort.yearAsc'],
      ['yearDesc', 'sort.yearDesc'],
      ['countryAsc', 'sort.countryAsc'],
      ['countryDesc', 'sort.countryDesc'],
      ['addedDesc', 'sort.addedDesc'],
      ['acquiredDesc', 'sort.acquiredDesc'],
      ['changedDesc', 'sort.changedDesc'],
    ].forEach(([v, k]) => sort.createEl('option', { text: t(k), attr: { value: v } }));
    sort.value = state.sortMode || 'yearAsc';
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('group.label') });
    const groupBy = c.createEl('select', { cls: 'twoeuro-sidebar-select' });
    [
      ['none', 'group.none'],
      ['country', 'group.country'],
      ['year', 'group.year'],
    ].forEach(([v, k]) => groupBy.createEl('option', { text: t(k), attr: { value: v } }));
    groupBy.value = state.groupBy || 'none';
    c.createEl('hr');
    c.createEl('h3', { cls: 'twoeuro-sidebar-section-title', text: t('sidebar.configuration') });
    c.createEl('button', { cls: 'twoeuro-sidebar-clear', text: t('quality.button') }).onclick =
      () => new DataQualityModal(p.app, p).open();
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('settings.columns') });
    const columnsWrap = c.createDiv({ cls: 'twoeuro-sidebar-slider-row' });
    const columns = columnsWrap.createEl('input', {
      attr: {
        type: 'range',
        min: '4',
        max: '10',
        step: '1',
        value: String(Number(p.settings.columns) || 6),
      },
    });
    const columnsValue = columnsWrap.createSpan({
      cls: 'twoeuro-sidebar-slider-value',
      text: String(Number(p.settings.columns) || 6),
    });
    c.createDiv({ cls: 'twoeuro-sidebar-label', text: t('settings.language') });
    const language = c.createEl('select', { cls: 'twoeuro-sidebar-select' });
    language.createEl('option', { text: t('settings.auto'), attr: { value: 'auto' } });
    for (const lang of p.getAvailableLanguages())
      language.createEl('option', { text: lang.name, attr: { value: lang.code } });
    language.value = p.settings.language || 'auto';
    const apply = () => {
      p.setDashboardState({
        mode: mode.value,
        cover: cover.value,
        set: set.value,
        country: country.value,
        year: year.value,
        searchText: search.value,
        sortMode: sort.value,
        groupBy: groupBy.value,
      });
      void p.refreshDashboards();
    };
    search.oninput = apply;
    country.onchange = apply;
    year.onchange = apply;
    mode.onchange = apply;
    cover.onchange = apply;
    set.onchange = apply;
    sort.onchange = apply;
    groupBy.onchange = apply;
    columns.oninput = () => {
      columnsValue.setText(String(Math.min(10, Math.max(4, Number(columns.value) || 6))));
    };
    columns.onchange = async () => {
      const value = Math.min(10, Math.max(4, Number(columns.value) || 6));
      columnsValue.setText(String(value));
      p.settings.columns = value;
      await p.saveSettings();
      await p.refreshDashboards();
    };
    language.onchange = async () => {
      p.settings.language = language.value;
      await p.saveSettings();
      await p.refreshDashboards();
      p.refreshFilterViews();
    };
  }
}
