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


// Customization Mode: strict CSS-grid placement with independent portrait/landscape layouts.
function closeSkinMenu() {
  const menu = $('skin-menu');
  const trigger = $('skin-menu-trigger');
  if (menu) menu.hidden = true;
  trigger?.setAttribute('aria-expanded', 'false');
}

function initCustomizationMode() {
  const menu = $('skin-menu');
  const menuTrigger = $('skin-menu-trigger');
  const backgroundToggle = $('background-toggle');
  const resetButton = $('customize-reset');
  const grid = document.querySelector('.data-grid');
  if (!grid) return;

  const orientation = () => matchMedia('(orientation: landscape)').matches ? 'landscape' : 'portrait';
  const allMetricTargets = () => [
    $('block-height-panel'), $('last-block-panel'), $('halving-panel'),
    $('mempool-panel'), $('hashrate-panel')
  ].filter(Boolean);
  // In landscape the Mempool card occupies the only existing 1x2 slot.
  // It remains fixed there; all four 1x1 cards are movable.
  const boardTargets = () => allMetricTargets().filter(el => !(orientation() === 'landscape' && el.id === 'mempool-panel'));
  // The approved default positions are authored constants, not measurements
  // taken from Safari's first responsive paint. v3 intentionally discards v2
  // coordinates because they may have been saved against a transient layout.
  const key = () => `btc-clock-grid-layout-v3-${orientation()}`;
  try {
    localStorage.removeItem('btc-clock-grid-layout-v2-portrait');
    localStorage.removeItem('btc-clock-grid-layout-v2-landscape');
  } catch {}
  let active = false;
  let drag = null;
  let geometry = null;

  function readMap(storageKey) {
    try { return JSON.parse(localStorage.getItem(storageKey) || 'null'); } catch { return null; }
  }
  function writeMap(storageKey, value) {
    try { localStorage.setItem(storageKey, JSON.stringify(value)); } catch {}
  }
  function idOf(el) { return el.id || el.classList[0]; }
  function clearInlinePlacement(el) {
    el.style.gridArea = '';
    el.style.gridColumn = '';
    el.style.gridRow = '';
    el.style.translate = '';
  }
  function dimensions() {
    const landscape = orientation() === 'landscape';
    const cols = landscape ? 5 : 2;
    const rect = grid.getBoundingClientRect();
    const style = getComputedStyle(grid);
    const scale = grid.clientWidth ? rect.width / grid.clientWidth : 1;
    const gap = (parseFloat(style.columnGap) || 8) * scale;
    const rowGap = (parseFloat(style.rowGap) || 8) * scale;
    const columnTracks = style.gridTemplateColumns.split(' ').map(v => parseFloat(v)).filter(Number.isFinite);
    const rowTracks = style.gridTemplateRows.split(' ').map(v => parseFloat(v)).filter(Number.isFinite);
    const cellW = columnTracks.length ? columnTracks[0] * scale : (rect.width - gap * (cols - 1)) / cols;
    const cellH = rowTracks.length ? rowTracks[0] * scale : 112 * scale;
    return {cols, rows:landscape ? 2 : 4, gap, rowGap, cellW, cellH, scale, rect};
  }
  function measureBase() {
    // Clear only our inline grid overrides, then use the fixed CSS-authored map.
    allMetricTargets().forEach(clearInlinePlacement);
    void grid.offsetHeight;
    const d = dimensions();
    const positions = orientation() === 'landscape' ? {
      'block-height-panel':{col:0,row:1},
      'last-block-panel':{col:1,row:1},
      'halving-panel':{col:2,row:1},
      'hashrate-panel':{col:3,row:1}
    } : {
      'block-height-panel':{col:0,row:1},
      'hashrate-panel':{col:1,row:1},
      'last-block-panel':{col:0,row:2},
      'mempool-panel':{col:1,row:2},
      'halving-panel':{col:0,row:3}
    };
    const items = boardTargets().map(el => ({
      el, id:idOf(el), base:{...positions[idOf(el)]},
      w:1, h:idOf(el)==='mempool-panel' && orientation()==='portrait' ? 2 : 1
    })).filter(item => item.base.col !== undefined);
    geometry = {...d, items, byId:new Map(items.map(item => [item.id,item]))};
    return geometry;
  }
  function fits(item, pos) {
    return Number.isInteger(pos.col) && Number.isInteger(pos.row) &&
      pos.col >= 0 && pos.row >= 0 && pos.col + item.w <= geometry.cols && pos.row + item.h <= geometry.rows;
  }
  function overlaps(a, pa, b, pb) {
    return pa.col < pb.col + b.w && pa.col + a.w > pb.col &&
      pa.row < pb.row + b.h && pa.row + a.h > pb.row;
  }
  function fixedObstacles() {
    const obstacles = [{item:{id:'price-panel-fixed',w:orientation()==='landscape'?4:2,h:1},pos:{col:0,row:0}}];
    if (orientation() === 'landscape') obstacles.push({item:{id:'mempool-panel-fixed',w:1,h:2},pos:{col:4,row:0}});
    return obstacles;
  }
  function layoutIsValid(layout) {
    const occupied = fixedObstacles();
    for (const item of geometry.items) {
      const pos = layout[item.id];
      if (!pos || !fits(item,pos) || occupied.some(o => overlaps(item,pos,o.item,o.pos))) return false;
      occupied.push({item,pos});
    }
    return true;
  }
  function baseLayoutIsValid() {
    if (!geometry || !geometry.items.length || geometry.cellW <= 0 || geometry.cellH <= 0) return false;
    const occupied = fixedObstacles();
    for (const item of geometry.items) {
      if (!fits(item, item.base) || occupied.some(o => overlaps(item, item.base, o.item, o.pos))) return false;
      occupied.push({item, pos:item.base});
    }
    return true;
  }
  function storedLayout() {
    const saved = readMap(key());
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) return null;
    const expectedIds = geometry.items.map(item => item.id);
    const complete = expectedIds.every(id => saved[id] &&
      Number.isInteger(saved[id].col) && Number.isInteger(saved[id].row)) &&
      Object.keys(saved).length === expectedIds.length;
    if (!complete) {
      try { localStorage.removeItem(key()); } catch {}
      return null;
    }
    const result = {};
    geometry.items.forEach(item => { result[item.id] = {col:saved[item.id].col,row:saved[item.id].row}; });
    if (!baseLayoutIsValid() || !layoutIsValid(result)) {
      try { localStorage.removeItem(key()); } catch {}
      return null;
    }
    return result;
  }
  function currentLayout() {
    const saved = storedLayout();
    const result = {};
    geometry.items.forEach(item => { result[item.id] = saved ? {...saved[item.id]} : {...item.base}; });
    return result;
  }
  function setGridPosition(item, pos) {
    // Real CSS grid lines constrain the element to the dashboard. No pixel offsets
    // are used for persisted placement, so off-canvas positions are impossible.
    item.el.style.gridArea = 'auto';
    item.el.style.gridColumn = `${pos.col + 1} / span ${item.w}`;
    item.el.style.gridRow = `${pos.row + 1} / span ${item.h}`;
    item.el.style.translate = '0px 0px';
  }
  function animatePositions(layout, skipId = null) {
    const moving = geometry.items.filter(item => item.id !== skipId);
    const before = new Map(moving.map(item => [item.id, item.el.getBoundingClientRect()]));
    moving.forEach(item => setGridPosition(item, layout[item.id]));
    void grid.offsetHeight;
    moving.forEach(item => {
      const oldRect = before.get(item.id);
      const newRect = item.el.getBoundingClientRect();
      const dx = oldRect.left - newRect.left;
      const dy = oldRect.top - newRect.top;
      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        item.el.style.transition = 'none';
        item.el.style.translate = `${dx / geometry.scale}px ${dy / geometry.scale}px`;
      }
    });
    requestAnimationFrame(() => {
      moving.forEach(item => {
        item.el.style.transition = '';
        item.el.style.translate = '0px 0px';
      });
    });
  }
  function applyLayout() {
    measureBase();
    $('mempool-panel')?.classList.toggle('customization-locked', orientation() === 'landscape');
    allMetricTargets().forEach(el => { el.tabIndex = active && boardTargets().includes(el) ? 0 : -1; });
    const layout = storedLayout();
    if (layout) geometry.items.forEach(item => setGridPosition(item, layout[item.id]));
    else allMetricTargets().forEach(clearInlinePlacement);
  }
  function saveGridLayout(layout) {
    const clean = {};
    geometry.items.forEach(item => { clean[item.id] = {col:layout[item.id].col,row:layout[item.id].row}; });
    writeMap(key(), clean);
  }
  function setBackgroundPreference(enabled) {
    document.documentElement.classList.toggle('no-desktop-background', !enabled);
    const stateLabel = $('background-state');
    if (stateLabel) stateLabel.textContent = enabled ? 'ON' : 'OFF';
    const switchControl = $('background-toggle');
    if (switchControl) switchControl.setAttribute('aria-checked', String(enabled));
    try { localStorage.setItem('btc-clock-desktop-background', enabled ? '1' : '0'); } catch {}
  }
  function setActive(value) {
    active = value;
    document.body.classList.toggle('customize-mode', active);
    allMetricTargets().forEach(el => { el.tabIndex = active && boardTargets().includes(el) ? 0 : -1; });
    if (!active) closeSkinMenu();
    if (geometry && layoutInitialized) applyLayout();
  }
  function candidates(item, occupied, preferred) {
    const result = [];
    for (let row=0; row<geometry.rows; row++) for (let col=0; col<geometry.cols; col++) {
      const pos = {col,row};
      if (!fits(item,pos) || occupied.some(o => overlaps(item,pos,o.item,o.pos))) continue;
      result.push({pos,distance:Math.abs(col-preferred.col)+Math.abs(row-preferred.row)});
    }
    result.sort((a,b) => a.distance-b.distance || a.pos.row-b.pos.row || a.pos.col-b.pos.col);
    return result.map(entry => entry.pos);
  }
  // Exhaustive bounded packer: all non-dragged cards are assigned legal grid
  // slots. It prefers their current cells, then the nearest free cells.
  function solve(targetId, targetPos, current) {
    const dragged = geometry.byId.get(targetId);
    if (!dragged || !fits(dragged,targetPos)) return null;
    const fixed = fixedObstacles();
    if (fixed.some(o => overlaps(dragged,targetPos,o.item,o.pos))) return null;
    const layout = {[targetId]:{...targetPos}};
    const remaining = geometry.items.filter(item => item.id !== targetId).sort((a,b) =>
      (b.w*b.h)-(a.w*a.h) || a.id.localeCompare(b.id));
    let nodes = 0;
    function place(index, occupied) {
      if (index === remaining.length) return true;
      if (++nodes > 50000) return false;
      const item = remaining[index];
      const preferred = current[item.id] || item.base;
      const options = [];
      if (fits(item,preferred) && !occupied.some(o => overlaps(item,preferred,o.item,o.pos))) options.push(preferred);
      candidates(item,occupied,preferred).forEach(pos => {
        if (!options.some(p => p.col===pos.col && p.row===pos.row)) options.push(pos);
      });
      for (const pos of options) {
        layout[item.id] = {...pos};
        if (place(index+1,[...occupied,{item,pos}])) return true;
      }
      delete layout[item.id];
      return false;
    }
    return place(0,[...fixed,{item:dragged,pos:targetPos}]) ? layout : null;
  }
  function gridTargetFromPoint(state, dx, dy) {
    const left = state.baseRect.left + dx;
    const top = state.baseRect.top + dy;
    const col = Math.round((left - geometry.rect.left) / (geometry.cellW + geometry.gap));
    const row = Math.round((top - geometry.rect.top) / (geometry.cellH + geometry.rowGap));
    return {col,row};
  }

  menuTrigger?.addEventListener('click', () => {
    const open = menu?.hidden;
    if (menu) menu.hidden = !open;
    menuTrigger.setAttribute('aria-expanded', String(Boolean(open)));
  });
  document.addEventListener('pointerdown', event => { if (!event.target.closest('.skin-menu-wrap')) closeSkinMenu(); });
  document.addEventListener('keydown', event => { if (event.key === 'Escape') closeSkinMenu(); });
  resetButton?.addEventListener('click', () => {
    // Restore the approved baseline in both independent orientations. This
    // prevents a previously saved portrait or landscape arrangement from
    // unexpectedly reappearing after the device is rotated.
    try {
      localStorage.removeItem('btc-clock-grid-layout-v3-portrait');
      localStorage.removeItem('btc-clock-grid-layout-v3-landscape');
      localStorage.removeItem('btc-clock-grid-layout-v2-portrait');
      localStorage.removeItem('btc-clock-grid-layout-v2-landscape');
    } catch {}
    // Restoring defaults also exits Customization Mode so every card stops
    // jiggling immediately. setActive(false) reapplies the authored layout.
    setActive(false);
    applyLayout();
    closeSkinMenu();
  });

  let bg = true;
  try { bg = localStorage.getItem('btc-clock-desktop-background') !== '0'; } catch {}
  if (backgroundToggle) backgroundToggle.checked = bg;
  setBackgroundPreference(bg);
  backgroundToggle?.addEventListener('change', () => {
    setBackgroundPreference(backgroundToggle.checked);
    closeSkinMenu();
  });

  function addPin(el) {
    if (!el || el.querySelector('.panel-pin')) return;
    const pin = document.createElement('button');
    pin.type = 'button'; pin.className = 'panel-pin';
    pin.setAttribute('aria-label','Toggle layout editing'); pin.title = 'Edit layout';
    pin.innerHTML = '<svg viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(-42 16 16)" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4h12l-1.8 5 2.8 3v3H9v-3l2.8-3L10 4Z"/><path d="M16 15v13"/><path d="M13.8 4h4.4"/></g></svg>';
    pin.addEventListener('click', event => { event.stopPropagation(); setActive(!active); });
    el.appendChild(pin);
  }
  allMetricTargets().forEach(addPin);

  boardTargets().forEach(el => {
    // Capture on the card itself so nested fee/value elements cannot swallow
    // the initial pointerdown. This is especially important for the tall
    // Mempool Fee card, whose content fills most of its surface.
    el.addEventListener('pointerdown', event => {
      if (!active || event.button > 0 || event.target.closest('.panel-pin')) return;
      measureBase();
      const item = geometry.byId.get(idOf(el));
      if (!item) return;
      const layout = currentLayout();
      geometry.items.forEach(card => setGridPosition(card,layout[card.id]));
      const baseRect = el.getBoundingClientRect();
      drag = {el,item,pointerId:event.pointerId,startX:event.clientX,startY:event.clientY,baseRect,startLayout:layout,lastTarget:null,preview:null,moved:false};
      el.classList.add('custom-dragging');
      try { el.setPointerCapture(event.pointerId); } catch {}
      event.preventDefault();
    }, true);
    el.addEventListener('pointermove', event => {
      if (!drag || drag.el !== el || drag.pointerId !== event.pointerId) return;
      const dx = event.clientX - drag.startX;
      const dy = event.clientY - drag.startY;
      if (Math.abs(dx)+Math.abs(dy)>4) drag.moved = true;
      el.style.translate = `${dx / geometry.scale}px ${dy / geometry.scale}px`;
      const target = gridTargetFromPoint(drag,dx,dy);
      const signature = `${target.col}:${target.row}`;
      if (signature === drag.lastTarget) return;
      drag.lastTarget = signature;
      const plan = solve(drag.item.id,target,drag.startLayout);
      if (!plan) {
        drag.preview = null;
        animatePositions(drag.startLayout,drag.item.id);
        el.classList.add('custom-drop-invalid');
        return;
      }
      drag.preview = plan;
      el.classList.remove('custom-drop-invalid');
      animatePositions(plan,drag.item.id);
    });
    const finish = event => {
      if (!drag || drag.el !== el || (event && drag.pointerId !== event.pointerId)) return;
      const state = drag;
      if (event?.type === 'pointercancel' || !state.preview) {
        animatePositions(state.startLayout);
      } else {
        // Commit the exact grid positions currently previewed, then persist them.
        geometry.items.forEach(item => setGridPosition(item,state.preview[item.id]));
        saveGridLayout(state.preview);
      }
      el.classList.remove('custom-dragging','custom-drop-invalid');
      el.style.transition = '';
      el.style.translate = '0px 0px';
      drag = null;
    };
    el.addEventListener('pointerup',finish);
    el.addEventListener('pointercancel',finish);
  });

  // Bitcoin Price and Fear & Greed remain fixed anchors. The authored CSS is
  // already the default layout, so do not measure/rewrite it on normal startup.
  // Validate saved custom coordinates once after the first paint only.
  let layoutInitialized = false;
  requestAnimationFrame(() => {
    measureBase();
    const saved = storedLayout();
    if (saved) geometry.items.forEach(item => setGridPosition(item, saved[item.id]));
    layoutInitialized = true;
  });
  window.addEventListener('orientationchange',() => setTimeout(() => {
    if (!drag && layoutInitialized) applyLayout();
  },180));
  window.addEventListener('resize',() => {
    if (!drag && layoutInitialized) requestAnimationFrame(applyLayout);
  });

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
      const checkForAppUpdate = () => {
        if (document.visibilityState === "visible") registration.update().catch(() => {});
      };
      document.addEventListener("visibilitychange", checkForAppUpdate);
      window.addEventListener("focus", checkForAppUpdate);
      window.addEventListener("pageshow", checkForAppUpdate);
      // Check periodically while the page is open; this downloads a new worker
      // only when its script has changed. It does not reload for unchanged builds.
      window.setInterval(checkForAppUpdate, 5 * 60 * 1000);
    } catch {
      // The app remains usable if service-worker updates are unavailable.
    }
  });
}
