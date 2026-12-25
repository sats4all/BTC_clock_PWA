# BTC Clock PWA — Release 18

## Customization Mode: grid-based live reflow
- Separate persistent grid layouts for portrait and landscape.
- The six dashboard cards use the existing responsive grid geometry; card dimensions are never changed.
- Dragging snaps to valid grid anchors. A deterministic backtracking placement solver keeps the dragged card fixed at the candidate slot and moves colliding cards into the nearest available valid slots.
- Reflow previews while the pointer/finger is still down. Invalid placements are visibly indicated and revert on release.
- Pointer cancellation restores the pre-drag layout.
- Fear & Greed remains independently movable on its own 8px snap lane because it is a full-width strip outside the dashboard card grid.
- Undo Last Move restores the previous successful placement (up to 20 moves per orientation).
- Restore Default Layout clears only the current orientation's saved positions.
- Desktop background preference remains global across both orientations.

## Validation
- JavaScript syntax checked with Node.js.
- ZIP integrity checked after packaging.
- Grid solver behavior checked with representative portrait and landscape card-shape combinations; real-device drag interaction still requires browser testing.
