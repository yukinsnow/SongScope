# Hosting and release operations

## Production

- URL: https://songscope.response.run
- Cloudflare Pages project: `songscope-web`
- Source provider: native GitHub integration, `yukinsnow/SongScope` (public, MIT), production branch `main`
- Build command: `npm run build`; output directory: `dist`; repository root
- Build environment: `NODE_VERSION=22`; no native toolchain required
- DNS: proxied `songscope.response.run` CNAME to `songscope-web.pages.dev`
- The first deployment was seeded from the connected Git repository via the Pages deployment API; no dist/assets were uploaded from the host.
- Main pushes automatically trigger native repository builds. Verified deployment `dd3d4361-a7b2-4233-8a10-dbf2fde39efe`: trigger `github:push`, main commit `555bebf2f10bc257c8752a20b26140565b1465aa`, all clone/build/deploy stages succeeded.
- Legacy direct-upload `songscope.pages.dev` is archival and is not the current production site. Do not upload a second copy of production there.

## Browser checks

Use `npm ci`, `npx playwright-core install --only-shell chromium`, `npm run build`, `npm run build:desktop`, and `npm test` for the isolated, offline suite. Only the following explicit site checks contact the deployment:

```bash
WEB_URL=https://songscope.response.run node scripts/test-timing-shortcuts.cjs
WEB_URL=https://songscope.response.run node scripts/test-presets.cjs
```

These live checks use synthetic timing/preset cases. Do not use private projects in live checks.

## Desktop release

The Tauri 2 desktop app embeds `dist-desktop/`, not `dist/` or the hosted website. The OS supplies WebView2, WKWebView or WebKitGTK 4.1. Windows `webviewInstallMode: skip` is deliberate. `npm run dist:win`, `dist:mac` and `dist:linux` build the current host architecture. On Ubuntu install `libwebkit2gtk-4.1-dev libgtk-3-dev librsvg2-dev libssl-dev build-essential pkg-config` plus Rust stable. For headless GTK checks on Xvfb without a GPU, try `WEBKIT_DISABLE_DMABUF_RENDERER=1 LIBGL_ALWAYS_SOFTWARE=1` for the test process only.

The manual/tag workflow verifies the two frontends and runs the offline regression suite before packaging. Update `package.json`, `package-lock.json`, `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock` together. CI writes `src-tauri/target/<triple>/release/bundle/` for Windows x64 (NSIS), Linux x64/ARM64 (Debian) and macOS Intel/Apple Silicon (DMG). Keep a matching GitHub Release for `v<version>`: only a tag run uploads installers to it, after all five builds succeed. A branch push alone never creates a desktop release.

Do not store credentials in this file, the repository, or public assets. The Cloudflare Git integration holds its own GitHub authorization; desktop CI uses the built-in repository token.
