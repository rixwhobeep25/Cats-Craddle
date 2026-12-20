# Cat's Cradle: the digital string game

A playable string game in plain HTML, CSS and JavaScript. No build step, no runtime dependencies.

## Run
Serve `www/` over HTTP (service workers need it): `cd www && python3 -m http.server 8080`, then open `http://localhost:8080`.
`www/index.html` also opens directly from disk, without offline support.

## Test
`npm test` (or `node tests/engine.test.js`). Covers the engine only: pattern replay, signatures, drag/hook/release rules,
undo/redo, and a 20,000-operation fuzz run. There is no UI test.

## Icons
`python3 tools/make_icons.py` regenerates everything in `www/icons/` with Pillow.

## Install as a PWA
Host `www/` over HTTPS, open it on the phone, then use Add to Home Screen (iOS Safari: Share, then Add to Home Screen).
The service worker caches the app for offline play. **Bump `V` in `www/sw.js` after every change**, or installed copies keep the old files.

## Share it: downloads for PC, Android and iPhone
1. Create a GitHub repository and push this folder to it (branch `main`).
2. **Website + phone install:** in the repo, Settings > Pages > Source: GitHub Actions. Every push then publishes `www/` to a link you can share.
   On iPhone: open the link in Safari, Share, Add to Home Screen. On Android: Chrome menu, Install app. It then runs offline.
3. **Downloadable files:** run `git tag v1.0.0 && git push --tags`. GitHub Actions builds an Android APK, a Windows installer (.exe),
   a macOS .dmg and a Linux AppImage and attaches them to a Release page. Share that page's link.
4. **iPhone/iPad file install is not possible without Apple's paid Developer Program** (TestFlight or App Store). Until then, use the website route above.

Builds are unsigned: Windows shows a SmartScreen warning, macOS asks you to open via right-click, and the Android APK is a debug build that
needs "install unknown apps". The workflows have not been run yet, so expect to fix small things on the first build.
Local builds: `npm install`, then `npm run desktop` (try it), `npm run dist:desktop` (installer for your OS), or the Capacitor steps above.

## Package with Capacitor (on your machine)
```
npm install
npx cap add android
npx cap add ios        # macOS + Xcode only
npx cap sync
npx cap open android   # or: npx cap open ios
```
Change `appId` in `capacitor.config.json` first. Capacitor versions in `package.json` were not checked against current releases.
Under Capacitor the game uses `@capacitor/haptics`; in browsers it uses `navigator.vibrate` (not available on iOS Safari).
`www/js/core.js` is the tested source of the engine; `www/index.html` contains an inlined copy, so re-inline after editing it.

## Modes and levels
- **Free play:** sandbox; names a library figure if you happen to make one.
- **Levels 1 to 12:** generated deterministically, solvable by construction. Par is the true shortest solution (found by search).
  Stars: par = 3, par+2 = 2, otherwise 1; each hint used costs a star (never below 1). Level n+1 unlocks when n is solved.
- **Library (approximations):** the three placeholder figures as challenges.
- **Timer** (optional, per-level best times), **Hint** (highlights the next move), **Strict** (strands block fingers instead of hooking).
- **Players: 2** (hot-seat): top fingers are Player 1, bottom fingers Player 2; each move passes the turn, and whoever makes the matching move wins.

## Known limits
- The string is a topological model (wraps around four fingertips) with a visual sag curve. It is not a knot or rope simulator.
- The three figures (Opening A, Cat's Cradle, Soldier's Bed) are placeholder encodings, **not** verified real figures.
  Real figures use ten fingers per player with finger-level over/under, which this model does not represent yet.
- Not built yet: drawn hands, tutorial, achievements, sound, camera tracking.
- Not tested on any real device or browser. Run the checklist below.

## Manual device checklist
Android Chrome, Samsung Internet, iPhone Safari, iPad Safari, desktop Chrome/Edge/Firefox:
- [ ] Two simultaneous touches move two different fingers
- [ ] Fast flicks never tear or lose the string
- [ ] No page scroll, pull-to-refresh or pinch-zoom during play
- [ ] Portrait and landscape both lay out; rotating mid-game keeps state
- [ ] Notch / Dynamic Island / cutout does not cover the controls
- [ ] Add to Home Screen launches standalone with no browser bars
- [ ] Airplane mode after install: still launches and plays
- [ ] Close and reopen: progress and unlocks persist
- [ ] Haptics on Android and under Capacitor; nothing breaks on iOS Safari
- [ ] No camera permission is ever requested
