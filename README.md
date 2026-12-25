BTC Clock PWA – Release 51

Fix: Background Blur value label now receives the calculated thumb position from the shared `.background-blur-control` parent. Previously JavaScript wrote `--blur-thumb-x` to the range input itself, while the value label is its sibling, so the label could not inherit the value and stayed at the 50% fallback. The label now tracks the vertical thumb precisely, including one- and two-digit values.

All existing skin colours, Background ON/OFF styling and behavior, slider dimensions, layout rules, and the Mempool landscape pin restriction are preserved.

Service worker/cache version: btc-clock-pwa-2026-12-25-blur-thumb-label-alignment-51


Release 52: dropdown Background switch labels/track use the per-skin menu border color in both states; OFF thumb uses border color without glow, ON thumb retains per-skin menu text color and glow. Background Blur value is positioned directly on its own element at the computed slider-thumb center. Cache version: btc-clock-pwa-2026-12-25-menu-switch-and-blur-thumb-52.
