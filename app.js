const API = "https://mempool.space/api";
const KRAKEN_WS = "wss://ws.kraken.com";
const HALVING_INTERVAL = 210000;
const $ = id => document.getElementById(id);

function fmtInt(n) {
  return Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 });
}
function fmtPrice(n) {
  return Number(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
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

const previousDisplays = new Map();

function addSevenSegmentLayer(tile, character) {
  // Only numeric characters use the segmented display.
  // Currency, punctuation and units stay in the shared IBM Plex Mono font.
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
    if (!punctuation) tile.dataset.ghost = "8";
    tile.textContent = character;
    addSevenSegmentLayer(tile, character);
    if (!punctuation && old[index] !== undefined && old[index] !== character) {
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
      if (old[flatIndex] !== undefined && old[flatIndex] !== character) {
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
  original: { label: "Original", theme: "#11100e" },
  nixie: { label: "Nixie Tube", theme: "#100905" },
  miami: { label: "Miami 80s", theme: "#090914" },
  matrix: { label: "Matrix", theme: "#030a06" }
};
function applySkin(name, persist = false) {
  const skin = Object.prototype.hasOwnProperty.call(SKINS, name) ? name : "original";
  document.body.dataset.skin = skin;
  const currentLabel = $("skin-current");
  if (currentLabel) currentLabel.textContent = SKINS[skin].label;
  document.querySelectorAll("[data-skin-choice]").forEach(option => {
    const selected = option.dataset.skinChoice === skin;
    option.setAttribute("aria-selected", String(selected));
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

  const control = document.querySelector(".skin-control");
  const trigger = $("skin-trigger");
  const menu = $("skin-menu");
  if (!control || !trigger || !menu) return;

  const setOpen = open => {
    menu.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  };

  trigger.addEventListener("click", () => {
    const opening = menu.hidden;
    setOpen(opening);
    if (opening) menu.querySelector('[aria-selected="true"]')?.focus();
  });

  menu.addEventListener("click", event => {
    const option = event.target.closest("[data-skin-choice]");
    if (!option) return;
    applySkin(option.dataset.skinChoice, true);
    setOpen(false);
    trigger.focus();
  });

  menu.addEventListener("keydown", event => {
    const options = [...menu.querySelectorAll("[data-skin-choice]")];
    const current = options.indexOf(document.activeElement);
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      trigger.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      options[(current + direction + options.length) % options.length]?.focus();
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      options[event.key === "Home" ? 0 : options.length - 1]?.focus();
    }
  });

  trigger.addEventListener("keydown", event => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
      menu.querySelector('[aria-selected="true"]')?.focus();
    }
  });

  document.addEventListener("pointerdown", event => {
    if (!control.contains(event.target)) setOpen(false);
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !menu.hidden) {
      setOpen(false);
      trigger.focus();
    }
  });
}

let blockTimestamp = null;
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
      getJSON("/v1/fees/recommended"),
      getJSON("/v1/mining/hashrate/3d"),
      getJSON("/blocks")
    ]);
    const height = Number(rawHeight);
    if (!Number.isFinite(height)) throw new Error("Block height unavailable");
    renderFlap("block-height", fmtInt(height));
    const nextHalving = (Math.floor(height / HALVING_INTERVAL) + 1) * HALVING_INTERVAL;
    renderFlap("halving", fmtInt(nextHalving - height));
    const hashrate = Number(hash.currentHashrate);
    renderFlap("hashrate", Number.isFinite(hashrate) && hashrate > 0 ? `${(hashrate / 1e18).toFixed(0)} EH/s` : "N/A");
    const lowFee = Number(fees.economyFee);
    const mediumFee = Number(fees.halfHourFee);
    const highFee = Number(fees.fastestFee);
    renderFlap("fee-low", Number.isFinite(lowFee) ? fmtInt(lowFee) : "N/A");
    renderFlap("fee-medium", Number.isFinite(mediumFee) ? fmtInt(mediumFee) : "N/A");
    renderFlap("fee-high", Number.isFinite(highFee) ? fmtInt(highFee) : "N/A");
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

function updateBlockAge() {
  renderTimeFlap("block-age", blockTimestamp ? fmtAgeClock(Date.now() / 1000 - blockTimestamp) : "--:--:--");
}
function markOnline(online, message = "") {
  document.querySelector(".live")?.classList.toggle("offline", !online);
  $("connection").textContent = online ? "LIVE NETWORK" : "DATA DELAYED";
  if (message) $("error").textContent = message;
  else if (online) $("error").textContent = "";
}

initSkinSelector();
connectKraken();
fallbackPrice();
updateNetwork();
setInterval(fallbackPrice, 15000);
setInterval(updateNetwork, 60000);
setInterval(updateBlockAge, 1000);
window.addEventListener("resize", () => requestAnimationFrame(fitAllFlapDisplays));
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
