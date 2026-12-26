// Local regression only: never load a live build with a test project by accident.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const suites = [
  'kontakt', 'kontakt-slots', 'kontakt-routing', 'vital-preset', 'presets',
  'vendor-presets', 'transformed-presets', 'demo', 'compatibility',
  'version-compatibility-ui', 'arrangement-inspector', 'project-version',
  'track-height', 'panel-resize', 'timing-shortcuts', 'i18n-audio',
  'audio-events', 'note-window', 'theme', 'desktop',
];
const env = { ...process.env };
for (const key of ['WEB_URL', 'TEST_URL', 'SONG', 'SAMPLE_81', 'SAMPLE_82',
  'SYLENTH_SAMPLE', 'UVI_SAMPLE', 'NEXUS_DIR', 'OMNI_SAMPLE']) delete env[key];
fs.mkdirSync(path.join(root, 'logs'), { recursive: true });
const failed = [];
for (const suite of suites) {
  console.log(`\n--- ${suite} ---`);
  const result = spawnSync(process.execPath, [`scripts/test-${suite}.cjs`], {
    cwd: root, env, stdio: 'inherit', timeout: 120000,
  });
  if (result.error) console.error(result.error.message);
  if (result.status !== 0) failed.push(suite);
  console.log(`${result.status === 0 ? 'PASS' : 'FAIL'} suite: ${suite}`);
}
console.log(`${suites.length - failed.length}/${suites.length} suites passed`);
if (failed.length) {
  console.error('Failed:', failed.join(', '));
  process.exitCode = 1;
}
