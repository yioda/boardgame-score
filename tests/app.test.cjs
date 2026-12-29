const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve } = require('node:path');
const vm = require('node:vm');
const root = resolve(__dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8');

test('score buttons adjust only their own input and clamp at zero', () => {
  let click;
  vm.runInNewContext(read('score-input.js'), {
    document: {
      getElementById: () => ({ addEventListener: (_, handler) => { click = handler; } }),
      querySelectorAll: () => [],
      addEventListener: () => {}
    }
  });
  for (const [value, step, expected] of [
    [0, -1, 0], [0, 1, 1], [12, -1, 11], [12, 1, 13],
    [NaN, -1, 0], [NaN, 1, 1], [-5, -1, 0], [1.5, 1, 2],
    [Number.MAX_SAFE_INTEGER, 1, 'unchanged']
  ]) {
    const input = { valueAsNumber: value, value: 'unchanged' };
    const button = {
      dataset: { step: String(step) },
      closest: () => ({ querySelector: () => input })
    };
    click({ target: { closest: () => button } });
    assert.equal(input.value, expected);
  }
  assert.doesNotThrow(() => click({ target: { closest: () => null } }));
});

test('numeric inputs select all content on focus', () => {
  const handlers = {};
  const document_ = {
    getElementById: () => ({ addEventListener: (type, handler) => { handlers[type] = handler; } }),
    querySelectorAll: () => [],
    addEventListener: (type, handler) => { handlers['doc:' + type] = handler; }
  };
  vm.runInNewContext(read('score-input.js'), { document: document_ });
  const select = { selected: false };
  const numeric = { matches: () => true, select() { select.selected = true; } };
  handlers['doc:focusin']({ target: numeric });
  assert.equal(select.selected, true);
  assert.doesNotThrow(() => handlers.click({ target: { closest: () => null } }));
});

test('pages link valid PWA assets and expose both score controls', () => {
  for (const path of ['index.html', 'sea-salt/index.html', 'flip7/index.html']) {
    const html = read(path);
    for (const [, href] of html.matchAll(/(?:src|href)="([^"]+)"/g)) {
      assert.ok(existsSync(resolve(root, path, '..', href)), `${path}: ${href}`);
    }
    if (path !== 'index.html') {
      assert.match(html, /data-step="-1"/);
      assert.match(html, /data-step="1"/);
      assert.match(html, /inputmode="numeric"/);
      assert.match(html, /target-input/);
      assert.doesNotMatch(html, /class="muted"> \/ \$\{s\.target\}/);
    }
  }
  const manifest = JSON.parse(read('manifest.webmanifest'));
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.start_url, './');
  for (const icon of [...manifest.icons, { src: 'icons/apple-touch-icon.png', sizes: '180x180' }]) {
    const png = readFileSync(resolve(root, icon.src));
    assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
});

for (const base of ['/', '/boardgame-score/']) {
  test(`service worker precaches all pages and serves them offline under ${base}`, async () => {
    const scope = `https://example.test${base}`;
    const handlers = {};
    const entries = new Map();
    const deleted = [];
    let claimed = false;
    const prefix = `boardgame-score:${scope}:`;
    const version = read('sw.js').match(/const VERSION = '([^']+)'/)[1];
    const cache = {
      async addAll(paths) {
        for (const path of paths) {
          const relative = path.slice(2);
          const file = !relative || relative.endsWith('/') ? relative + 'index.html' : relative;
          assert.ok(existsSync(resolve(root, file)), file);
          entries.set(new URL(path, scope).href, { file });
        }
      },
      async match(url) { return entries.get(url); }
    };
    vm.runInNewContext(read('sw.js'), {
      URL,
      self: {
        registration: { scope },
        location: { origin: 'https://example.test' },
        clients: { claim: async () => { claimed = true; } },
        addEventListener: (type, handler) => { handlers[type] = handler; }
      },
      caches: {
        open: async () => cache,
        keys: async () => [prefix + 'old', prefix + version, 'another-app'],
        delete: async key => { deleted.push(key); }
      },
      fetch: async () => { throw new Error('Offline'); }
    });
    let pending;
    handlers.install({ waitUntil: promise => { pending = promise; } });
    await pending;
    handlers.activate({ waitUntil: promise => { pending = promise; } });
    await pending;
    assert.equal(claimed, true);
    assert.deepEqual(deleted, [prefix + 'old']);
    for (const path of ['', 'sea-salt/', 'flip7/', 'sea-salt/index.html?test=1', 'app.css', 'score-input.js']) {
      handlers.fetch({
        request: {
          method: 'GET',
          mode: /\.(css|js)$/.test(path) ? 'cors' : 'navigate',
          url: new URL(path, scope).href
        },
        respondWith: promise => { pending = promise; }
      });
      assert.ok(await pending, path);
    }
    handlers.fetch({
      request: { method: 'GET', url: 'https://unrelated.test/' },
      respondWith: () => assert.fail('Cross-origin request intercepted')
    });
  });
}
