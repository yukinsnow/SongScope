const assert = require('node:assert/strict');
const esbuild = require('esbuild');
const { rawRack, vst3 } = require('./kontakt-fixture.cjs');
const script = esbuild.buildSync({ entryPoints: ['src/lib/presets.ts'], bundle: true, write: false, format: 'cjs' }).outputFiles[0].text;
const mod = { exports: {} }; new Function('module', 'exports', script)(mod, mod.exports);
const read = (slots, opts) => mod.exports.extractPresetNames(vst3(rawRack(slots, opts)), 'Kontakt 8');
const first = { index: 0, channel: 1, output: 0, programs: [{ number: 5, name: 'Alto', gain: 0.5, pan: -0.5 }] };
const other = { index: 63, channel: 64, output: 2, programs: [{ number: 0, name: 'Alto', gain: 1, pan: 0 }] };
const bank = { index: 4, channel: 18, output: 1, programs: [
  { number: 0, name: '弦乐', gain: 1.5, pan: 0.25 }, { number: 127, name: 'Viola', gain: 0, pan: 1 }
] };
let checks = 0;
function check(fn) { fn(); checks++; }
const parsed = read([first, bank, other]);
check(() => assert.deepEqual(parsed.slots, [first, bank, other]));
check(() => assert.deepEqual(parsed.names, ['Alto', '弦乐', 'Viola', 'Alto']));
check(() => assert.equal(parsed.partial, false));
check(() => assert.equal(read([bank], { stride: 24 }).slots[0].channel, 18));
check(() => assert.equal(read([{ ...first, channel: 0 }]).slots[0].channel, 0));
for (const opts of [{ stride: 0 }, { stride: 26 }, { duplicateTable: true }]) {
  check(() => assert.equal(read([bank], opts).slots[0].channel, null));
}
check(() => assert.equal(read([{ ...first, channel: 65 }]).slots[0].channel, null));
for (const extra of [{ version: 98 }, { output: 65535 }]) {
  check(() => assert.equal(read([{ ...bank, ...extra }]).slots[0].output, null));
}
for (const extra of [{ version: 182 }, { noMix: true }, { pan: 1.5, gain: -1 }, { pan: NaN, gain: Infinity }]) {
  const result = read([{ ...first, programs: [{ name: 'Valid', ...extra }] }]);
  check(() => assert.deepEqual(result.slots[0].programs[0], { number: 0, name: 'Valid', gain: null, pan: null }));
}
for (const bad of [{ programs: [] }, { programs: [{ name: 'A' }, { name: 'B' }] },
  { programs: [{ name: 'Oops', number: 128 }] }, { programs: [{ name: 'Bad\0name' }] },
  { programs: [{ name: 'a'.repeat(181) }] }, { tail: Buffer.from([1]) }]) {
  const result = read([first, { ...bank, ...bad }, other]);
  check(() => { assert.equal(result.partial, true); assert.deepEqual(result.slots, [first, other]); assert.equal(result.empty, false); });
}
for (const mask of [0n, 3n]) check(() => {
  const bad = read([first], { bitmap: mask });
  assert.deepEqual(bad.names, []); assert.equal(bad.empty, false); assert.equal(bad.encrypted, false);
});
check(() => assert.equal(read([]).empty, true));
check(() => assert.equal(read([{ ...bank, programs: Array.from({ length: 128 }, (_, number) => ({ number, name: `P${number}` })) }]).slots[0].programs.length, 128));
console.log(`PASS: ${checks} Kontakt program, slot and mix checks`);
