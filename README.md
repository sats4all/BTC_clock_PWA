BTC Clock PWA – Release 59

Maintenance release based on Release 58.

Change: the MENU dropdown now stays open after skin selection and after Background ON/OFF changes. Background Blur can be adjusted repeatedly while the menu remains open. The menu closes only when the user clicks outside it, presses Escape, or selects Restore Default. The brief switch-thumb feedback animation remains, but no longer closes the menu.

All unrelated layout, skins, visual styling, data handling, and Customization Mode behavior are preserved.

Service worker/cache version: btc-clock-pwa-2026-12-25-auto-update-59


Change: the app now checks for a deployed service-worker update every 60 seconds while visible, and also when returning to the tab, regaining focus, or coming back online. When the new worker is installed and takes control, the existing controllerchange handler reloads the app automatically. No manual refresh should be needed; normal deployment/CDN propagation can still add a short delay.
