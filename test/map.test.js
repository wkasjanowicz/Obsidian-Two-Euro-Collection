'use strict';
/* Progress map of Europe in the statistics panel. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlugin, coinNote } = require('./helpers/load-plugin');
const { FakeElement } = require('./helpers/fake-dom');

const coin = (country, year, owned) =>
  coinNote({ country, year, title: `${country} ${year}`, owned });
const files = {
  '2 Euro/Coins/Finland/a.md': coin('Finland', '2020', true),
  '2 Euro/Coins/Finland/b.md': coin('Finland', '2021', true),
  '2 Euro/Coins/Finland/c.md': coin('Finland', '2022', false),
  '2 Euro/Coins/Finland/d.md': coin('Finland', '2023', true),
  '2 Euro/Coins/Malta/a.md': coin('Malta', '2020', false),
  '2 Euro/Coins/Vatican/a.md': coin('Vatican', '2021', true),
};

const render = async (plugin, state = {}) => {
  plugin.setDashboardState({ statsOpen: true, ...state });
  const el = new FakeElement('div');
  await plugin.renderDashboard(el);
  const countries = el.findAll((e) => e.cls.split(' ').includes('twoeuro-map-country'));
  /** @param {string} name */
  const shape = (name) =>
    countries.find((e) =>
      e.children.some((c) => c.tag === 'title' && c.textContent?.startsWith(`${name}:`))
    );
  return { el, countries, shape };
};

test('progress map', async (t) => {
  await t.test('shades each country by the share of owned coins', async () => {
    const { plugin } = await createPlugin({ files, language: 'en' });
    const { shape, countries } = await render(plugin);
    const finland = shape('Finland');
    assert.ok(finland, 'Finland is on the map');
    // 3 of 4 owned: 15% + 75% of 85% = 79%.
    assert.equal(finland.style.props['--twoeuro-map-level'], '79%');
    assert.equal(finland.children[0].textContent, 'Finland: 3 / 4 (75%)');
    // Malta (nothing owned) is a dot with the lightest tint, the Vatican (complete) the full colour.
    const maltaDot = countries.find(
      (e) => e.tag === 'circle' && e.children[0]?.textContent?.startsWith('Malta:')
    );
    assert.ok(maltaDot, 'Malta also has a dot, easier to click than its outline');
    assert.equal(maltaDot.style.props['--twoeuro-map-level'], '15%');
    assert.equal(shape('Vatican').style.props['--twoeuro-map-level'], '100%');
  });

  await t.test('countries without coins in the filters are neutral and not clickable', async () => {
    const { plugin } = await createPlugin({ files });
    const { countries } = await render(plugin);
    const empty = countries.filter((e) => e.cls.includes('is-empty'));
    assert.ok(empty.length > 15, 'other euro countries are empty');
    for (const e of empty) assert.equal(e.listeners.click, undefined);
  });

  await t.test('clicking a country sets the country filter, clicking again clears it', async () => {
    const { plugin } = await createPlugin({ files });
    let refreshed = 0;
    plugin.refreshDashboards = async () => {
      refreshed++;
    };
    const first = await render(plugin);
    first.shape('Finland').listeners.click();
    assert.equal(plugin.getDashboardState().country, 'Finland');
    const second = await render(plugin);
    assert.match(second.shape('Finland').cls, /is-selected/);
    // Other countries keep their progress although the list is filtered to Finland.
    assert.equal(second.shape('Malta').style.props['--twoeuro-map-level'], '15%');
    second.shape('Finland').listeners.click();
    assert.equal(plugin.getDashboardState().country, '');
    assert.equal(refreshed, 2);
  });

  await t.test('the map follows the other filters', async () => {
    const { plugin } = await createPlugin({ files });
    const { shape } = await render(plugin, { year: '2020' });
    assert.equal(shape('Finland').children[0].textContent, 'Finland: 1 / 1 (100%)');
    assert.equal(shape('Vatican'), undefined, 'no Vatican coin from 2020');
  });

  await t.test('every euro country of the collection is on the map', async () => {
    const { EUROPE_MAP } = await import('../src/map/europe.js');
    const names = new Set([
      ...EUROPE_MAP.shapes.map((s) => s.country).filter(Boolean),
      ...EUROPE_MAP.dots.map((d) => d.country),
    ]);
    for (const country of [
      'Andorra',
      'Austria',
      'Belgium',
      'Bulgaria',
      'Croatia',
      'Cyprus',
      'Estonia',
      'Finland',
      'France',
      'Germany',
      'Greece',
      'Ireland',
      'Italy',
      'Latvia',
      'Lithuania',
      'Luxembourg',
      'Malta',
      'Monaco',
      'Netherlands',
      'Portugal',
      'San Marino',
      'Slovakia',
      'Slovenia',
      'Spain',
      'Vatican',
    ])
      assert.ok(names.has(country), country);
  });
});
