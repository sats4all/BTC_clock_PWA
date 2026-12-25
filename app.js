const API = "https://mempool.space/api";
const KRAKEN_WS = "wss://ws.kraken.com";
const HALVING_INTERVAL = 210000;
const EXPECTED_BLOCK_SECONDS = 600;
const FEAR_GREED_API = "https://api.alternative.me/fng/?limit=1&format=json";
const $ = id => document.getElementById(id);

function fmtInt(n) {
  return Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
}
function fmtPrice(n) {
  return Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function fmtFee(n) {
  const value = Number(n);
  if (!Number.isFinite(value) || value < 0) return "N/A";
  // Decimal half-up rounding to two places, without relying on toFixed's
  // binary floating-point tie behaviour. Do not pad the integer part.
  const cents = Math.floor(value * 100 + 0.50000001);
  const whole = Math.floor(cents / 100);
  const fraction = String(cents % 100).padStart(2, "0");
  return `${whole}.${fraction}`;
}
function fmtAgeClock(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "--:--:--";
  const s = Math.floor(seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return `${String(Math.min(h, 99)).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}
async function getJSON(path) {
  const response = await fetch(`${API}${path}`, { cache: "no-store" });
  if (!response.ok) throw new Error(`API ${response.status}`);
  return response.json();
}

async function getBlocksWithServerTime() {
  const requestStartedAt = Date.now();
  const response = await fetch(`${API}/blocks`, { cache: "no-store" });
  const responseReceivedAt = Date.now();
  if (!response.ok) throw new Error(`API ${response.status}`);

  // Use mempool.space's HTTP Date header to compensate for differences
  // between device clocks. The midpoint reduces network-latency bias.
  const serverDate = response.headers.get("Date");
  if (serverDate) {
    const serverTimeMs = Date.parse(serverDate);
    if (Number.isFinite(serverTimeMs)) {
      const requestMidpoint = (requestStartedAt + responseReceivedAt) / 2;
      serverClockOffsetMs = serverTimeMs - requestMidpoint;
    }
  }
  return response.json();
}

const previousDisplays = new Map();

function addSevenSegmentLayer(tile, character) {
  // Nixie segment geometry is reserved exclusively for digits 0–9.
  // Symbols, punctuation and units remain ordinary IBM Plex Mono text.
  if (!/^[0-9]$/.test(character)) return false;

  const patterns = {
    "0":"abcdef", "1":"bc", "2":"abdeg", "3":"abcdg",
    "4":"bcfg", "5":"acdfg", "6":"acdefg", "7":"abc",
    "8":"abcdefg", "9":"abcdfg"
  };
  const active = patterns[character];
  const layer = document.createElement("span");
  layer.className = "seven-segment";
  layer.setAttribute("aria-hidden", "true");

  for (const name of "abcdefg") {
    const segment = document.createElement("i");
    segment.className = `segment segment-${name}${active.includes(name) ? " is-on" : ""}`;
    layer.appendChild(segment);
  }

  tile.appendChild(layer);
  tile.classList.add("segmented-glyph");
  return true;
}
function renderFlap(id, value) {
  const element = $(id);
  if (!element) return;
  const next = String(value);
  if (previousDisplays.get(id) === next) return;
  const previous = previousDisplays.get(id);
  const old = previous == null ? [] : [...previous];
  element.replaceChildren();
  [...next].forEach((character, index) => {
    const tile = document.createElement("span");
    const punctuation = !/[0-9]/.test(character);
    tile.className = `flap-char${punctuation ? " punct" : ""}`;
    const textGlyphClass = {"$":"glyph-dollar", ",":"glyph-comma", ".":"glyph-dot", "/":"glyph-slash"}[character];
    if (textGlyphClass) tile.classList.add(textGlyphClass);
    if (!punctuation) tile.dataset.ghost = "8";
    tile.textContent = character;
    addSevenSegmentLayer(tile, character);
    if (document.body.dataset.skin !== "nixie" && !punctuation && old[index] !== undefined && old[index] !== character) {
      tile.classList.add("flip");
      tile.addEventListener("animationend", () => tile.classList.remove("flip"), { once: true });
    }
    element.appendChild(tile);
  });
  previousDisplays.set(id, next);
  fitFlapDisplay(element);
}

function renderTimeFlap(id, value) {
  const element = $(id);
  if (!element) return;
  const next = String(value);
  if (previousDisplays.get(id) === next) return;
  const previous = previousDisplays.get(id);
  const old = previous == null ? [] : [...previous];
  element.replaceChildren();
  const parts = next.split(":");
  parts.forEach((part, groupIndex) => {
    if (groupIndex > 0) {
      const separator = document.createElement("span");
      separator.className = "time-separator";
      separator.textContent = ":";
      element.appendChild(separator);
    }
    const group = document.createElement("span");
    group.className = "time-pair";
    [...part].forEach((character, digitIndex) => {
      const tile = document.createElement("span");
      tile.className = "flap-char";
      tile.dataset.ghost = "8";
      tile.textContent = character;
      addSevenSegmentLayer(tile, character);
      const flatIndex = groupIndex * 3 + digitIndex;
      if (document.body.dataset.skin !== "nixie" && old[flatIndex] !== undefined && old[flatIndex] !== character) {
        tile.classList.add("flip");
        tile.addEventListener("animationend", () => tile.classList.remove("flip"), { once: true });
      }
      group.appendChild(tile);
    });
    element.appendChild(group);
  });
  previousDisplays.set(id, next);
}

// Shrink long split-flap values to fit their existing panel without changing
// the panel dimensions. This protects future prices and network values.
function fitFlapDisplay(element) {
  if (!element) return;
  element.style.fontSize = "";
  const available = element.clientWidth;
  if (!available) return;
  const baseSize = parseFloat(getComputedStyle(element).fontSize);
  if (!Number.isFinite(baseSize) || baseSize <= 0) return;
  const contentWidth = element.scrollWidth;
  if (contentWidth > available) {
    const scale = Math.max(0.62, (available / contentWidth) * 0.96);
    element.style.fontSize = `${baseSize * scale}px`;
  }
}

function fitAllFlapDisplays() {
  document.querySelectorAll(".flap-display").forEach(fitFlapDisplay);
}

// Visual skins only change presentation. The original design remains the default.
const SKINS = {
  original: { theme: "#11100e" },
  nixie: { theme: "#100905" },
  miami: { theme: "#090914" },
  matrix: { theme: "#030a06" }
};
function applySkin(name, persist = false) {
  const skin = Object.prototype.hasOwnProperty.call(SKINS, name) ? name : "original";
  document.body.dataset.skin = skin;
  const currentSkin = $("current-skin");
  if (currentSkin) currentSkin.textContent = ({original:"Original",nixie:"Nixie Tube",miami:"Miami 80s",matrix:"Matrix"})[skin];
  document.querySelectorAll("[data-skin-choice]").forEach(button => {
    const selected = button.dataset.skinChoice === skin;
    button.setAttribute("aria-checked", String(selected));
    button.classList.toggle("is-selected", selected);
  });
  const themeColor = $("theme-color");
  if (themeColor) themeColor.content = SKINS[skin].theme;
  if (persist) {
    try { localStorage.setItem("btc-clock-skin", skin); } catch { /* Storage may be unavailable. */ }
  }
  requestAnimationFrame(fitAllFlapDisplays);
}
function initSkinSelector() {
  let saved = "original";
  try { saved = localStorage.getItem("btc-clock-skin") || "original"; } catch { /* Use Original when storage is unavailable. */ }
  applySkin(saved);
  document.querySelectorAll("[data-skin-choice]").forEach(button => {
    button.addEventListener("click", () => {
      applySkin(button.dataset.skinChoice, true);
      closeSkinMenu();
    });
  });
}

let blockTimestamp = null;
let serverClockOffsetMs = 0;
let priceSocket = null;
let reconnectTimer = null;
let fallbackTimer = null;
let lastPrice = null;
let lastPriceMessageAt = 0;
let networkBusy = false;

function showPrice(usd, sourceLabel) {
  if (!Number.isFinite(usd) || usd <= 0) return;
  const formatted = fmtPrice(usd);
  renderFlap("price", `$${formatted}`);
  lastPrice = usd;
  $("price-updated").textContent = `${sourceLabel} · ${new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`;
  $("price-panel")?.classList.add("price-live");
}

function setPriceConnection(connected) {
  const panel = document.querySelector(".price-panel");
  panel?.classList.toggle("price-disconnected", !connected);
  if (!connected && lastPrice === null) $("price-updated").textContent = "CONNECTING TO LIVE TICKER";
}

function connectKraken() {
  if (document.visibilityState === "hidden") return;
  if (priceSocket && (priceSocket.readyState === WebSocket.OPEN || priceSocket.readyState === WebSocket.CONNECTING)) return;
  clearTimeout(reconnectTimer);
  try {
    priceSocket = new WebSocket(KRAKEN_WS);
    priceSocket.addEventListener("open", () => {
      setPriceConnection(true);
      priceSocket.send(JSON.stringify({ event: "subscribe", pair: ["XBT/USD"], subscription: { name: "ticker" } }));
    });
    priceSocket.addEventListener("message", event => {
      let message;
      try { message = JSON.parse(event.data); } catch { return; }
      if (!Array.isArray(message) || message[2] !== "ticker" || !message[1]?.c?.[0]) return;
      const usd = Number(message[1].c[0]);
      if (!Number.isFinite(usd) || usd <= 0) return;
      lastPriceMessageAt = Date.now();
      showPrice(usd, "LIVE TICKER");
      setPriceConnection(true);
    });
    priceSocket.addEventListener("error", () => setPriceConnection(false));
    priceSocket.addEventListener("close", () => {
      setPriceConnection(false);
      priceSocket = null;
      if (document.visibilityState !== "hidden") reconnectTimer = setTimeout(connectKraken, 5000);
    });
  } catch {
    setPriceConnection(false);
    reconnectTimer = setTimeout(connectKraken, 5000);
  }
}

async function fallbackPrice() {
  if (lastPriceMessageAt && Date.now() - lastPriceMessageAt < 45000) return;
  try {
    const data = await getJSON("/v1/prices");
    const usd = Number(data.USD);
    if (!Number.isFinite(usd) || usd <= 0) throw new Error("Price unavailable");
    showPrice(usd, "MEMPOOL FALLBACK");
  } catch {
    if (lastPrice === null) $("price-updated").textContent = "MARKET DATA UNAVAILABLE";
  }
}

async function updateNetwork() {
  if (networkBusy) return;
  networkBusy = true;
  try {
    const [rawHeight, fees, hash, blocks] = await Promise.all([
      getJSON("/blocks/tip/height"),
      getJSON("/v1/fees/precise"),
      getJSON("/v1/mining/hashrate/3d"),
      getBlocksWithServerTime()
    ]);
    const height = Number(rawHeight);
    if (!Number.isFinite(height)) throw new Error("Block height unavailable");
    renderFlap("block-height", fmtInt(height));
    const nextHalving = (Math.floor(height / HALVING_INTERVAL) + 1) * HALVING_INTERVAL;
    const blocksRemaining = nextHalving - height;
    renderFlap("halving", fmtInt(blocksRemaining));
    const estimatedHalving = new Date(Date.now() + blocksRemaining * EXPECTED_BLOCK_SECONDS * 1000);
    $("halving-date").textContent = `${estimatedHalving.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" }).toUpperCase()}`;
    const hashrate = Number(hash.currentHashrate);
    renderFlap("hashrate", Number.isFinite(hashrate) && hashrate > 0 ? `${(hashrate / 1e18).toFixed(0)} EH/s` : "N/A");
    const lowFee = Number(fees.economyFee);
    const mediumFee = Number(fees.halfHourFee);
    const highFee = Number(fees.fastestFee);
    renderFlap("fee-low", fmtFee(lowFee));
    renderFlap("fee-medium", fmtFee(mediumFee));
    renderFlap("fee-high", fmtFee(highFee));
    const latestBlock = Array.isArray(blocks) && blocks.length ? blocks[0] : null;
    blockTimestamp = latestBlock && Number(latestBlock.timestamp) ? Number(latestBlock.timestamp) : null;
    updateBlockAge();
    markOnline(true);
  } catch {
    markOnline(false, "NETWORK DATA TEMPORARILY UNAVAILABLE");
  } finally {
    networkBusy = false;
  }
}


let fearGreedBusy = false;
async function updateFearGreed() {
  if (fearGreedBusy) return;
  fearGreedBusy = true;
  try {
    const response = await fetch(FEAR_GREED_API, { cache: "no-store" });
    if (!response.ok) throw new Error(`Fear & Greed API ${response.status}`);
    const payload = await response.json();
    const value = Number(payload?.data?.[0]?.value);
    if (!Number.isFinite(value) || value < 0 || value > 100) throw new Error("Invalid Fear & Greed value");
    const meter = $("fear-greed-meter");
    const roundedValue = Math.round(value);
    meter.style.setProperty("--fg-position", `${value}%`);
    $("fear-greed-value").textContent = String(roundedValue);
    meter.setAttribute("aria-label", `Bitcoin Fear and Greed Index: ${roundedValue} out of 100`);
  } catch {
    $("fear-greed-meter")?.setAttribute("aria-label", "Bitcoin Fear and Greed data unavailable");
    $("fear-greed-value").textContent = "--";
  } finally {
    fearGreedBusy = false;
  }
}

function updateBlockAge() {
  renderTimeFlap("block-age", blockTimestamp ? fmtAgeClock((Date.now() + serverClockOffsetMs) / 1000 - blockTimestamp) : "--:--:--");
}
function markOnline(online, message = "") {
  document.querySelector(".live")?.classList.toggle("offline", !online);
  $("connection").textContent = online ? "LIVE NETWORK" : "DATA DELAYED";
  if (message) $("error").textContent = message;
  else if (online) $("error").textContent = "";
}


// Customization Mode stores independent position maps for portrait and landscape.
// Desktop background preference is global and shared by both orientations.
function closeSkinMenu() {
  const menu = $('skin-menu');
  const trigger = $('skin-menu-trigger');
  if (menu) menu.hidden = true;
  trigger?.setAttribute('aria-expanded', 'false');
}

function initCustomizationMode() {
  const shell = document.querySelector('.clock-shell');
  const menu = $('skin-menu');
  const menuTrigger = $('skin-menu-trigger');
  const backgroundToggle = $('background-toggle');
  const resetButton = $('customize-reset');
  const doneButton = $('customize-done');
  const targets = () => [
    $('price-panel'),
    ...document.querySelectorAll('.data-grid .data-cell'),
    document.querySelector('.fear-greed')
  ].filter(Boolean);
  const orientation = () => matchMedia('(orientation: landscape)').matches ? 'landscape' : 'portrait';
  const key = () => `btc-clock-layout-${orientation()}`;
  let active = false;

  function readLayout() {
    try { return JSON.parse(localStorage.getItem(key()) || '{}') || {}; } catch { return {}; }
  }
  function applyLayout() {
    const layout = readLayout();
    targets().forEach(el => {
      const pos = layout[el.id || el.classList[0]] || {x:0,y:0};
      el.style.translate = `${Number(pos.x)||0}px ${Number(pos.y)||0}px`;
    });
  }
  function savePosition(el, x, y) {
    const layout = readLayout();
    layout[el.id || el.classList[0]] = {x:Math.round(x),y:Math.round(y)};
    try { localStorage.setItem(key(), JSON.stringify(layout)); } catch {}
  }
  function positionFor(el) {
    const layout = readLayout();
    return layout[el.id || el.classList[0]] || {x:0,y:0};
  }
  function overlaps(a,b) {
    return a.left < b.right - 2 && a.right > b.left + 2 && a.top < b.bottom - 2 && a.bottom > b.top + 2;
  }
  function setBackgroundPreference(enabled) {
    document.documentElement.classList.toggle('no-desktop-background', !enabled);
    try { localStorage.setItem('btc-clock-desktop-background', enabled ? '1' : '0'); } catch {}
  }
  function setActive(value) {
    active = value;
    document.body.classList.toggle('customize-mode', active);
    if (doneButton) doneButton.hidden = !active;
    targets().forEach(el => { el.tabIndex = active ? 0 : -1; });
    if (!active) closeSkinMenu();
  }

  menuTrigger?.addEventListener('click', () => {
    const open = menu?.hidden;
    if (menu) menu.hidden = !open;
    menuTrigger.setAttribute('aria-expanded', String(Boolean(open)));
  });
  document.addEventListener('pointerdown', event => {
    if (!event.target.closest('.skin-menu-wrap')) closeSkinMenu();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') closeSkinMenu();
  });
  doneButton?.addEventListener('click', () => setActive(false));
  resetButton?.addEventListener('click', () => {
    try { localStorage.removeItem(key()); } catch {}
    targets().forEach(el => { el.style.translate = '0px 0px'; });
  });

  let bg = true;
  try { bg = localStorage.getItem('btc-clock-desktop-background') !== '0'; } catch {}
  if (backgroundToggle) backgroundToggle.checked = bg;
  setBackgroundPreference(bg);
  backgroundToggle?.addEventListener('change', () => setBackgroundPreference(backgroundToggle.checked));

  let drag = null;
  targets().forEach(el => {
    if (!el.id && el.classList.contains('fear-greed')) el.id = 'custom-fear-greed';
    const pin = document.createElement('button');
    pin.type = 'button';
    pin.className = 'panel-pin';
    pin.setAttribute('aria-label', 'Edit dashboard layout');
    pin.setAttribute('title', 'Edit layout');
    pin.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.2c2.5-2.1 6.5-2.1 9 0l-1.1 1.4 1.5 5.2-3.1 2.1-1.1 7.7-.9 1.1-.9-1.1-1.1-7.7-3.1-2.1 1.5-5.2L7 4.2Z"/><path d="M7.3 5.6h9.4M9.2 12.2h5.6"/></svg>';
    pin.addEventListener('click', event => {
      event.stopPropagation();
      setActive(!active);
    });
    el.appendChild(pin);

    el.addEventListener('pointerdown', event => {
      if (!active || event.button > 0) return;
      if (event.target.closest('button,input,select,label')) return;
      const start = positionFor(el);
      drag = {el, pointerId:event.pointerId, startX:event.clientX, startY:event.clientY, x:start.x, y:start.y, original:el.getBoundingClientRect(), moved:false};
      el.classList.add('custom-dragging');
      try { el.setPointerCapture(event.pointerId); } catch {}
      event.preventDefault();
    });
    el.addEventListener('pointermove', event => {
      if (!drag || drag.el !== el || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.startX, dy = event.clientY - drag.startY;
      if (Math.abs(dx) + Math.abs(dy) > 5) drag.moved = true;
      el.style.translate = `${drag.x + dx}px ${drag.y + dy}px`;
    });
    const finish = event => {
      if (!drag || drag.el !== el || (event && drag.pointerId !== event.pointerId)) return;
      const state = drag;
      const current = el.getBoundingClientRect();
      const shellRect = shell.getBoundingClientRect();
      const others = targets().filter(other => other !== el);
      const centerX = current.left + current.width / 2;
      const centerY = current.top + current.height / 2;
      const target = state.moved ? others.find(other => {
        const r = other.getBoundingClientRect();
        return centerX >= r.left && centerX <= r.right && centerY >= r.top && centerY <= r.bottom;
      }) : null;
      const inside = current.left >= shellRect.left + 2 && current.right <= shellRect.right - 2 && current.top >= shellRect.top + 2 && current.bottom <= shellRect.bottom - 2;

      if (target) {
        // iOS-style reordering: the panel under the dragged panel moves into
        // the dragged panel's former slot. Both panels keep their exact size.
        const targetRect = target.getBoundingClientRect();
        const targetPos = positionFor(target);
        const draggedX = state.x + (targetRect.left - state.original.left);
        const draggedY = state.y + (targetRect.top - state.original.top);
        const pushedX = targetPos.x + (state.original.left - targetRect.left);
        const pushedY = targetPos.y + (state.original.top - targetRect.top);
        const draggedRect = {left:targetRect.left, top:targetRect.top, right:targetRect.left + state.original.width, bottom:targetRect.top + state.original.height};
        const pushedRect = {left:state.original.left, top:state.original.top, right:state.original.left + targetRect.width, bottom:state.original.top + targetRect.height};
        const within = r => r.left >= shellRect.left + 2 && r.top >= shellRect.top + 2 && r.right <= shellRect.right - 2 && r.bottom <= shellRect.bottom - 2;
        const remaining = others.filter(other => other !== target);
        const clear = r => remaining.every(other => !overlaps(r, other.getBoundingClientRect()));
        if (within(draggedRect) && within(pushedRect) && clear(draggedRect) && clear(pushedRect)) {
          el.style.translate = `${draggedX}px ${draggedY}px`;
          target.style.translate = `${pushedX}px ${pushedY}px`;
          savePosition(el, draggedX, draggedY);
          savePosition(target, pushedX, pushedY);
        } else {
          el.style.translate = `${state.x}px ${state.y}px`;
        }
      } else if (inside && !others.some(other => overlaps(current, other.getBoundingClientRect()))) {
        const x = state.x + (current.left - state.original.left);
        const y = state.y + (current.top - state.original.top);
        el.style.translate = `${x}px ${y}px`;
        savePosition(el, x, y);
      } else {
        el.style.translate = `${state.x}px ${state.y}px`;
      }
      el.classList.remove('custom-dragging');
      drag = null;
    };
    el.addEventListener('pointerup', finish);
    el.addEventListener('pointercancel', finish);
  });
  applyLayout();
  window.addEventListener('orientationchange', () => setTimeout(applyLayout, 180));
  window.addEventListener('resize', () => { if (!drag) applyLayout(); });
}

initSkinSelector();
initCustomizationMode();
connectKraken();
fallbackPrice();
updateNetwork();
updateFearGreed();
setInterval(fallbackPrice, 15000);
setInterval(updateFearGreed, 15 * 60 * 1000);
setInterval(updateNetwork, 60000);
setInterval(updateBlockAge, 1000);
function updateDesktopScale() {
  const desktop = window.matchMedia("(min-width:1200px) and (orientation:landscape) and (hover:hover) and (pointer:fine)").matches;
  const scale = desktop ? Math.min(2, Math.max(1, window.innerWidth / 1420)) : 1;
  document.documentElement.style.setProperty("--desktop-scale", String(scale));
}
updateDesktopScale();
window.addEventListener("resize", () => {
  updateDesktopScale();
  requestAnimationFrame(fitAllFlapDisplays);
});
if (window.visualViewport) {
  window.visualViewport.addEventListener("resize", () => requestAnimationFrame(fitAllFlapDisplays));
}
requestAnimationFrame(fitAllFlapDisplays);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible") {
    if (!priceSocket || priceSocket.readyState === WebSocket.CLOSED) connectKraken();
    updateNetwork();
    fallbackPrice();
  } else if (priceSocket && priceSocket.readyState === WebSocket.OPEN) {
    priceSocket.close();
  }
});
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    // Check for a newer app shell whenever the PWA is opened.
    const hadController = Boolean(navigator.serviceWorker.controller);
    let reloadingForUpdate = false;

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      // Do not reload on first installation; reload once when an existing
      // installation is taken over by an updated service worker.
      if (hadController && !reloadingForUpdate) {
        reloadingForUpdate = true;
        window.location.reload();
      }
    });

    try {
      const registration = await navigator.serviceWorker.register("./sw.js", {
        updateViaCache: "none"
      });
      await registration.update();

      // Also check again when the user returns to the installed PWA.
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          registration.update().catch(() => {});
        }
      });
    } catch {
      // The app remains usable if service-worker updates are unavailable.
    }
  });
}
