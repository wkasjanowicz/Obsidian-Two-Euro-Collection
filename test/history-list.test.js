'use strict';
/*
 * Sorting by when coins were added, acquired and changed, and the coin list
 * table export.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlugin, coinNote } = require('./helpers/load-plugin');

test('history sorting', async (t) => {
  const { sortRows } = await import('../src/collection.js');
  const base = { owned: false, title: 'X' };
  const rows = [
    { ...base, country: 'Malta', year: '2020', added: 300, changed: 100 },
    { ...base, country: 'Italy', year: '2019', added: 100, changed: 300, acquisition_date: '' },
    { ...base, country: 'Spain', year: '2022', added: 200, changed: 200 },
    { ...base, country: 'Greece', year: '2021', added: 200, changed: 50 },
  ];
  const order = (mode) => sortRows(rows, mode).map((row) => row.country);

  await t.test('recently added first, equal times keep the year order', () => {
    assert.deepEqual(order('addedDesc'), ['Malta', 'Greece', 'Spain', 'Italy']);
  });

  await t.test('recently changed first', () => {
    assert.deepEqual(order('changedDesc'), ['Italy', 'Spain', 'Malta', 'Greece']);
  });

  await t.test('recently acquired first, coins without a date last', () => {
    const acquired = [
      { ...base, country: 'A', year: '2020', acquisition_date: '2024-05-01' },
      { ...base, country: 'B', year: '2021', acquisition_date: '' },
      { ...base, country: 'C', year: '2022', acquisition_date: '2025-01-10' },
      { ...base, country: 'D', year: '2019', acquisition_date: 'unknown' },
    ];
    assert.deepEqual(
      sortRows(acquired, 'acquiredDesc').map((row) => row.country),
      ['C', 'A', 'D', 'B']
    );
  });

  await t.test('rows know when the note was added and changed', async () => {
    const { plugin, vault } = await createPlugin({
      files: {
        '2 Euro/Coins/Malta/old.md': coinNote({ country: 'Malta', year: '2020', title: 'Old' }),
        '2 Euro/Coins/Malta/tagged.md': coinNote({
          country: 'Malta',
          year: '2021',
          title: 'Tagged',
          added: '2001-02-03T04:05',
        }),
      },
    });
    const rows = plugin.getRows();
    const old = rows.find((row) => row.title === 'Old');
    const tagged = rows.find((row) => row.title === 'Tagged');
    assert.equal(old.added, vault.times.get('2 Euro/Coins/Malta/old.md').ctime, 'file time');
    assert.equal(tagged.added, new Date('2001-02-03T04:05').getTime(), 'the added property wins');
    assert.equal(old.changed, vault.times.get('2 Euro/Coins/Malta/old.md').mtime);
  });

  await t.test('a new coin note records when it was added', async () => {
    const { plugin, vault } = await createPlugin();
    const before = Date.now();
    const file = await plugin.upsert({ country: 'Malta', year: '2025', title: 'New' }, null);
    const match = vault.files.get(file.path).match(/^added: (.+)$/m);
    assert.ok(match, 'added is written');
    const added = Date.parse(match[1].replace(/['"]/g, ''));
    // Minutes only, so the time is at most one minute before now.
    assert.ok(added >= before - 60_000 && added <= Date.now(), match[1]);
  });

  await t.test('updating a coin keeps its added date', async () => {
    const { plugin, vault } = await createPlugin({
      files: {
        '2 Euro/Coins/Malta/a.md': coinNote({
          country: 'Malta',
          year: '2025',
          title: 'A',
          added: '2001-02-03T04:05',
        }),
      },
    });
    const row = plugin.getRows()[0];
    await plugin.upsert({ ...row, owned: true }, row.file);
    assert.match(vault.files.get('2 Euro/Coins/Malta/a.md'), /added: .*2001-02-03T04:05/);
  });
});

test('coin list table', async (t) => {
  const files = {
    '2 Euro/Coins/Finland/a.md': coinNote({
      country: 'Finland',
      year: '2004',
      title: '2 Euro (EU enlargement)',
      mintage: 1000000,
      owned: true,
      quantity: 2,
      acquisition_price: 12.5,
      acquisition_currency: 'PLN',
    }),
    '2 Euro/Coins/Greece/b.md': coinNote({
      country: 'Greece',
      year: '2004',
      title: '2 Euro (Olympic Games | Athens)',
      mintage: 35000000,
      // A price left on a coin you do not have is not shown.
      acquisition_price: 0,
      acquisition_currency: 'PLN',
    }),
    '2 Euro/Coins/Germany/c.md': coinNote({
      country: 'Germany',
      year: '2006',
      title: '2 Euro (Holstentor)',
      mint_mark: 'A',
      coin_type: 'national',
      owned: true,
      quantity: 1,
      acquisition_price: 4,
      acquisition_currency: 'EUR',
    }),
  };

  await t.test('writes one table per year with price and owned mark', async () => {
    const { plugin, vault } = await createPlugin({ files, language: 'pl' });
    const result = await plugin.exportCoinList('list');
    assert.equal(result.count, 3);
    const md = vault.files.get(result.markdownPath);
    assert.match(md, /^# Lista monet/);
    assert.match(md, /Posiadane: 2 \/ 3/);
    assert.match(md, /## 2004 \(1 \/ 2\)/);
    assert.match(md, /## 2006 \(1 \/ 1\)/);
    assert.match(
      md,
      /\| Lp\. \| Kraj \| Rodzaj \| Motyw \| Nakład \| Cena zapłacona \(PLN\) \| Mam \|/
    );
    const lines = md.split('\n').filter((line) => /^\| \d+\. \|/.test(line));
    assert.equal(lines.length, 3, 'numbering runs over all years');
    assert.match(
      lines[0],
      /^\| 1\. \| Finland \| Okolicznościowa \| EU enlargement \| 1\s000\s000 \| 12,50 \| ✓ ×2 \|$/
    );
    assert.match(
      lines[1],
      /^\| 2\. \| Greece \| Okolicznościowa \| Olympic Games \\\| Athens \| 35\s000\s000 \| {2}\| {2}\|$/
    );
    // A price in another currency than the header keeps its symbol.
    assert.match(
      lines[2],
      /^\| 3\. \| Germany \| Narodowa \| Holstentor · A \| {2}\| 4,00\s€ \| ✓ \|$/
    );
  });

  await t.test('the CSV has the same coins with year, mint and currency', async () => {
    const { plugin, vault } = await createPlugin({ files });
    const result = await plugin.exportCoinList('list');
    const csv = vault.files.get(result.csvPath).replace(/^﻿/, '').trim().split('\r\n');
    assert.equal(
      csv[0],
      'No.,Year,Country,Type,Motif,Mint,Mintage,Price paid,Currency,Owned,Quantity'
    );
    assert.equal(csv[1], '1,2004,Finland,Commemorative,EU enlargement,,1000000,12.5,PLN,yes,2');
    assert.equal(csv[2], '2,2004,Greece,Commemorative,Olympic Games | Athens,,35000000,,,,');
    assert.equal(csv[3], '3,2006,Germany,National,Holstentor,A,,4,EUR,yes,1');
  });

  await t.test('follows the country filter', async () => {
    const { plugin } = await createPlugin({ files });
    plugin.setDashboardState({ country: 'Germany' });
    const result = await plugin.exportCoinList('list');
    assert.equal(result.count, 1);
  });

  await t.test('the motif drops only the "2 Euro (...)" wrapper', async () => {
    const { plugin, vault } = await createPlugin({
      files: {
        '2 Euro/Coins/Italy/a.md': coinNote({
          country: 'Italy',
          year: '2015',
          title: '2 Euro (Expo (Milan))',
        }),
        '2 Euro/Coins/Italy/b.md': coinNote({ country: 'Italy', year: '2016', title: 'Rome' }),
      },
    });
    const result = await plugin.exportCoinList('list');
    const md = vault.files.get(result.markdownPath);
    assert.match(md, /\| Italy \| Commemorative \| Expo \(Milan\) \|/);
    assert.match(md, /\| Italy \| Commemorative \| Rome \|/);
  });
});
