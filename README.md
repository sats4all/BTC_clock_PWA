# BTC Clock Studio — Skin Edition

This is the skin-enabled continuation of BTC Clock PWA. The previously approved Original industrial/split-flap design remains the default and is preserved as the first selectable skin. Three restrained alternatives are included: Nixie Tube, Miami 80s, and Matrix.

## What changed
- Added a compact in-app skin selector in the header.
- Original remains the default; the selected skin is saved locally on the device.
- Nixie uses warm glass-tube-inspired numerals; Miami uses restrained cyan/magenta neon; Matrix uses phosphor-green typography.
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


Final Nixie balance: numeric segments retain the warm red-orange glass/filament core, darker edges, and restrained outer halo. Punctuation ($, comma, decimal point, colon) and the EH/s glyphs retain the same custom tube-like stroke construction but have no added glow/filter and no extra brightness.
