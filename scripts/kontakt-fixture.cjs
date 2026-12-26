// Authored metadata only. No plugin files, commercial presets, scripts or audio.
const b = (...parts) => Buffer.concat(parts), zero = Buffer.alloc(0);
function int(x, size = 4) {
  const buf = Buffer.alloc(size);
  if (size === 8) buf.writeBigUInt64LE(BigInt(x)); else buf.writeUIntLE(x, 0, size);
  return buf;
}
const chunk = (id, payload) => b(int(id, 2), int(payload.length), payload);
const sized = payload => b(int(payload.length + 8, 8), payload);
const structure = (version, kids, pub = zero, priv = zero) =>
  b(int(1, 1), int(version, 2), int(priv.length), priv, int(pub.length), pub, int(kids.length), kids);
function program({ number = 0, name, gain = 1, pan = 0, version = 181, noMix = false }) {
  const mix = Buffer.alloc(21);
  mix.writeFloatLE(gain, 9); mix.writeFloatLE(pan, 13); mix.writeFloatLE(1, 17);
  return b(int(number, 2), structure(version, zero,
    b(int(name.length), Buffer.from(name, 'utf16le'), noMix ? zero : mix)));
}
function rawRack(slots, { stride = 28, duplicateTable = false, extra = zero, bitmap } = {}) {
  const table = Buffer.alloc(stride * 64);
  let mask = 0n;
  const blocks = slots.map(({ index, channel = 0, output = 0, programs, tail = zero, version = 81 }) => {
    mask |= 1n << BigInt(index);
    if (stride) table.writeUInt16LE(channel, index * stride);
    const priv = Buffer.alloc(18); priv.writeUInt16LE(output, 14);
    const list = chunk(0x36, b(int(programs.length, 2), ...programs.map(program), tail));
    return chunk(0x29, structure(version, list, zero, priv));
  });
  const slotList = chunk(0x37, b(int(bitmap ?? mask, 8), ...blocks));
  const bank = chunk(3, structure(119, b(slotList, stride ? chunk(0x48, table) : zero,
    duplicateTable ? chunk(0x48, table) : zero, extra)));
  const dict = b(int(1), int(1), int(1), int(bank.length), int(0), bank, int(0), int(0));
  const base = sized(b(Buffer.from('DSIN'), int(1), int(1), int(1)));
  const item = sized(b(Buffer.from('DSIN'), int(109), int(1), base, dict));
  return sized(b(int(1), Buffer.from('hsin'), int(1), Buffer.alloc(20), item, int(1), int(0)));
}
function vst3(data) {
  return b(Buffer.from('VST3'), int(1), Buffer.from('0'.repeat(32)), int(48 + data.length, 8), data,
    Buffer.from('List'), int(1), Buffer.from('Comp'), int(48, 8), int(data.length, 8));
}
module.exports = { rawRack, vst3 };
