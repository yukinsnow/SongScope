# SongScope — Studio One / Fender Studio Pro Project Viewer

[简体中文](README.md) | **English**

**See what’s in a `.song` file without launching your DAW.** Check a track’s plug-ins, inspect individual notes or export MIDI from your own project. Files stay on your device.

[Open SongScope in your browser](https://songscope.response.run/) · [Desktop releases](https://github.com/yukinsnow/SongScope/releases) · [English and Chinese posters](docs/images/)

<p align="center">
<a href="docs/images/en-1-cover.png"><img src="docs/images/en-1-cover.png" width="32%" alt="A Studio One .song arrangement in SongScope on a phone"></a>
<a href="docs/images/en-2-piano.png"><img src="docs/images/en-2-piano.png" width="32%" alt="F2 piano roll: A4, MIDI 69, velocity 89"></a>
<a href="docs/images/en-3-overview.png"><img src="docs/images/en-3-overview.png" width="32%" alt="Example project: 15 tracks, 136 BPM and a 4/4 meter"></a>
</p>

<p align="center">
<a href="docs/images/en-4-mixer.png"><img src="docs/images/en-4-mixer.png" width="32%" alt="F3 channel strips with instruments, presets and insert effects"></a>
<a href="docs/images/en-5-kontakt.png"><img src="docs/images/en-5-kontakt.png" width="32%" alt="Kontakt slots matching the strings track, including Omni"></a>
<a href="docs/images/en-6-export.png"><img src="docs/images/en-6-export.png" width="32%" alt="Export two selected clips to MIDI, keeping their original positions"></a>
</p>

Click any image to enlarge it. Choose **Example project** to look around without a file. The example is read-only; export requires your own project. The images use the bundled example and synthetic projects. Kontakt matches are inferred from saved routing, not verified playback.

## Privacy & disclaimer

SongScope is an open-source, read-only viewer for Windows, macOS and Linux, also available as a web app on phones, tablets and computers. The source is licensed under MIT.

Projects you open and their data are processed offline on your device. They are **never uploaded in any form**. SongScope does not collect project contents or media paths, run plugins, or access referenced external audio. Initial website visits and app updates download application assets; offline availability depends on the browser retaining its cache. Open projects are not automatically saved to browser storage.

This is an unofficial project viewer and compatibility-copy exporter, not affiliated with PreSonus / Fender or their trademark owners. Third-party project formats are reverse-adapted: results may be incomplete or inaccurate. Refer to the original application and keep backups. SongScope does not overwrite your project.

## Language

The interface automatically uses Chinese when the system/browser's preferred language is Chinese (`zh-*`); otherwise it uses English. Project titles, track names, preset names and source paths remain unchanged.

## Homepage example

Select the smaller **Example project** button below **Open .song file** on the homepage to explore **夏夜绮想演示用** without choosing a local file. The overview, arrangement, piano roll and channels/plugins use curated display data extracted from an authorized project. The original `.song`, plugin states and external audio are not distributed; media references retain filenames only, not local machine paths.

Each instrument keeps its parsed result: Piano shows **Encrypted instrument cannot be read**, while Violin shows the saved instrument name **Violin**. Unrecognized presets also have an explicit status.

The example is **view-only: all MIDI and older-version project exports are disabled**. Opening your own `.song` restores the normal export features.

## Features

- Song overview: artwork, title, artist, genre, creator, tempo, meter, key and producer application. Studio One / Fender Studio Pro share one product label; saved software version (including build) and document format number are shown separately. Unknown versions are not guessed.
- Read-only arrangement with positioned MIDI and audio clips, zoom, scrolling and multi-selection.
- Piano roll: labeled semitone keys, MIDI pitches (middle C = C4 / 60), bar/beat grid, note names and click-to-inspect pitch, duration, velocity and position. Independent zoom, scrolling and full 128-key range. Trimmed notes respect the part window.
- Tempo and meter maps, change markers and bar lines that follow meter changes.
- Bottom mixer: instrument, inserts, sends and recognizable target effects; selecting a track focuses its channel.
- Kontakt rack: open **F3 → Inspect instrument slots** to see repeated or sparse slots, program numbers, MIDI input, output index and saved level/pan where supported. Track matches include Omni and are inferred, not proof of playback; explicit multi-channel routing is tested with synthetic project data. If the route is unknown, preview a channel manually. The filter is local to the track, resets on project load and never affects exports. [Evidence and limits](docs/kontakt-parser.md#slot-inspector-and-routing-060).
- **Song information → Unassigned racks** lists saved Kontakt instances without a confirmed track link. Same-name instances stay separate. Inspect readable slots without assigning a track by name.
- Saved preset names: Serum 2 metadata, VST2 program names and supported Kontakt saved instrument slots (Guzheng/Cello verified on a real project). Validated empty Kontakt racks show **No instrument loaded**; validated encrypted states without a name show **Encrypted instrument cannot be read**. Unknown states remain unrecognized. Older file-reference extraction is labeled separately.
- Audio clips show their saved position/duration and event name (or sample filename). Repeated samples stay separate, overlaps stack, click shows details and mixer **Audio sources** lists saved paths. Seconds-based positions/durations are converted independently using the tempo map; unknown units are not plotted, curved tempo uses a labeled step approximation. References do not establish file availability. **No audio export, playback, waveform rendering or external audio access.**
- MIDI export: selected clips, the open piano-roll clip or the arrangement. Single clips start at zero; multi-clip exports retain arrangement positions. Tempo and meter events are included. Continuous tempo curves currently use a clearly labeled step approximation.
- Mobile MIDI exports use system sharing when supported, otherwise download. Desktop exports use a save dialog. Audio sources are never added to MIDI export.

Preset coverage and evidence: [support matrix](docs/preset-support.md). Omnisphere names were verified in one real project's saved audio-transform state, displayed on its owning channel with an archived-state label. Vital, Sylenth1, StylusRMX and Falcon have readers for limited explicit formats, not all versions or real-host variants. Ten real Nexus instances remain unreadable. Further Kontakt decoding experiments recovered no additional encrypted names; see the [file-only follow-up](docs/kontakt-decode-followup.md).

## Older-version compatibility copies (experimental)

The overview has an **Export for an older version** panel for 8 / 7 / 6 sources targeting lower Studio One 7 / 6 / 5 versions. It checks source versions and supported state before export, lists changes, limitations or blockers, and generates a separate `.song`. Newer Pro EQ conversion to version 5 is unverified and blocks export rather than removing the plugin. The original project and saved generator metadata stay unchanged.

This is not a vendor-supported Save As and does not translate all new features. **Opening in the target DAW is not yet verified.** Existing embedded content and external source references are retained, not rendered or collected. Put the copy next to the original project and verify media, effects, routing and automation in the target application. Third-party plugin states remain unchanged; plugin version compatibility is not guaranteed.

See [conversion scope and evidence](docs/compatibility-export.md).

## Usage & shortcuts

1. Select **Example project**, or open/drop your own `.song` project.
2. Explore the overview, then switch to Arrangement.
3. Select tracks to inspect plugins and audio references. MIDI and compatibility exports are available for your own projects only, not the homepage example.
4. Optionally install the PWA using your browser's Add to Home Screen command.

| Key | Action |
| --- | --- |
| F1 | Toggle help |
| F2 | Toggle read-only MIDI inspector |
| F3 | Toggle bottom mixer |
| Esc | Close help |

F2 and F3 are mutually exclusive; opening either closes the other. The plugin rack has no MIDI export button.

Mac may require Fn. Text input, modifier combinations and key repeat do not trigger panel toggles. No project editing or MIDI import is exposed.

## Limitations

ZIP projects containing `Song/song.xml`, `Song/mediapool.xml` and `.musicx` are the main supported format. Older binary/encrypted projects, all Studio One / Fender Studio Pro versions, special event types, loops and MIDI controllers are not guaranteed. No automation, chord/lyric visualization, audio rendering or VST hosting. Large projects may exceed mobile memory. Desktop packages are not commercially signed or notarized.

## Development & packaging

The website/PWA works independently of the native shell. For a quick look at a project, just use the web app. Both builds share the local parser and Sodaterm-inspired Slate palette. Only uncolored tracks receive fallback swatches. Web development needs Node.js 20+ (22 recommended) and npm, not Rust.

```bash
npm ci
npm run dev            # browser development
npm run build          # web + PWA → dist/
npm run build:desktop  # frontend only → dist-desktop/, no PWA or galleries
```

Tauri 2 embeds the app assets and uses the existing system engine: WebView2 on Windows, WKWebView on macOS 13+, WebKitGTK 4.1 and GTK 3 on Linux. No browser is bundled. The Windows installer skips WebView2 installation. Desktop file dialogs pass only a basename and bytes to the viewer; export to a new name, never over an existing file. HTML drag-and-drop is preserved. Only the two credit links can open in the system browser.

For native development, install stable Rust and the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for your OS, then run the matching command:

```bash
npm start           # Tauri development window
npm run dist:win    # NSIS .exe
npm run dist:mac    # .dmg
npm run dist:linux  # .deb
```

Native outputs: `src-tauri/target/release/bundle/` (insert the target triple after `target/` when cross-compiling). [CI](.github/workflows/build.yml) targets Windows x64, Linux x64/ARM64, and macOS Intel/Apple Silicon. Manual builds produce artifacts; version tags attach installers to the matching GitHub Release.

After building both frontends, install the development-only test browser. Neither desktop nor web deployment includes Playwright or its Chromium shell. The default suite uses isolated browser contexts, local assets, synthetic fixtures and the curated example only.

```bash
npx playwright-core install --only-shell chromium
npm test
# With the native prerequisites:
cargo test --locked --manifest-path src-tauri/Cargo.toml
```

Tests cover bilingual UI, local-only project loading, audio references, MIDI exclusion, timing maps, MIDI round-trips, shortcuts and preset metadata. Private test project originals are not distributed. The homepage example contains only curated display data from a separately authorized demonstration project.

To regenerate an authorized example, build first, run the snapshot tool with the real application/worker, then build again to include the new snapshot. Do not inject a standalone reader into `about:blank`: it cannot locate the Kontakt worker.

```bash
npm run build
node scripts/make-demo.cjs /path/to/demo.song
npm run build
```

## Deployment & source layout

Cloudflare Pages project `songscope-web` is connected directly to public repository `yukinsnow/SongScope`. Pushing `main` triggers `npm run build`, output `dist/`, using Node 22. No manual dist uploads. The historical `songscope.pages.dev` direct-upload project is no longer updated.

- `src/App.tsx`: viewer and MIDI export UI; `src/i18n.ts`: UI translations and locale detection.
- `src/lib/song.ts`: ZIP/XML, media references and plugin routing.
- `src/lib/musicx.ts`, `timing.ts`, `presets.ts`, `midi.ts`: note decoding, tempo/meter, saved presets and MIDI export.
- `src/lib/demo.ts`, `src/data/`: preview-only example loader, display data and cover.
- `src-tauri/`, `src/desktop.ts`: native window and file bridge; `public/`: PWA and branding; `build/`: platform icons.
- `scripts/`, `fixtures/`: verification and synthetic samples.

## Credits & branding

**Github@Yukinsnow · Bilibili@純白**

SongScope uses selected handwritten-music logo 01. See [branding notes](docs/branding/selected.md) and [concept gallery](https://songscope.response.run/brand/round-3/). Other concepts are retained as design history, not active branding.

Kontakt saved-state parsing and encrypted-state labels are supported without launching Kontakt.

## License / 许可证

SongScope source code is licensed under the [MIT License](LICENSE). Third-party dependencies retain their own licenses. Demo music and example project content are provided for in-app viewing only; the MIT license does not grant rights to redistribute that musical content.

SongScope 源代码采用 MIT 许可证；第三方依赖遵循各自许可。示例音乐及示例工程内容仅供应用内查看，不属于 MIT 授权的音乐内容再分发范围。

### Resizable bottom panels / 底部面板高度

Drag the top divider of the MIDI or channel/plugin panel up or down. Each panel remembers its height while the app is open. Use arrow keys on the divider (Shift for larger steps), Home/End for limits, or double-click to reset. Touch dragging is supported.

拖动 MIDI 窗或通道/插件区顶部的分隔条即可调整高度，两者在本次打开应用期间分别记忆。分隔条支持方向键（Shift 加大步进）、Home/End 和双击复位，也支持触屏拖动。

### Vertical track zoom / 走带纵向缩放

The arrangement toolbar provides independent horizontal zoom and track height (36–180 px). MIDI and stacked audio lanes scale together. Reset height restores 72 px without changing MIDI timing or selection.

走带工具栏支持独立的横向缩放和轨道高度（36–180 像素）。MIDI 与分层音频同步调整显示高度；“重置高度”恢复为 72 像素，不改变 MIDI 时间或选择。
