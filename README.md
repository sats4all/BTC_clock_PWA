# BTC Clock PWA — Release 21

- Strict CSS Grid placement for movable metric cards; stored positions are grid coordinates, not pixel translations.
- Every candidate placement is checked against grid bounds, fixed Bitcoin Price anchor, fixed landscape Mempool anchor, and all other card footprints.
- Invalid or out-of-bounds drops are rejected and return to the last valid layout.
- Portrait and landscape layouts remain independently stored.
- Legacy v1 pixel-translated saved layouts are not reused; release 21 starts from the approved baseline to prevent off-grid carry-over.
- Bitcoin Price and Fear & Greed remain fixed. Mempool remains fixed in landscape; all five metric cards are movable in portrait.
- Service worker and asset query cache version: btc-clock-pwa-2026-12-25-grid-guard-21.
