# BTC Clock PWA — Release 19

## Customization Mode: constrained fixed-grid layout
- Bitcoin Price is permanently fixed in its original full-width position.
- Fear & Greed is permanently fixed in its original full-width position. Neither has a pin, jiggles, or accepts drag input.
- Portrait uses its original 2-column × 4-row grid. All five metric cards (including the tall Mempool Fee card) can move within the six available metric cells.
- Landscape uses its original 5-column × 2-row grid. The four small metric cards can rearrange within their four fixed slots. Mempool Fee remains fixed in its original tall 1×2 slot because the fixed Price panel occupies the other four cells in the top row; moving it elsewhere would require changing card dimensions or expanding the grid, both of which are explicitly avoided.
- The solver treats Price (and landscape Mempool) as reserved obstacles. It rejects every placement outside the fixed grid or overlapping a reserved/other card.
- No extra rows or free-form canvas are created. All cards snap to exact grid anchors.
- Live reflow is previewed while dragging; invalid previews revert on release. Pointer cancellation restores the starting layout.
- Portrait and landscape positions remain independently stored. Restore Default Layout clears only the current orientation.
- Undo Last Move remains available (up to 20 successful moves per orientation).
- Desktop background preference remains global across portrait and landscape.

## Validation
- JavaScript syntax checked with Node.js.
- Fixed-grid geometry and reserved regions checked for portrait and landscape.
- ZIP integrity checked after packaging.
- Real-device touch/browser interaction still requires user testing.
