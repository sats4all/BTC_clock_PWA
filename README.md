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


Mempool Fee layout update (2026-12-22): the fee panel now spans two card rows in portrait and the full price/metric height at the right in landscape. LOW/MEDIUM/HIGH labels sit to the left of their respective values. Values use mempool.space's precise recommended-fees endpoint and display two integer digits (minimum) plus two decimal places.


## Mempool Fee panel expansion (2026-12-22)

- The Mempool Fee card is extended vertically in both portrait and landscape layouts.
- LOW, MEDIUM, and HIGH labels are placed at the left of their respective rows; fee values are right-aligned.
- Fee values use the Mempool `/v1/fees/precise` endpoint and are rounded to two decimal places using decimal half-up formatting. Integer digits are not zero-padded (for example `3.25`, `23.50`); values below one retain the meaningful leading zero (for example `0.20`).
- The layout change is shared across skins; skin-specific colours, typography and effects are otherwise preserved.


Release correction 2026-12-22 (expanded Mempool Fee): corrected the legacy fixed-height selectors so they exclude `.mempool-cell`. The Mempool card now stretches across its two explicit grid rows in both portrait and landscape; ordinary metric cards retain their existing fixed heights. Cache version: btc-clock-pwa-2026-12-22-mempool-fee-expanded-05.


Release adjustment 2026-12-22 (Mempool alignment): moved the Mempool unit label to the bottom anchor so it aligns with the Next Halving bottom caption in portrait and landscape. Tightened the three fee rows slightly in portrait. Removed legacy landscape fee-unit top offsets that overrode the expanded panel's bottom positioning. Cache version: btc-clock-pwa-2026-12-22-mempool-fee-expanded-06.


Mempool row alignment refinement (2026-12-22, cache 07): LOW is vertically centered against the upper adjacent metric card, MEDIUM is centered in the inter-card gap, and HIGH is centered against the lower adjacent metric card. The same 25% / 50% / 75% anchor positions apply in portrait and landscape. The fee unit remains anchored at the bottom of the expanded panel.


Price width refinement (2026-12-22): reduced the shared Bitcoin price font size from 42px to 36px in both portrait and landscape. This reserves room for at least one additional integer digit (for example, $444,813.20) while keeping the same font size in both orientations. No other layout or skin styling was changed. Cache and asset query version advanced to price-width-10.


Mempool Fee spacing and typography correction (2026-12-22, cache 17): replaced the oversized fixed-width fee group with a compact intrinsic-width group centered inside the panel. This gives equal left/right outer margins and brings LOW/MEDIUM/HIGH closer to their corresponding values while retaining a shared label start and vertical centering against each value. Removed the fee-specific font-size overrides; fee digits now use the same responsive numeral sizing rules as the other metric panels in portrait and landscape. No other layout or skin styling was changed.


Mempool Fee layout correction (2026-12-22, cache 18): fixed the fee group container width so its absolutely positioned rows have a real containing width; labels and values now form one compact centered group with equal outer margins. Fee digits use the same font weight and letter spacing as the other metric numerals.

Mempool Fee spacing and numeral parity correction (2026-12-22, cache 19): replaced the oversized fixed-width/flexible-column arrangement with a content-sized, centered three-row grid. LOW/MEDIUM/HIGH share one label column and the values share one numeral column; the compact group is centered as a whole to preserve equal left/right panel margins. Fee digits now inherit the same character sizing and use the same 500 weight and letter spacing as the other metric numerals. Portrait and landscape use the same component rules. No other skins or panels were intentionally changed.

## Customization Mode (release 12)
- Select **CUSTOMIZE** in the header to enter layout editing on desktop or mobile.
- Drag a panel to reposition it. A drop is accepted only when the complete panel remains inside the clock frame and does not overlap another panel; panel dimensions are not changed.
- Portrait and landscape positions are stored independently on the device in local storage.
- **DEFAULT LAYOUT** clears the saved positions for the current orientation only. **DONE** exits editing.
- **DESKTOP BACKGROUND** toggles the ambient desktop skin backgrounds. The backgrounds remain desktop-only.


## Customization Mode update (release 13)
- Removed the in-flow customization toolbar so editing controls do not change the dashboard layout.
- A small pin control appears on movable panels in edit mode; activating a pin toggles editing for all panels.
- The skin selector is now a compact overlay menu. It contains the skin choices, a desktop-background toggle, a current-orientation-only standard-layout reset, and an exit-editing action.
- Desktop background preference is shared by portrait and landscape and remains desktop-only.
- Jiggle motion is slightly more pronounced.
- Portrait and landscape layout maps remain independent.
- Drops are still accepted only when fully inside the clock shell and not overlapping another panel; rejected drops return to their previous position.
- Cache version: btc-clock-pwa-2026-12-25-customization-13.


## Release 14 — customization refinement

- Restored the original two-row header hierarchy: Bitcoin Clock branding at upper left, skin selector at upper right, and Live Network status aligned left below the branding.
- Replaced the previous pin glyph with a side-profile pushpin control.
- Dragging a panel onto another panel now swaps their positions, moving the target panel into the dragged panel’s previous slot, while preserving both panel dimensions.
- All customization menu labels and accessibility descriptions are in English.
- Service worker cache version: `btc-clock-pwa-2026-12-25-customization-14`.


## Release 15 – live layout editing
- Updated asset/cache version to `btc-clock-pwa-2026-12-25-customization-15`.
- Layout editing is toggled by tapping the angled outline pushpin; tap again to exit.
- Removed the in-menu Done control.
- During dragging, an overlapping same-size panel previews a live position swap. A larger panel can preview two smaller panels moving into its vacated footprint when their measured dimensions fit.
- The layout remains independently stored for portrait and landscape; desktop background preference remains shared.


Release 16 (2026-12-25): Pushpin controls are visible on all movable panels in normal mode and activate/deactivate Customization Mode. In the Original skin, the full skin selector text and dropdown chevron use the same amber-yellow as the numerals. Service-worker and asset cache version: btc-clock-pwa-2026-12-25-pin-16.
