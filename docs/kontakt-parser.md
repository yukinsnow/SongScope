# Kontakt saved-state inspection

SongScope reads project bytes locally. It never loads Kontakt, accesses external
sample libraries, or reads activation/installation data.

## Display rules

- Prefer actual names in occupied saved instrument/program slots, not BANK/Rack names.
- Fall back to typed instrument/snapshot references in the supported path table.
- If there is no recovered name and a validated EncryptionItem enables XOR on
  its associated subtree, display “加密音源无法读取” / “Encrypted instrument cannot be read”.
- Missing, malformed or unsupported data remains unidentified. A decompression
  failure alone is not evidence of encryption. Empty instances are not encrypted.

## Supported structures

Validated VST3 Comp/Cont chunks → size-delimited `hsin` → DSIN 115 subtrees,
DSIN 116 encryption flags, and DSIN 109 single-item Kontakt dictionaries.
Readable subtrees support FastLZ levels 1 and 2 with strict input/output bounds.
For names, follow BANK `0x03` → occupied SLOT_LIST `0x37` →
PROGRAM_CONTAINER `0x29` → PROGRAM_LIST `0x36` → program's public name.
BANK's own name (often `New (default)`) is deliberately ignored.
Fallback references use top-level FILENAME_LIST_EX `0x4b`, version 3, typed
path segments and exact end-of-table validation. Script text is not scanned
for names inside recognized NI containers. Unknown table grammars are skipped.
The DSIN109 trailing word varies between genuine states: it must not be
required to equal `0x8565620d`.

Large NI decoding runs in a dedicated worker with an 8-second deadline.
Limits: 32 MiB input/individual inflation, 64 MiB cumulative inflation, 32
nesting levels, bounded frame/stack/path record counts. A private transferred
copy protects the original archive bytes. Unknown non-NI states only use the
legacy compatibility scanner on the UI thread up to 256 KiB.

## Slot inspector and routing (0.6.0)

**F3 → Kontakt → Inspect instrument slots**. The display is read-only. A slot
is identified by its occupied position, not by the instrument name. Repeated
names and gaps are preserved. The compact track summary shows at most two
matched slots plus a count. The inspector can show the whole saved rack. When
a slot has multiple programs, expand the list to see each PC number and name;
no program is identified as currently playing. The old `presetNames` summary
is capped at 64 entries and is not a routing key.

- A program list has a 16-bit count (1..128), then a 16-bit MIDI program
  change (0..127) before **each** structured program. Duplicate PC numbers,
  corrupt fields or trailing bytes invalidate that slot. Recovery across slots
  requires validated container boundaries and the expected occupancy count.
  An unsupported bank does not count as empty. With multiple banks only the
  first readable rack is shown, explicitly marked incomplete; other banks are
  not combined. Opaque or incomplete states never yield a confident match.
- MIDI comes from 64 fixed records in the bank's slot table (24/28 bytes each).
  Zero is Omni; 1..64 indicate A1..D16. Missing/invalid data displays as `—`,
  never as Omni. Output is the **zero-based Kontakt output index** in the
  measured v81 container (18 private bytes), not the DAW mixer or a stereo pair.
  Level (`6 * log2(gain)` dB, zero = minus infinity) and pan belong to the
  program header (v181 only). Unknown layouts keep names without inventing mix
  values. This is not post-fader audio, a live reading or an instrument render.
- A track's channel UID locates its own `MusicTrackChannel`. Only an unambiguous
  `destination` pointing to the synth's device UID can produce automatic MIDI
  matches. A return-only link can show the rack, but a friendly name is not an
  instance identifier. Archived transforms never claim current routing.
- **Song information → Unassigned racks** lists Kontakt instances in the synth
  folder without a confirmed track link. This list preserves instance identity,
  not the deduplicated plugin catalogue. A saved instance does not prove that
  it is active. Neither orphaned ZIP entries nor archived transforms are added.
- The inspected `.song` samples have `.../MusicInput00` (input port, **not**
  channel 1). When every slot is Omni, all listen on every channel. Otherwise
  missing/contradictory channel data is left unassigned. For explicit fields,
  matches are **inferred** from channel + port and include Omni, not proof of
  playback, key range, scripts or runtime program selection. Manual filtering
  is per track, in memory; Auto restores the saved view. It changes neither
  the shared plugin model, source ZIP, MIDI export nor compatibility copies.
- Provisional schema coverage only: `midiChannel` / `outputChannel` (1..16 or
  A1..D16), `midiChannelIndex` / `outputChannelIndex` (0..15) on the track
  channel or its direct destination. Ports use `MusicInput00..03`, explicit
  A..D or a zero-based `midiPortIndex`. Numeric conventions and nondefault
  port routing still need an actual multi-channel Studio One save with known
  assignments. Track order, MIDI input/record settings, audio mixer returns,
  display names and arbitrary nested text are never used as channel numbers.

### Evidence and scope

The encoder-free TypeScript reader uses the existing bounded Worker. No Rust
library, third-party parser code, library assets or installer dependency is
included. Format references: KONTRA [session model](https://github.com/DerpcatMusic/KONTRA/blob/639f50c37750146386108bd75eb581517412a7c0/crates/format/kontakt/src/session.rs#L160-L192),
[program lists](https://github.com/DerpcatMusic/KONTRA/blob/639f50c37750146386108bd75eb581517412a7c0/crates/format/kontakt/src/multi.rs#L823-L860),
[Kontakt 8 three-slot checks](https://github.com/DerpcatMusic/KONTRA/blob/639f50c37750146386108bd75eb581517412a7c0/crates/format/kontakt/tests/kontakt.rs#L217-L237).
The upstream empty-instrument `.nkm` was checked in memory, not distributed:
Omni/A3/B2, output indices 0/1/0, -6/0/+3.5 dB, L50/center/R25. This validates
Kontakt metadata, not Studio One's routing. Local clear host states for guzheng,
cello and an empty rack retained their previous results. Nonzero PC and shared
multi-channel routing use synthetic `.song` and VST3 fixtures only.

In three additional local `.song` files, the application kept track-linked
empty and encrypted racks separate from two instances with no track link
(one readable slot, one encrypted state). No explicit track channel was
found. The synthetic UI test checks two unlinked instances with the same
plugin name, 20 tracks, and the per-track filter in Chinese and English at
390 and 1280 pixels. No real project files are part of this test suite.

## Verification

```sh
node scripts/test-kontakt.cjs
node scripts/test-kontakt-slots.cjs
npm run build
xvfb-run -a npx electron --no-sandbox scripts/test-kontakt-routing.cjs
# Optional private six-instance project; never commit the project as a fixture:
SONG=/path/to/comparison.song node scripts/test-kontakt.cjs
SONG=/path/to/comparison.song xvfb-run -a npx electron --no-sandbox scripts/test-kontakt-ui.cjs
```

The private comparison includes empty, guzheng and cello readable states and
three opaque states. Tests verify saved program names, flag-based labels,
locale handling, UI rendering, worker operation, no local-build network traffic,
and malformed/orphaned/truncated state rejection. The UI check expects this
particular comparison's six Kontakt instances and 34 MIDI parts.

## Encryption research (not a shipping decryptor)

An independent local investigation found [libnki](https://github.com/ekphore/libnki):
its `src/protection/authorization.cpp` names the fifth EncryptionItem byte
`xor_enabled`; `src/protection/keys.cpp` applies a product-derived 64 KiB XOR
stream before FastLZ. Observed ciphertext has the exact 65,536-byte period.
The public LCG reconstructs the base table, but the base table alone does not
decode the opaque samples; matching product-derived AES stream inputs are
still missing. Clear product IDs and a 16-bit stream-prefix check in the saved
state are not enough to recover the full stream and are not instrument names.
No new encrypted instrument identity has been recovered. This source was a
research reference; no libnki implementation or key material is shipped.
