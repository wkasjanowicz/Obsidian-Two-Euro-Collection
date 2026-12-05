'use strict';
/* Filtering coins by the cover dot in the top right corner of a card. */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlugin, coinNote } = require('./helpers/load-plugin');
const { FakeElement } = require('./helpers/fake-dom');

const cover = '2 Euro/Covers/national.webp';
const files = {
  // Green: the image is of the coin's own year.
  '2 Euro/Coins/Malta/green.md': coinNote({
    country: 'Malta',
    year: '2020',
    title: 'Green',
    coin_type: 'national',
    reference_year: '2020',
    cover: `[[${cover}]]`,
  }),
  // Orange: borrows the 2020 cover above.
  '2 Euro/Coins/Malta/orange.md': coinNote({
    country: 'Malta',
    year: '2021',
    title: 'Orange',
    coin_type: 'national',
    reference_year: '2020',
  }),
  // Red: the reference year has no cover.
  '2 Euro/Coins/Malta/red-not-found.md': coinNote({
    country: 'Malta',
    year: '2022',
    title: 'Red not found',
    coin_type: 'national',
    reference_year: '1999',
  }),
  // Red: no reference year at all.
  '2 Euro/Coins/Malta/red-missing.md': coinNote({ country: 'Malta', year: '2023', title: 'Red' }),
  // Blue: own protected cover.
  '2 Euro/Coins/Malta/blue.md': coinNote({
    country: 'Malta',
    year: '2024',
    title: 'Blue',
    own_cover: true,
    reference_year: '2024',
  }),
  [cover]: new ArrayBuffer(4),
};

const titles = (plugin, cover) =>
  plugin
    .filterRowsByState(plugin.getRows(), {
      mode: 'all',
      country: '',
      year: '',
      searchText: '',
      cover,
    })
    .map((row) => row.title)
    .sort();

test('cover dot filter', async (t) => {
  await t.test('each colour selects its coins', async () => {
    const { plugin } = await createPlugin({ files });
    assert.deepEqual(titles(plugin, 'exact'), ['Green']);
    assert.deepEqual(titles(plugin, 'reference'), ['Orange']);
    assert.deepEqual(titles(plugin, 'missing'), ['Red', 'Red not found']);
    assert.deepEqual(titles(plugin, 'own'), ['Blue']);
    assert.equal(titles(plugin, '').length, 5, 'no filter shows all');
  });

  await t.test('a borrowed cover counts even when its source is filtered out', async () => {
    const { plugin } = await createPlugin({ files });
    const found = plugin.filterRowsByState(plugin.getRows(), {
      mode: 'all',
      country: '',
      year: '2021',
      searchText: '',
      cover: 'reference',
    });
    assert.deepEqual(
      found.map((row) => row.title),
      ['Orange']
    );
  });

  await t.test('the dashboard shows only coins with the chosen dot, in its colour', async () => {
    const { plugin } = await createPlugin({ files });
    plugin.setDashboardState({ cover: 'missing' });
    const el = new FakeElement('div');
    await plugin.renderDashboard(el);
    const dots = el.findAll((e) => e.cls.includes('twoeuro-image-indicator'));
    assert.equal(dots.length, 2);
    for (const dot of dots) assert.match(dot.cls, /\bis-cover-missing\b/);
    assert.equal(plugin.settings.dashboardState.cover, 'missing', 'the choice is remembered');
  });
});
