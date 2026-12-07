import { EUROPE_MAP } from '../map/europe.js';
import { countryName } from '../utils.js';

/** @typedef {import('../types').CoinRow} CoinRow */
/** @typedef {import('../types').DashboardState} DashboardState */

/*
 * Map of Europe in the statistics panel: each euro country is shaded by the
 * share of its coins you own (one hue, light to dark), countries too small
 * to see are drawn as dots. Clicking a country sets the country filter,
 * clicking it again clears it.
 */
/** @satisfies {ThisType<import('../types').TwoEuroPlugin>} */
export const mapMethods = {
  /**
   * @param {HTMLElement} container
   * @param {CoinRow[]} rows coins matching the filters other than the country
   * @param {DashboardState} state
   */
  renderProgressMap(container, rows, state) {
    /** @type {Map<string, { owned: number, total: number }>} */
    const progress = new Map();
    for (const row of rows) {
      const name = countryName(row.country);
      const entry = progress.get(name) || { owned: 0, total: 0 };
      entry.total++;
      if (row.owned) entry.owned++;
      progress.set(name, entry);
    }
    if (!progress.size) return;

    const section = container.createDiv({ cls: 'twoeuro-map' });
    section.createDiv({ cls: 'twoeuro-stats-label', text: this.t('stats.map') });
    const svg = section.createSvg('svg', {
      cls: 'twoeuro-map-svg',
      attr: {
        viewBox: `0 0 ${EUROPE_MAP.width} ${EUROPE_MAP.height}`,
        role: 'group',
        'aria-label': this.t('stats.map'),
      },
    });
    const info = section.createDiv({ cls: 'twoeuro-map-info', text: this.t('stats.mapHint') });

    /** @param {string} country */
    const describe = (country) => {
      const entry = progress.get(country);
      if (!entry) return this.t('stats.mapNoCoins', { country });
      return this.t('stats.mapTooltip', {
        country,
        owned: entry.owned,
        total: entry.total,
        percent: Math.round((entry.owned / entry.total) * 100),
      });
    };
    /**
     * @param {SVGElement} shape
     * @param {string} country
     */
    const makeCountry = (shape, country) => {
      const entry = progress.get(country);
      shape.addClass('twoeuro-map-country');
      if (!entry) {
        shape.addClass('is-empty');
        return;
      }
      // From a light tint (nothing owned) to the full colour (complete).
      const share = entry.owned / entry.total;
      shape.style.setProperty('--twoeuro-map-level', `${Math.round(15 + share * 85)}%`);
      if (state.country === country) shape.addClass('is-selected');
      shape.setAttribute('tabindex', '0');
      shape.setAttribute('role', 'button');
      shape.setAttribute('aria-label', describe(country));
      shape.createSvg('title').textContent = describe(country);
      const toggle = () => {
        this.setDashboardState({ country: state.country === country ? '' : country });
        void this.refreshDashboards();
        this.refreshFilterViews();
      };
      shape.addEventListener('click', toggle);
      shape.addEventListener('keydown', (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        event.preventDefault();
        toggle();
      });
      const show = () => info.setText(describe(country));
      const hide = () => info.setText(this.t('stats.mapHint'));
      shape.addEventListener('mouseenter', show);
      shape.addEventListener('focus', show);
      shape.addEventListener('mouseleave', hide);
      shape.addEventListener('blur', hide);
    };

    for (const shape of EUROPE_MAP.shapes) {
      const path = svg.createSvg('path', { attr: { d: shape.d } });
      if (shape.country) makeCountry(path, shape.country);
      else path.addClass('twoeuro-map-land');
    }
    // Dots last, so they stay on top of the larger countries around them.
    for (const dot of EUROPE_MAP.dots) {
      const circle = svg.createSvg('circle', {
        cls: 'twoeuro-map-dot',
        attr: { cx: String(dot.x), cy: String(dot.y), r: '6' },
      });
      makeCountry(circle, dot.country);
    }

    const legend = section.createDiv({ cls: 'twoeuro-map-legend' });
    legend.createSpan({ text: '0%' });
    legend.createSpan({ cls: 'twoeuro-map-ramp' });
    legend.createSpan({ text: '100%' });
    legend.createSpan({ cls: 'twoeuro-map-swatch is-empty' });
    legend.createSpan({ text: this.t('stats.mapLegendEmpty') });
  },
};
