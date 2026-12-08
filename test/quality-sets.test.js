'use strict';
/* Data quality check and the user's own sets of coins. */
const test = require('node:test');
const assert = require('node:assert/strict');
const YAML = require('yaml');
const { createPlugin, coinNote } = require('./helpers/load-plugin');
const { FakeElement } = require('./helpers/fake-dom');

const fmOf = (content) => YAML.parse(content.match(/^---\n([\s\S]*?)\n---/)[1]);
const ok = (extra = {}) => ({
  coin_type: 'commemorative',
  added: '2026-01-01T10:00',
  numista_id: '1',
  numista_issue_id: '2',
  numismatic_value_unc: 3,
  numismatic_value_currency: 'EUR',
  cover: '[[2 Euro/Covers/x.png]]',
  own_cover: true,
  ...extra,
});
const C = '2 Euro/Coins/';

const qualityFiles = () => ({
  '2 Euro/Covers/x.png': 'png',
  [`${C}Malta/good.md`]: coinNote({
    country: 'Malta',
    year: '2020',
    title: 'Good',
    ...ok({ acquisition_price: 0, acquisition_currency: 'PLN' }),
  }),
  [`${C}Malta/dup1.md`]: coinNote({ country: 'Malta', year: '2021', title: 'Twin', ...ok() }),
  [`${C}Malta/dup2.md`]: coinNote({
    country: 'Malta',
    year: '2021',
    title: 'Twin',
    ...ok({ owned: true, quantity: 1 }),
  }),
  [`${C}Mars/x.md`]: coinNote({ country: 'Mars', year: '2020', title: 'Alien', ...ok() }),
  [`${C}Malta/old.md`]: coinNote({ country: 'Malta', year: '1990', title: 'Old', ...ok() }),
  [`${C}Malta/noqty.md`]: coinNote({
    country: 'Malta',
    year: '2022',
    title: 'Noqty',
    ...ok({ owned: true, quantity: 0 }),
  }),
  [`${C}Malta/bought.md`]: coinNote({
    country: 'Malta',
    year: '2023',
    title: 'Bought',
    ...ok({ acquisition_price: 5, acquisition_date: '2099-01-01' }),
  }),
  [`${C}Malta/pricey.md`]: coinNote({
    country: 'Malta',
    year: '2024',
    title: 'Pricey',
    ...ok({ owned: true, quantity: 1, acquisition_price: 40, acquisition_currency: 'EUR' }),
  }),
  [`${C}Malta/broken.md`]: coinNote({
    country: 'Malta',
    year: '2025',
    title: 'Broken',
    ...ok({ cover: '[[2 Euro/Covers/gone.png]]' }),
  }),
  [`${C}Malta/bare.md`]: coinNote({
    country: 'Malta ',
    year: '2019',
    title: 'Bare',
    coin_type: 'commemorative',
  }),
  [`${C}Malta/notes.md`]: '# Just some notes\n',
});

const issueMap = (issues) =>
  Object.fromEntries(
    issues.map((issue) => [
      issue.kind,
      (issue.files || issue.rows).map((item) => item.path || item.title).sort(),
    ])
  );

test('data quality', async (t) => {
  await t.test('finds each kind of problem', async () => {
    const { plugin } = await createPlugin({ files: qualityFiles() });
    const issues = plugin.findDataIssues();
    assert.deepEqual(
      issues.map((i) => i.kind),
      [
        'notCoin',
        'duplicate',
        'unknownCountry',
        'badYear',
        'ownedNoQuantity',
        'purchaseNotOwned',
        'badDate',
        'suspiciousPrice',
        'brokenCover',
        'noCover',
        'noNumista',
        'spaces',
        'noAdded',
      ]
    );
    const map = issueMap(issues);
    assert.deepEqual(map.notCoin, [`${C}Malta/notes.md`]);
    assert.deepEqual(map.duplicate, ['Twin', 'Twin']);
    assert.deepEqual(map.unknownCountry, ['Alien']);
    assert.deepEqual(map.badYear, ['Old']);
    assert.deepEqual(map.ownedNoQuantity, ['Noqty']);
    assert.deepEqual(map.purchaseNotOwned, ['Bought']);
    assert.deepEqual(map.badDate, ['Bought']);
    assert.deepEqual(map.suspiciousPrice, ['Pricey']);
    assert.deepEqual(map.brokenCover, ['Broken']);
    assert.deepEqual(map.noCover, ['Bare']);
    assert.deepEqual(map.noNumista, ['Bare']);
    assert.deepEqual(map.spaces, ['Bare']);
    assert.deepEqual(map.noAdded, ['Bare']);
  });

  await t.test('a clean collection has no problems', async () => {
    const { plugin } = await createPlugin({
      files: {
        '2 Euro/Covers/x.png': 'png',
        [`${C}Malta/good.md`]: coinNote({ country: 'Malta', year: '2020', title: 'Good', ...ok() }),
      },
    });
    assert.deepEqual(plugin.findDataIssues(), []);
    const el = new FakeElement('div');
    plugin.renderDataQuality(el);
    assert.equal(el.children[0].text, 'No problems found. The collection data looks good.');
  });

  await t.test('fixes quantity, spaces and the added date', async () => {
    const { plugin, vault } = await createPlugin({ files: qualityFiles() });
    for (const kind of ['ownedNoQuantity', 'spaces', 'noAdded']) {
      const issue = plugin.findDataIssues().find((i) => i.kind === kind);
      assert.equal(await plugin.fixDataIssue(issue), 1);
    }
    assert.equal(fmOf(vault.files.get(`${C}Malta/noqty.md`)).quantity, 1);
    const bare = fmOf(vault.files.get(`${C}Malta/bare.md`));
    assert.equal(bare.country, 'Malta');
    assert.match(bare.added, /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    const kinds = plugin.findDataIssues().map((i) => i.kind);
    for (const kind of ['ownedNoQuantity', 'spaces', 'noAdded']) assert.ok(!kinds.includes(kind));
  });

  await t.test('removing duplicates keeps the owned copy', async () => {
    const { plugin, vault } = await createPlugin({ files: qualityFiles() });
    const issue = plugin.findDataIssues().find((i) => i.kind === 'duplicate');
    assert.equal(await plugin.fixDataIssue(issue), 1);
    assert.ok(!vault.files.has(`${C}Malta/dup1.md`));
    assert.ok(vault.files.has(`${C}Malta/dup2.md`));
  });

  await t.test('the report lists coins and offers fixes', async () => {
    const { plugin } = await createPlugin({ files: qualityFiles(), language: 'pl' });
    const el = new FakeElement('div');
    plugin.renderDataQuality(el);
    assert.match(el.children[0].text, /^Znaleziono 14 problemów w 13 rodzajach/);
    const kinds = el.findAll((e) => e.cls === 'twoeuro-quality-kind');
    const noqty = kinds.find((k) => k.children[0].text.startsWith('Posiadane bez liczby sztuk'));
    const fix = noqty.findAll((e) => e.text === 'Ustaw 1 sztukę (1)')[0];
    assert.ok(fix);
    await fix.onclick();
    const after = el
      .findAll((e) => e.cls === 'twoeuro-quality-kind')
      .map((k) => k.children[0].text);
    assert.ok(!after.some((text) => text.startsWith('Posiadane bez liczby sztuk')));
    const pricey = el
      .findAll((e) => e.tag === 'li')
      .map((li) => li.children[0].text)
      .find((text) => text.includes('Pricey'));
    assert.equal(pricey, 'Malta · 2024 · Pricey · 40 EUR / UNC 3 EUR');
  });
});

const setFiles = () => ({
  [`${C}Malta/a.md`]: coinNote({
    country: 'Malta',
    year: '2020',
    title: 'A',
    sets: ['Castles', 'castles ', 'For sale'],
  }),
  [`${C}Malta/b.md`]: coinNote({
    country: 'Malta',
    year: '2021',
    title: 'B',
    sets: 'Castles',
    owned: true,
    quantity: 1,
  }),
  [`${C}Malta/c.md`]: coinNote({ country: 'Malta', year: '2022', title: 'C' }),
});

test('sets', async (t) => {
  await t.test('sets are read from a list or text, without repeats', async () => {
    const { plugin } = await createPlugin({ files: setFiles() });
    const rows = Object.fromEntries(plugin.getRows().map((r) => [r.title, r.sets]));
    assert.deepEqual(rows, { A: ['Castles', 'For sale'], B: ['Castles'], C: [] });
    assert.deepEqual(plugin.getSets(), [
      { name: 'Castles', owned: 1, total: 2 },
      { name: 'For sale', owned: 0, total: 1 },
    ]);
  });

  await t.test('the dashboard filter shows a set or the coins in no set', async () => {
    const { plugin } = await createPlugin({ files: setFiles() });
    const titles = (set) =>
      plugin
        .filterRowsByState(plugin.getRows(), { set })
        .map((r) => r.title)
        .sort();
    assert.deepEqual(titles('castles'), ['A', 'B']);
    assert.deepEqual(titles('For sale'), ['A']);
    assert.deepEqual(titles('__none__'), ['C']);
    plugin.setDashboardState({ set: 'Castles' });
    assert.equal(plugin.exportScope().scope, 'Castles');
    assert.equal(plugin.exportScope().rows.length, 2);
  });

  await t.test('selected coins are added to and removed from a set', async () => {
    const { plugin, vault } = await createPlugin({ files: setFiles() });
    plugin.selectedCoinPaths = new Set([`${C}Malta/b.md`, `${C}Malta/c.md`]);
    assert.equal(await plugin.changeSelectedSets(' Gift ', true), 2);
    assert.deepEqual(fmOf(vault.files.get(`${C}Malta/c.md`)).sets, ['Gift']);
    assert.deepEqual(fmOf(vault.files.get(`${C}Malta/b.md`)).sets, ['Castles', 'Gift']);
    assert.equal(await plugin.changeSelectedSets('gift', true), 0, 'already in the set');
    assert.equal(await plugin.changeSelectedSets('GIFT', false), 2);
    const c = fmOf(vault.files.get(`${C}Malta/c.md`));
    assert.equal(c.sets, undefined);
    assert.deepEqual(
      c.change_log.map((e) => [e.field, e.from, e.to]),
      [
        ['sets', 'Gift', ''],
        ['sets', '', 'Gift'],
      ]
    );
    assert.equal(await plugin.changeSelectedSets('', true), 0);
  });

  await t.test('the editor writes sets; synchronization keeps them', async () => {
    const { plugin, vault } = await createPlugin({ files: setFiles() });
    const row = plugin.getRows().find((r) => r.title === 'C');
    await plugin.upsert({ ...row, sets: 'Castles, Gift' }, row.file, { log: true });
    await plugin.upsert({ country: 'Malta', year: '2022', title: 'C', mintage: 5 }, row.file);
    assert.deepEqual(fmOf(vault.files.get(`${C}Malta/c.md`)).sets, ['Castles', 'Gift']);
    const created = await plugin.upsert(
      { country: 'Malta', year: '2026', title: 'New', sets: ['X'] },
      null
    );
    assert.deepEqual(fmOf(vault.files.get(created.path)).sets, ['X']);
  });

  await t.test('the sets section shows progress and filters on click', async () => {
    const { plugin } = await createPlugin({ files: setFiles() });
    const el = new FakeElement('div');
    await plugin.renderDashboard(el);
    const section = el.findAll((e) => e.cls.split(' ').includes('twoeuro-sets'))[0];
    assert.equal(section.children[0].text, 'Sets (2)');
    const rows = section.findAll((e) => e.cls.startsWith('twoeuro-set-row'));
    assert.deepEqual(
      rows.map((r) => r.findAll((e) => e.tag === 'span').map((s) => s.text)),
      [
        ['Castles', '1 / 2 (50%)'],
        ['For sale', '0 / 1 (0%)'],
      ]
    );
    await rows[1].onclick();
    assert.equal(plugin.getDashboardState().set, 'For sale');
  });
});
