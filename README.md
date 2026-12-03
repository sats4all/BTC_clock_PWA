# BTC Clock PWA — December 2026 update

This package updates the existing BTC Clock PWA. It preserves the approved industrial/split-flap visual style, Kraken Spot live ticker, mempool.space network data, PWA assets, and service-worker update behavior.

## Dashboard changes
- Removed the Sats per USD display.
- Removed the network refresh timestamp from the lower-left footer area; the live ticker timestamp remains beneath the BTC price.
- Portrait layout: left column contains Block Height, Time Since Last Block, and Next Halving. Right column contains Mempool Fee and Network Hashrate.
- Landscape layout: five cards appear in this order: Block Height, Time Since Last Block, Next Halving, Mempool Fee, Network Hashrate.
- Mempool Fee now displays three mempool.space recommended fee estimates: LOW (`economyFee`), MEDIUM (`halfHourFee`), and HIGH (`fastestFee`), all in sat/vB.
- Existing card dimensions and overall visual styling are retained.

## Data sources
- BTC/USD live ticker: Kraken public Spot WebSocket API, `wss://ws.kraken.com`, ticker pair `XBT/USD`.
- Network metrics and recommended transaction fees: public mempool.space API.

## Publish
Upload the files in this ZIP to the root of the existing `sats4all/BTC_clock_PWA` repository, replacing files with matching names. Keep the GitHub Pages source on branch `main`, folder `/(root)`.

GitHub Pages URL: `https://sats4all.github.io/BTC_clock_PWA/`

## Verification
Static checks can confirm file structure, JavaScript syntax, element IDs, and archive integrity. After publication, verify the live app in both portrait and landscape, including the installed iPhone Home Screen PWA. Confirm the three fee values populate from the API and that the installed app receives the updated service worker.
