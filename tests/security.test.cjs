const { test } = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { resolve } = require('node:path');
const checkSarif = require('../.github/scripts/check-codeql.cjs');

const report = (results = []) => ({
  version: '2.1.0',
  runs: [{ tool: { driver: { name: 'CodeQL' } }, results }]
});

test('CodeQL gate accepts an empty findings list', () => {
  assert.doesNotThrow(() => checkSarif(report()));
});

test('CodeQL gate blocks findings regardless of severity or suppression', () => {
  for (const result of [
    { level: 'error' }, { level: 'warning' }, { level: 'note' },
    { suppressions: [{ status: 'accepted' }] }
  ]) {
    assert.throws(() => checkSarif(report([result])), /deployment blocked/);
  }
});

test('CodeQL gate rejects incomplete reports and tool execution failures', () => {
  for (const invalid of [
    {}, { version: '2.1.0', runs: [] },
    { version: '2.1.0', runs: [{ tool: { driver: { name: 'Other' } }, results: [] }] },
    { version: '2.1.0', runs: [{ tool: { driver: { name: 'CodeQL' } } }] }
  ]) {
    assert.throws(() => checkSarif(invalid));
  }
  const failed = report();
  failed.runs[0].invocations = [{ executionSuccessful: false }];
  assert.throws(() => checkSarif(failed), /execution failed/);
  failed.runs[0].invocations = [{
    executionSuccessful: true,
    toolExecutionNotifications: [{ level: 'error' }]
  }];
  assert.throws(() => checkSarif(failed), /execution error/);
});

test('CodeQL gate command fails when no report is supplied or found', () => {
  const script = resolve(__dirname, '../.github/scripts/check-codeql.cjs');
  for (const args of [[], [resolve(__dirname, 'missing.sarif')]]) {
    const result = spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
  }
});
