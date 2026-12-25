BTC Clock PWA – Release 43

Verified shared skin color tokens for Fear & Greed and the desktop Background Blur slider.
Both controls now read the same body-level --skin-bar-track and --skin-marker-color tokens.
The previous menu lookup incorrectly attempted to read --fg-track/--fg-marker from .skin-menu,
although those variables were scoped locally to .fear-greed.

Service worker/cache token: btc-clock-pwa-2026-12-25-verified-shared-skin-colors-43
