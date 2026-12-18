# BTC Clock PWA — Skin Edition

This is the skin-enabled BTC Clock PWA. The previously approved Original industrial/split-flap design remains the default and is preserved as the first selectable skin. Three restrained alternatives are included: Nixie Tube, Miami 80s, and Matrix.

## What changed
- Added a compact in-app skin selector in the header.
- Original remains the default; the selected skin is saved locally on the device.
- Nixie uses warm red-orange filament segments for digits, currency/punctuation and EH/s unit glyphs; Miami uses restrained cyan/magenta neon; Matrix uses phosphor-green segmented numerals.
- The existing data layout, calculations, Kraken Spot WebSocket, mempool.space data, portrait/landscape structure, and PWA assets are retained.

## Data sources
- BTC/USD: Kraken public Spot WebSocket (`wss://ws.kraken.com`, `XBT/USD`).
- Network metrics and fee estimates: public mempool.space API.

## Publish
Upload the files in this ZIP to the root of `sats4all/BTC_clock_PWA`, replacing matching files. Keep GitHub Pages on branch `main`, folder `/(root)`.

GitHub Pages: https://sats4all.github.io/BTC_clock_PWA/

## Verification status
The package is checked for archive integrity, expected files, JavaScript syntax, manifest JSON, and preservation of existing application element IDs. It has not been published or tested on the user's iPhone. Verify the four skins in portrait and landscape after deployment.


Matrix skin update: slanted, clipped seven-segment LED geometry based on the supplied green display reference. Active segments remain sharp; glow stays outside the segment edges. Matrix punctuation and metadata use a lighter phosphor-green secondary accent.


Studio refinement: the header now places the skin selector at the upper right and the Live Network indicator on a second row at the left. Nixie inactive segments are slightly brighter and active filaments thicker; Matrix segments are thicker while retaining their slanted geometry. Secondary punctuation and units remain crisp without glow blur. The five lower data panels share one numeral scale.


Header refinement: the skin selector keeps its original alignment with the brand, but its focus highlight is now drawn inside the control rather than outside it. This prevents the active-state ring from overlapping the top-right screw or crowding the SKIN label.


## Typography correction (2026-12-04)
- Restored the shared, original text typography for punctuation, currency symbols, time separators, and units across all skins.
- Removed custom SVG replacements for $, comma, decimal point, colon, and EH/s.
- Kept the Nixie glass/filament treatment exclusively on numeric seven-segment digits.
- Kept Original, Miami, and Matrix typography unchanged from the approved pre-SVG baseline.


## Nixie typography correction (2026-12-04)
- Consolidated Nixie-specific CSS into one authoritative section; removed earlier competing Nixie selector rules.
- Added segmented Nixie glyphs for `$`, comma, decimal point, slash, and `E`, `H`, `s`; the time colon is rendered as two matching filament dots.
- Active filaments are crisp red-orange with restrained edge glow; inactive neighbouring segments remain faint. No separate text glow is applied to punctuation or unit glyphs.
- Original split-flap behavior and the Miami/Matrix skin rules are preserved.


## Visual colour alignment (2026-12-18)
- Original: the Bitcoin Price panel and all five metric panels share the same frame colour (#74583b).
- Original: all five metric panels use the Mempool Fee interior background; Bitcoin Price retains its darker original background.
- Original skin selector frame matches the shared panel frame.
- Nixie Tube and Matrix skin selector frames match their respective panel frames.
- Miami 80s styling is unchanged.
- Service-worker cache name and CSS/JS asset query versions were advanced together for this release.

## Mandatory release rule for every app/PWA
Whenever any cached app asset changes (HTML, CSS, JavaScript, images, manifest, or other shell resources), advance the service-worker cache version and the relevant asset URL version identifiers together. Verify the new worker installs, activates, claims clients, removes obsolete caches, and causes the latest assets to load. This is a release requirement for every app, not an optional BTC Clock-specific step.
