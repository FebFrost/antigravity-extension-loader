const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');

test('local groups persist, reject untrusted frames, stale writes and duplicates', async t => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'conversation-manager-'));
  t.after(() => fs.rmSync(dir, {recursive: true, force: true}));
  let handler, directory, prefs;
  function mock(id) {
    if (id === 'electron') return {
      app: {getPath: () => dir},
      ipcMain: {handle: (_, fn) => { if (_.endsWith(':directory')) directory = fn; else if (_.endsWith(':prefs')) prefs = fn; else handler = fn; }},
    };
    if (id === './utils') return {
      isLocalHubTopFrame: e => e.trusted,
      getLocalHubWindows: () => [],
    };
    return require(id);
  }
  const script = fs.readFileSync(path.join(__dirname, '..','extensions','conversation-manager','main.cjs'), 'utf8');
  const start = () => vm.runInNewContext(script, {require: mock});
  start();
  const event = {trusted: true};
  assert.throws(() => handler({}), /Local hub required/);
  await assert.rejects(directory({}, dir), /Local hub required/);
  await assert.rejects(directory(event, 'relative-path'), /Invalid directory/);
  assert.equal((await directory(event, dir)).uri, require('node:url').pathToFileURL(dir).href);
  assert.throws(() => handler(event, {rev: 0, groups: [], colors: {a: 'not-a-color'}}), /Invalid color/);
  assert.throws(() => prefs({}, 'read'), /Local hub/);
  assert.throws(() => prefs(event, 'update', {opacity:101}), /Invalid preference/);
  assert.throws(() => prefs(event, 'update', {tabs:1}), /Invalid preference/);
  prefs(event, 'update', {enabled:false,closed:['one']});
  start();
  assert.equal(prefs(event, 'read').options.enabled, false);
  assert.equal(prefs(event, 'update', {remember:false}).options.closed, undefined);
  const state = handler(event);
  state.groups.push({id: 'one', name: '项目', items: [{id: 'a', title: '对话'}]});
  handler(event, state);
  start();
  assert.equal(handler(event).groups[0].items[0].title, '对话');
  assert.equal(handler(event, {rev: 0, groups: []}).conflict, true);
  state.groups[0].items.push({id: 'a', title: '重复'});
  assert.throws(() => handler(event, state), /Invalid conversation/);
  assert.equal(Object.keys(prefs(event,'reset').options).length, 0);
  assert.equal(handler(event).groups[0].items.length, 1);
});
