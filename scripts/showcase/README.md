# SongScope showcase

Run from the repository root with the web build dependencies, Playwright Chromium headless shell, Inter Display and Noto Sans CJK SC. Fonts are not redistributed.

```sh
npm ci
npx playwright-core install --only-shell chromium
npm run build
node scripts/showcase/capture.cjs
node scripts/showcase/render.cjs
```

The first script opens the local app in isolated browser contexts, takes 2×/3× screenshots and verifies the synthetic MIDI download. It never scans for real projects. The piano roll, song overview and channel strips use the bundled read-only example; the arrangement and export scenes use the in-memory Blue Hour fixture. The Kontakt scene uses the synthetic routing fixture, not a claim about actual playback.

The second script typesets the 3:4 PNGs in `docs/images/` for the Chinese and English READMEs. It also writes a Chinese square series and landscape covers to the ignored `logs/showcase/bilibili/` directory. The source screenshots stay under `logs/showcase/shots/`. The frames are editorial crops, not an iOS or Android app. Review font fallback, clip boundaries, focus and caption values whenever changing the UI or fixtures.
