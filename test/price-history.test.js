'use strict';
/* Price history of a coin: recorded from Numista prices, shown in the editors. */
const test = require('node:test');
const assert = require('node:assert/strict');
const YAML = require('yaml');
const { createPlugin, coinNote } = require('./helpers/load-plugin');
const { FakeElement } = require('./helpers/fake-dom');

const path = '2 Euro/Coins/Malta/mdina.md';
const frontmatter = (content) => YAML.parse(content.match(/^---\n([\s\S]*?)\n---/)[1]);

const setup = async (extra = {}) => {
  const { plugin, vault } = await createPlugin({
    settings: { numistaApiKey: 'key' },
    files: {
      [path]: coinNote({
        country: 'Malta',
        year: '2025',
        title: '2 Euro (Mdina)',
        numista_id: '11',
        numista_issue_id: '22',
        ...extra,
      }),
    },
  });
  const prices = { current: [] };
  plugin.api = async () => ({ currency: 'EUR', prices: prices.current });
  const update = async (list, date) => {
    prices.current = list;
    const RealDate = Date;
    global.Date = class extends RealDate {
      constructor(...args) {
        super(...(args.length ? args : [date]));
      }
      static now() {
        return new RealDate(date).getTime();
      }
    };
    try {
      plugin.invalidateRows();
      return await plugin.updateNumistaPricesRun();
    } finally {
      global.Date = RealDate;
    }
  };
  const history = () => frontmatter(vault.files.get(path)).price_history;
  return { plugin, update, history };
};

const p = (vf, unc) => [
  { grade: 'vf', price: vf },
  { grade: 'unc', price: unc },
];

test('price history', async (t) => {
  await t.test('every price change adds an entry, oldest first', async () => {
    const { update, history } = await setup();
    await update(p(2.5, 3), '2026-01-10T10:00:00');
    await update(p(2.5, 3), '2026-02-10T10:00:00');
    await update(p(2.6, 3.4), '2026-03-10T10:00:00');
    assert.deepEqual(history(), [
      { date: '2026-01-10', currency: 'EUR', prices: { vf: 2.5, unc: 3 } },
      { date: '2026-03-10', currency: 'EUR', prices: { vf: 2.6, unc: 3.4 } },
    ]);
  });

  await t.test('on the same day the last entry is replaced', async () => {
    const { update, history } = await setup();
    await update(p(2.5, 3), '2026-01-10T10:00:00');
    await update(p(2.7, 3.1), '2026-01-10T18:00:00');
    assert.deepEqual(history(), [
      { date: '2026-01-10', currency: 'EUR', prices: { vf: 2.7, unc: 3.1 } },
    ]);
  });

  await t.test('the history has no limit', async () => {
    const { update, history } = await setup();
    for (let i = 0; i < 60; i++) {
      const day = new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10);
      await update(p(2 + i / 100, 3 + i / 100), `${day}T10:00:00`);
    }
    assert.equal(history().length, 60);
  });

  await t.test('existing prices start the history at the first update', async () => {
    const { update, history } = await setup({
      numismatic_value_currency: 'EUR',
      numismatic_values: p(2.5, 3),
      numismatic_value_unc: 3,
    });
    const result = await update(p(2.5, 3), '2026-01-10T10:00:00');
    assert.equal(history().length, 1);
    assert.equal(result.updated, 1);
    const again = await update(p(2.5, 3), '2026-01-11T10:00:00');
    assert.equal(again.unchanged, 1);
    assert.equal(history().length, 1);
  });

  await t.test('updating one coin from Numista records its prices', async () => {
    const { plugin, history } = await setup();
    plugin.getTypeDetails = async () => ({ title: '2 Euro (Mdina)', issuer: { name: 'Malta' } });
    plugin.getTypeIssues = async () => [{ id: 22, year: 2025, mintage: 5 }];
    plugin.api = async () => ({ currency: 'EUR', prices: p(2.5, 3) });
    await plugin.updateSingleCoinFromNumista(plugin.getRows()[0]);
    assert.deepEqual(
      history().map((e) => e.prices),
      [{ vf: 2.5, unc: 3 }]
    );
  });

  await t.test('editing the coin keeps the price history', async () => {
    const { plugin, update, history } = await setup();
    await update(p(2.5, 3), '2026-01-10T10:00:00');
    plugin.invalidateRows();
    const row = plugin.getRows()[0];
    await plugin.upsert({ ...row, owned: true }, row.file, { log: true });
    assert.equal(history().length, 1);
  });

  await t.test('the editor shows a chart and a table, newest first', async () => {
    const { plugin, update } = await setup();
    await update(p(2.5, 3), '2026-01-10T10:00:00');
    await update(p(2.6, 3.4), '2026-03-10T10:00:00');
    plugin.invalidateRows();
    const el = new FakeElement('div');
    plugin.renderPriceHistory(el, plugin.getRows()[0]);
    const details = el.children[0];
    assert.equal(details.children[0].text, 'Price history (2)');
    const select = details.findAll((e) => e.tag === 'select')[0];
    assert.equal(select.value, 'unc');
    const dots = details.findAll((e) => e.tag === 'circle');
    assert.equal(dots.length, 2);
    assert.match(dots[1].children[0].textContent, /3\.40/);
    const rows = details.findAll((e) => e.tag === 'tr').map((tr) => tr.children.map((c) => c.text));
    assert.equal(rows[0][1], 'VF');
    assert.match(rows[1][2], /3\.40/);
    assert.match(rows[2][2], /3\.00/);
  });

  await t.test('one entry: a table and a hint instead of the chart', async () => {
    const { plugin, update } = await setup();
    await update(p(2.5, 3), '2026-01-10T10:00:00');
    plugin.invalidateRows();
    const el = new FakeElement('div');
    plugin.renderPriceHistory(el, plugin.getRows()[0]);
    assert.equal(el.findAll((e) => e.tag === 'svg').length, 0);
    assert.equal(el.findAll((e) => e.tag === 'tr').length, 2);
  });

  await t.test('nothing is shown without a price history', async () => {
    const { plugin } = await setup();
    const el = new FakeElement('div');
    assert.equal(plugin.renderPriceHistory(el, plugin.getRows()[0]), null);
  });
});
