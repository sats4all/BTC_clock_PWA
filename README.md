# Bitcoin Clock PWA — V10

V10 is built on the working V6 layout baseline and the V7 visual prototype. It remains in the existing `bitcoin-clock` GitHub Pages repository and keeps the existing public URL.

## V10 changes
- BTC/USD last-trade price now uses Kraken's public Spot WebSocket ticker (`XBT/USD`) for event-driven live updates, rather than relying on a 15-second polling interval as the primary feed.
- The displayed price refresh timestamp changes when a ticker message arrives. The price itself is shown to two decimals, so it may remain visually unchanged when the market moves by less than one cent.
- A 15-second mempool.space REST fallback is retained when the Kraken ticker has not delivered a message for 45 seconds.
- Network metrics continue to use mempool.space. Network data refreshes every 60 seconds; last-block age updates every second.
- Last-block age is now a separate display tile in the data grid.
- Display recesses and split-flap segments have stronger but restrained depth, highlights and shadows.
- Fasteners use a subtle five-sided industrial head; metal patina/rust accents are slightly stronger.
- Existing amber/retro industrial direction is retained; no red/green market arrows or gaming effects are added.
- Service-worker cache key is updated to `bitcoin-clock-v8-kraken-depth`.

## Data sources
- Live BTC/USD ticker: Kraken public Spot WebSocket API, `wss://ws.kraken.com`, ticker pair `XBT/USD`.
- Fallback BTC/USD price and network data: public mempool.space API.

## Publish
Upload the seven files in this ZIP directly to the root of the existing `bitcoin-clock` repository, replacing files with matching names. Do not create a new repository. GitHub Pages URL remains `https://sats4all.github.io/bitcoin-clock/`.

## Testing note
The source files and package can be statically checked before upload. A real iPhone Home Screen PWA test and live Kraken connection test must be completed after publication on the user's device.


## V10 changes
- Keeps the V8 Kraken Spot WebSocket ticker and mempool.space fallback unchanged.
- Restores the small round, aged machine screws from V7.
- Returns to a thinner, clearer split-flap hinge line while retaining restrained tile depth.
- Reorganizes the portrait dashboard into two columns: Block Height and Time Since Last Block on the left; Next Halving, Network Hashrate and Mempool Fee stacked on the right.
- Keeps Sats per USD at the bottom and retains the existing PWA layout/safe-area behavior.


## V11 layout update
- Portrait: block information remains grouped in the left column (Block Height, then Time Since Last Block); network metrics remain grouped in the right column (Next Halving, Network Hashrate, Mempool Fee).
- Landscape: all five cards appear in one horizontal row, ordered Block Height, Time Since Last Block, Next Halving, Network Hashrate, Mempool Fee.
- Kraken WebSocket ticker and existing visual styling are retained.
