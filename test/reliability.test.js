'use strict';
/*
 * Long-running operations, coin history (undo), plugin start-up/shutdown and
 * the starter pack import.
 */
const test = require('node:test');
const assert = require('node:assert/strict');
const { createPlugin, coinNote, mock } = require('./helpers/load-plugin');

const lastNotice = () => mock.notices[mock.notices.length - 1];

test('long-running operations', async (t) => {
  await t.test('returns the result and is running only while it works', async () => {
    const { plugin } = await createPlugin();
    let runningInside = false;
    const result = await plugin.runOperation(async () => {
      runningInside = plugin.isOperationRunning();
      return 42;
    });
    assert.equal(result, 42);
    assert.equal(runningInside, true);
    assert.equal(plugin.isOperationRunning(), false);
  });

  await t.test('a second operation is refused while one is running', async () => {
    const { plugin } = await createPlugin();
    let secondCalled = false;
    /** @type {unknown} */
    let secondResult;
    await plugin.runOperation(async () => {
      secondResult = await plugin.runOperation(async () => {
        secondCalled = true;
        return 'second';
      });
    });
    assert.equal(secondCalled, false);
    assert.equal(secondResult, null);
    assert.equal(lastNotice(), plugin.t('notice.operationRunning'));
  });

  await t.test('stopping hides progress notices and refreshes the dashboard', async () => {
    const { plugin } = await createPlugin();
    const hidden = [];
    const originalHide = mock.Notice.prototype.hide;
    mock.Notice.prototype.hide = function () {
      hidden.push(this.message);
    };
    let refreshed = 0;
    plugin.refreshDashboards = async () => {
      refreshed++;
    };
    try {
      const result = await plugin.runOperation(async () => {
        plugin.progressNotice('Working…');
        plugin.abortOperation();
        plugin.throwIfAborted();
        return 'not reached';
      });
      assert.equal(result, null);
      assert.deepEqual(hidden, ['Working…']);
      assert.equal(refreshed, 1);
      assert.equal(lastNotice(), plugin.t('notice.aborted'));
      assert.equal(plugin.isOperationRunning(), false);
    } finally {
      mock.Notice.prototype.hide = originalHide;
    }
  });

  await t.test('other errors are passed on and the operation is cleared', async () => {
    const { plugin } = await createPlugin();
    await assert.rejects(
      plugin.runOperation(async () => {
        throw new Error('boom');
      }),
      /boom/
    );
    assert.equal(plugin.isOperationRunning(), false);
  });

  await t.test('stopping and checking do nothing without an operation', async () => {
    const { plugin } = await createPlugin();
    const before = mock.notices.length;
    plugin.abortOperation();
    plugin.throwIfAborted();
    assert.equal(mock.notices.length, before);
  });

  await t.test('the used requests are reported when the operation ends', async () => {
    const { plugin } = await createPlugin();
    await plugin.runOperation(async () => {
      plugin.countNumistaRequest();
      plugin.countNumistaRequest();
      plugin.countNumistaRequest();
    });
    assert.equal(
      lastNotice(),
      plugin.t('notice.requestsUsed', { count: 3, month: plugin.settings.numistaRequestCount })
    );
    plugin.teardown();
  });

  await t.test('the request counter starts again in a new month', async () => {
    const { plugin } = await createPlugin({
      settings: { numistaRequestMonth: '2000-01', numistaRequestCount: 500 },
    });
    plugin.countNumistaRequest();
    assert.equal(plugin.settings.numistaRequestCount, 1);
    assert.equal(plugin.settings.numistaRequestMonth, new Date().toISOString().slice(0, 7));
    plugin.teardown();
  });
});

test('coin history (undo)', async (t) => {
  const notePath = '2 Euro/Coins/France/Louvre.md';
  const oldCover = '2 Euro/Covers/louvre.webp';
  const files = () => ({
    [notePath]: coinNote({
      country: 'France',
      year: '2025',
      title: 'Louvre',
      cover: `[[${oldCover}]]`,
    }),
    [oldCover]: new Uint8Array([1, 2, 3]).buffer,
  });

  await t.test('restores the note and the cover and removes the snapshot', async () => {
    const { plugin, vault } = await createPlugin({ files: files() });
    const original = vault.files.get(notePath);
    const row = plugin.getRows()[0];
    await plugin.snapshotCoinState(row);
    const historyFiles = [...vault.files.keys()].filter((p) => p.includes('/.history/'));
    assert.equal(historyFiles.length, 2, 'note snapshot and cover backup');

    // The coin is edited and gets a different cover.
    const newCover = '2 Euro/Covers/louvre-new.webp';
    vault.write(newCover, new Uint8Array([9]).buffer);
    vault.write(oldCover, new Uint8Array([7, 7]).buffer);
    vault.write(
      notePath,
      coinNote({ country: 'France', year: '2025', title: 'Changed', cover: `[[${newCover}]]` })
    );
    plugin.invalidateRows();

    assert.equal(await plugin.undoCoinChange(plugin.getRows()[0]), true);
    assert.equal(vault.files.get(notePath), original);
    assert.deepEqual([...new Uint8Array(vault.files.get(oldCover))], [1, 2, 3]);
    assert.equal(vault.files.has(newCover), false, 'the replaced cover is removed');
    assert.deepEqual(
      [...vault.files.keys()].filter((p) => p.includes('/.history/')),
      [],
      'snapshot files are removed'
    );
  });

  await t.test('without a snapshot there is nothing to undo', async () => {
    const { plugin } = await createPlugin({ files: files() });
    assert.equal(await plugin.undoCoinChange(plugin.getRows()[0]), false);
  });

  await t.test('a coin without a cover can be restored too', async () => {
    const { plugin, vault } = await createPlugin({
      files: { [notePath]: coinNote({ country: 'France', year: '2025', title: 'Louvre' }) },
    });
    const original = vault.files.get(notePath);
    await plugin.snapshotCoinState(plugin.getRows()[0]);
    vault.write(notePath, coinNote({ country: 'France', year: '2025', title: 'Changed' }));
    plugin.invalidateRows();
    assert.equal(await plugin.undoCoinChange(plugin.getRows()[0]), true);
    assert.equal(vault.files.get(notePath), original);
  });
});

test('plugin start-up and shutdown', async (t) => {
  await t.test('registers commands with unique ids and names', async () => {
    const { plugin } = await createPlugin();
    await plugin.onload();
    const ids = plugin.commands.map((command) => command.id);
    assert.ok(ids.length >= 20);
    assert.equal(new Set(ids).size, ids.length, 'ids are unique');
    for (const command of plugin.commands) {
      assert.match(command.id, /^two-euro-/);
      assert.equal(typeof command.name, 'string');
      assert.ok(command.name.length > 0, `${command.id} has a name`);
      assert.ok(
        typeof command.callback === 'function' || typeof command.checkCallback === 'function',
        `${command.id} has a callback`
      );
    }
    plugin.onunload();
  });

  await t.test('the stop command is available only during an operation', async () => {
    const { plugin } = await createPlugin();
    await plugin.onload();
    const abort = plugin.commands.find((command) => command.id === 'two-euro-abort');
    assert.equal(abort.checkCallback(true), false);
    await plugin.runOperation(async () => {
      assert.equal(abort.checkCallback(true), true);
      assert.equal(abort.checkCallback(false), true);
      assert.equal(plugin._operation.aborted, true);
    });
    plugin.onunload();
  });

  await t.test('the saved dashboard state is restored over the defaults', async () => {
    const { plugin } = await createPlugin({
      settings: { dashboardState: { country: 'Malta', sortMode: 'yearDesc' } },
    });
    await plugin.onload();
    assert.equal(plugin.dashboardState.country, 'Malta');
    assert.equal(plugin.dashboardState.sortMode, 'yearDesc');
    assert.equal(plugin.dashboardState.mode, 'all', 'missing keys keep the default');
    assert.equal(plugin.selectedCoinPaths.size, 0);
    plugin.onunload();
  });

  await t.test('pending settings are saved when the plugin is unloaded', async () => {
    const { plugin } = await createPlugin();
    await plugin.onload();
    plugin.settings.columns = 4;
    plugin.scheduleSettingsSave(60_000);
    assert.notEqual(plugin.__data.columns, 4, 'not saved yet');
    plugin.onunload();
    await Promise.resolve();
    assert.equal(plugin.__data.columns, 4);
  });
});

test('starter pack', async (t) => {
  const cover = Buffer.from([1, 2, 3, 4]).toString('base64');
  const pack = {
    schemaVersion: 1,
    coins: [
      {
        country: 'France',
        year: '2025',
        title: '2 Euro (Louvre)',
        coin_type: 'commemorative',
        numista_id: '100',
        numista_issue_id: '1',
        owned: true,
        quantity: 5,
        notes: 'from the pack',
        cover: { fileName: 'louvre.webp', base64: cover },
      },
      {
        country: 'Malta',
        year: '2024',
        title: '2 Euro (Temples)',
        coin_type: 'commemorative',
      },
    ],
  };
  const originalRequestUrl = mock.requestUrl;
  /** @param {(url: string) => unknown} respond */
  const serve = (respond) => {
    const urls = [];
    mock.requestUrl = async ({ url }) => {
      urls.push(url);
      return respond(url);
    };
    return urls;
  };
  t.after(() => {
    mock.requestUrl = originalRequestUrl;
  });

  await t.test('imports coins with neutral user data and protected covers', async () => {
    serve(() => ({ status: 200, json: pack }));
    const { plugin, vault } = await createPlugin();
    const result = await plugin.installStarterCollection();
    assert.deepEqual(result, { created: 2, skipped: 0, errors: 0 });
    const rows = plugin.getRows();
    const louvre = rows.find((row) => row.country === 'France');
    assert.equal(louvre.owned, false);
    assert.equal(louvre.quantity, 1);
    assert.equal(louvre.notes, '');
    assert.equal(louvre.cover_locked, true);
    assert.equal(louvre.own_cover, true);
    const coverPath = plugin.localPath(louvre);
    assert.deepEqual([...new Uint8Array(vault.files.get(coverPath))], [1, 2, 3, 4]);
    const malta = rows.find((row) => row.country === 'Malta');
    assert.equal(malta.cover_locked, false);
  });

  await t.test('a second import skips coins already in the collection', async () => {
    serve(() => ({ status: 200, json: pack }));
    const { plugin, vault } = await createPlugin({
      files: {
        '2 Euro/Coins/Malta/mine.md': coinNote({
          country: 'Malta',
          year: '2024',
          title: '2 Euro (Temples)',
          coin_type: 'commemorative',
          owned: true,
          quantity: 2,
        }),
      },
    });
    const first = await plugin.installStarterCollection();
    assert.deepEqual(first, { created: 1, skipped: 1, errors: 0 });
    const mine = vault.files.get('2 Euro/Coins/Malta/mine.md');
    assert.match(mine, /owned: true/, 'the own coin is not changed');
    assert.match(mine, /quantity: 2/);
    plugin.invalidateRows();
    const second = await plugin.installStarterCollection();
    assert.deepEqual(second, { created: 0, skipped: 2, errors: 0 });
  });

  await t.test('the old location is used when the starter branch is unavailable', async () => {
    const urls = serve((url) =>
      url.includes('/starter-pack/') ? { status: 404 } : { status: 200, json: pack }
    );
    const { plugin } = await createPlugin();
    const result = await plugin.installStarterCollection();
    assert.equal(result.created, 2);
    assert.equal(urls.length, 2);
    assert.match(urls[1], /\/main\/StarterData\/starter-pack\.json$/);
  });

  await t.test('a file in another format is rejected', async () => {
    serve(() => ({ status: 200, json: { schemaVersion: 2, coins: [] } }));
    const { plugin } = await createPlugin();
    await assert.rejects(plugin.installStarterCollection(), {
      message: plugin.t('error.starterFormat'),
    });
  });

  await t.test('a network failure is reported', async () => {
    serve(() => {
      throw new Error('offline');
    });
    const { plugin } = await createPlugin();
    await assert.rejects(plugin.installStarterCollection(), /offline/);
  });
});
