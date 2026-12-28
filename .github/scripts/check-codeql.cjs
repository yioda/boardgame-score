const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');

function checkSarif(report) {
  assert.equal(report.version, '2.1.0', 'Unsupported SARIF version');
  assert.ok(Array.isArray(report.runs) && report.runs.length > 0, 'Missing analysis runs');
  let findings = 0;
  for (const run of report.runs) {
    assert.equal(run.tool?.driver?.name, 'CodeQL', 'Expected a CodeQL report');
    assert.ok(Array.isArray(run.results), 'Missing analysis results');
    for (const invocation of run.invocations || []) {
      assert.notEqual(invocation.executionSuccessful, false, 'CodeQL execution failed');
      assert.ok(!(invocation.toolExecutionNotifications || [])
        .some(notification => notification.level === 'error'), 'CodeQL reported an execution error');
    }
    findings += run.results.length;
  }
  assert.equal(findings, 0, `CodeQL reported ${findings} finding(s); deployment blocked`);
}

module.exports = checkSarif;

if (require.main === module) {
  const files = process.argv.slice(2);
  assert.ok(files.length > 0, 'At least one SARIF report is required');
  for (const file of files) checkSarif(JSON.parse(readFileSync(file, 'utf8')));
  console.log(`CodeQL gate passed: no findings in ${files.length} report(s).`);
}
