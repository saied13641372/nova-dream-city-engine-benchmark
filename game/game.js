import { GameState } from "./core/GameState.js";
import { EngineRegistry } from "./engine/EngineRegistry.js";
import { catalog } from "./core/catalog.js";

const game = new GameState();
const canvas = document.getElementById("game-canvas");
const engines = new EngineRegistry(canvas, game, updateLoading);
const requestedEngine = new URLSearchParams(location.search).get("engine");
let activeEngine = ["babylon", "playcanvas", "wonderland"].includes(requestedEngine)
  ? requestedEngine
  : (["babylon", "playcanvas", "wonderland"].includes(game.state.settings.engine) ? game.state.settings.engine : "babylon");
let saveTimer = 0;
let adaptiveMonitorRunning = false;
const movementIntervals = new Map();

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;",
  })[character]);
}

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const result = game.save();
    setStatus(result.ok ? "ذخیرهٔ خودکار انجام شد" : `ذخیره نشد: ${result.reason}`);
    globalThis.NovaAndroidBridge?.postMessage(result.ok ? "saved" : "save-error");
  }, 250);
}

function setStatus(text) {
  document.getElementById("engine-status").textContent = text;
}

function updateLoading(progress) {
  const screen = document.getElementById("loading-screen");
  const message = document.getElementById("loading-message");
  const bar = document.getElementById("loading-progress");
  const detail = document.getElementById("loading-detail");
  const retry = document.getElementById("retry-load");
  if (progress.stage === "error") {
    message.textContent = `بارگذاری ناموفق بود: ${progress.message}`;
    message.classList.add("error-card");
    detail.textContent = "اتصال یا دارایی‌ها را بررسی و دوباره تلاش کنید.";
    retry.hidden = false;
    document.getElementById("retry-babylon").hidden = false;
    document.getElementById("retry-playcanvas").hidden = false;
    return;
  }
  if (progress.stage === "ready") {
    screen.classList.add("hidden");
    retry.hidden = true;
    document.getElementById("retry-babylon").hidden = true;
    document.getElementById("retry-playcanvas").hidden = true;
    return;
  }
  screen.classList.remove("hidden");
  message.classList.remove("error-card");
  message.textContent = progress.message || "در حال آماده‌سازی…";
  if (Number.isFinite(progress.total) && progress.total > 0) {
    const percent = Math.min(100, Math.round(progress.loaded / progress.total * 100));
    bar.value = percent;
    detail.textContent = `${percent.toLocaleString("fa-IR")}٪`;
  } else if (progress.stage === "assets") {
    detail.textContent = "در حال بررسی یا دریافت دارایی…";
  }
}

function formatCurrency() {
  document.getElementById("currency").textContent = `${game.state.currency.toLocaleString("fa-IR")} سکه`;
}

function openPanel(name) {
  const panel = document.getElementById("panel");
  const content = document.getElementById("panel-content");
  panel.classList.add("open");
  if (name === "construction") renderConstruction(content);
  if (name === "housing") renderHousing(content);
  if (name === "shop") renderShop(content);
  if (name === "inventory") renderInventory(content);
  if (name === "missions") renderMissions(content);
  if (name === "living") renderLiving(content);
  if (name === "settings") renderSettings(content);
}

function renderConstruction(root) {
  root.innerHTML = `<h2>ساخت‌وساز</h2>${Object.entries(catalog.buildings).map(([id,s]) => `
    <div class="card">
      <strong>${s.nameFa}</strong>
      <div>کیفیت ${s.quality} — هزینه: ${Object.entries(s.cost).map(([m,n])=>`${n} ${catalog.materials[m].nameFa}`).join("، ")}</div>
      <button type="button" data-place="${id}">پیش‌نمایش و ساخت</button>
    </div>`).join("")}
    <h3>سازه‌های ساخته‌شده</h3>
    ${game.state.construction.length ? game.state.construction.map(p=>`
      <div class="card">${escapeHtml(catalog.buildings[p.kind]?.nameFa || p.kind)} — سطح ${p.level}
      <button type="button" data-upgrade="${escapeHtml(p.id)}">ارتقا</button>
      <button type="button" data-remove="${escapeHtml(p.id)}">برداشتن</button></div>`).join("") : "<div class=\"card\">هنوز سازه‌ای ساخته نشده است.</div>"}`;
  root.querySelectorAll("[data-place]").forEach(button => button.onclick = () => {
    const kind = button.dataset.place;
    const position = { x: 8 + game.state.construction.length * 6, y: 0, z: 6 };
    const result = game.construction.place(kind, position);
    if (result.valid) {
      game.recordInteraction("construction");
      setStatus(`${catalog.buildings[kind].nameFa} ساخته شد`);
    } else setStatus(result.reason);
    scheduleSave(); formatCurrency(); renderConstruction(root);
  });
  root.querySelectorAll("[data-upgrade]").forEach(button => button.onclick = () => {
    const result = game.construction.upgrade(button.dataset.upgrade);
    setStatus(result.ok ? "سازه ارتقا یافت" : result.reason);
    scheduleSave(); renderConstruction(root);
  });
  root.querySelectorAll("[data-remove]").forEach(button => button.onclick = () => {
    game.construction.remove(button.dataset.remove);
    setStatus("سازه برداشته شد");
    scheduleSave(); renderConstruction(root);
  });
}

function renderHousing(root) {
  root.innerHTML = `<h2>خانه و ملک</h2>${Object.entries(catalog.buildings).map(([id,s])=>`
    <div class="card"><strong>${s.nameFa}</strong><div>${s.price} سکه — ${s.size}</div>
    <button type="button" data-buy-property="${id}">خرید ملک</button></div>`).join("")}
    <h3>ملک‌های من</h3>${game.state.properties.length ? game.state.properties.map(p=>`
      <div class="card">${escapeHtml(catalog.buildings[p.type]?.nameFa || p.type)}
      <button type="button" data-enter="${escapeHtml(p.id)}">ورود</button>
      <button type="button" data-leave="${escapeHtml(p.id)}">خروج</button></div>`).join("") : "<div class=\"card\">هنوز ملکی در مالکیت شما نیست.</div>"}`;
  root.querySelectorAll("[data-buy-property]").forEach(button => button.onclick=()=>{
    const result=game.properties.buy(button.dataset.buyProperty);
    setStatus(result.ok?"ملک خریداری شد":result.reason);
    scheduleSave(); formatCurrency(); renderHousing(root);
  });
  root.querySelectorAll("[data-enter]").forEach(button=>button.onclick=()=>{
    game.properties.enter(button.dataset.enter);
    setStatus("وارد ملک شدی");
  });
  root.querySelectorAll("[data-leave]").forEach(button=>button.onclick=()=>{
    game.properties.leave(button.dataset.leave);
    setStatus("از ملک خارج شدی");
  });
}

function renderShop(root) {
  root.innerHTML = `<h2>فروشگاه</h2>
    <h3>مواد و وسایل</h3>${catalog.shops.materials.map(id=>{
      const s=catalog.materials[id];
      return `<div class="card">${s.icon} ${s.nameFa} — ${s.price||25} سکه
      <button type="button" data-buy-material="${id}">خرید</button>
      <button type="button" data-sell-material="${id}">فروش</button></div>`;
    }).join("")}
    <h3>اثاثیه</h3>${catalog.shops.furniture.map(id=>{
      const s=catalog.furniture[id];
      return `<div class="card">${s.nameFa} — ${s.price} سکه
      <button type="button" data-buy-furniture="${id}">خرید</button></div>`;
    }).join("")}
    <h3>وسایل نقلیه</h3>${Object.entries(catalog.vehicles).map(([id,s])=>`
      <div class="card">${s.nameFa} — ${s.price} سکه
      <button type="button" data-buy-vehicle="${id}">خرید</button></div>`).join("")}`;
  root.querySelectorAll("[data-buy-material]").forEach(button=>button.onclick=()=>{
    const r=game.economy.buy(button.dataset.buyMaterial,"material");
    setStatus(r.ok?"خرید انجام شد":r.reason);
    if(r.ok) game.recordInteraction("purchase");
    scheduleSave();formatCurrency();renderShop(root);
  });
  root.querySelectorAll("[data-sell-material]").forEach(button=>button.onclick=()=>{
    const r=game.economy.sell(button.dataset.sellMaterial,"material");
    setStatus(r.ok?`${r.amount} سکه دریافت شد`:r.reason);
    scheduleSave();formatCurrency();renderShop(root);
  });
  root.querySelectorAll("[data-buy-furniture]").forEach(button=>button.onclick=()=>{
    const r=game.economy.buy(button.dataset.buyFurniture,"furniture");
    setStatus(r.ok?"اثاثیه خریداری شد":r.reason);
    if(r.ok) game.recordInteraction("purchase");
    scheduleSave();formatCurrency();renderShop(root);
  });
  root.querySelectorAll("[data-buy-vehicle]").forEach(button=>button.onclick=()=>{
    const r=game.vehicles.buy(button.dataset.buyVehicle);
    setStatus(r.ok?"خودروی جدید به مالکیت شما آمد":r.reason);
    scheduleSave();formatCurrency();renderShop(root);
  });
}

function renderInventory(root) {
  root.innerHTML=`<h2>کوله‌پشتی و مواد</h2>${Object.entries(game.state.inventory).map(([id,v])=>{
    const s=catalog.materials[id]; return s?`<div class="card">${s.icon} ${s.nameFa} — ${v.quantity}</div>`:"";
  }).join("")}${Object.entries(game.state.furniture).map(([id,n])=>n?`<div class="card">${escapeHtml(catalog.furniture[id]?.nameFa||id)} — ${n}</div>`:"").join("")}`;
}

function renderMissions(root) {
  root.innerHTML=`<h2>ماموریت‌ها</h2>${game.missions.definitions().map(m=>{
    const state=game.state.missions[m.id];
    return `<div class="card"><strong>${m.title}</strong><div>${state?.status==="complete"?"تکمیل‌شده":state?"در حال انجام":"بدون وضعیت"}</div>
    ${!state?`<button type="button" data-start-mission="${m.id}">شروع</button>`:""}</div>`;
  }).join("")}`;
  root.querySelectorAll("[data-start-mission]").forEach(button=>button.onclick=()=>{
    game.missions.start(button.dataset.startMission);
    scheduleSave();renderMissions(root);
  });
}

function renderLiving(root) {
  root.innerHTML = `<h2>وسایل نقلیه و حیوانات</h2>
    <h3>وسایل نقلیه من</h3>${game.state.vehicles.length ? game.state.vehicles.map(v=>{
      const spec=catalog.vehicles[v.type];
      return `<div class="card">${escapeHtml(spec?.nameFa||v.type)} — ${v.entered?"داخل خودرو":"پارک‌شده"}
      <button type="button" data-enter-vehicle="${escapeHtml(v.id)}">ورود</button>
      <button type="button" data-exit-vehicle="${escapeHtml(v.id)}">خروج</button></div>`;
    }).join(""):"<div class=\"card\">وسایل نقلیه‌ای خریداری نشده است.</div>"}
    <h3>حیوانات</h3>${Object.entries(catalog.animals).map(([id,s])=>`
      <div class="card">${s.nameFa} — قیمت ${s.price} سکه
      <button type="button" data-adopt-animal="${id}">پذیرش</button></div>`).join("")}
    ${game.state.animals.map(a=>`<div class="card">${escapeHtml(catalog.animals[a.type]?.nameFa||a.type)} — گرسنگی ${a.hunger}
    <button type="button" data-care-animal="${escapeHtml(a.id)}">غذا دادن</button></div>`).join("")}`;
  root.querySelectorAll("[data-enter-vehicle]").forEach(button=>button.onclick=()=>{
    setStatus(game.vehicles.enter(button.dataset.enterVehicle)?"داخل وسیله شدی":"ورود ممکن نیست");
    scheduleSave(); renderLiving(root);
  });
  root.querySelectorAll("[data-exit-vehicle]").forEach(button=>button.onclick=()=>{
    setStatus(game.vehicles.exit(button.dataset.exitVehicle)?"از وسیله خارج شدی":"خروج ممکن نیست");
    scheduleSave(); renderLiving(root);
  });
  root.querySelectorAll("[data-adopt-animal]").forEach(button=>button.onclick=()=>{
    const r=game.animals.adopt(button.dataset.adoptAnimal);
    setStatus(r.ok?"حیوان پذیرفته شد":r.reason);
    scheduleSave(); formatCurrency(); renderLiving(root);
  });
  root.querySelectorAll("[data-care-animal]").forEach(button=>button.onclick=()=>{
    const r=game.animals.care(button.dataset.careAnimal);
    setStatus(r?"مراقبت انجام شد":"غذا یا حیوان در دسترس نیست");
    scheduleSave(); renderLiving(root);
  });
}

function renderSettings(root) {
  const diagnostics = engines.diagnostics();
  root.innerHTML = `<h2>تنظیمات بازی</h2>
    <div class="card">موتور نمایش:
      <select id="engine-select" aria-label="موتور نمایش">
        <option value="babylon">Babylon.js 9.33.0</option>
        <option value="playcanvas">PlayCanvas 2.24.3</option>
        <option value="wonderland">Wonderland Engine 1.6.1</option>
      </select>
      <button id="start-selected-engine" type="button">راه‌اندازی موتور</button>
    </div>
    <div class="card">حساسیت کنترل: <input id="sensitivity" type="range" min="0.5" max="2" step="0.1" value="${escapeHtml(game.state.settings.sensitivity)}">
    <span id="sensitivity-value">${escapeHtml(game.state.settings.sensitivity)}</span></div>
    <div class="card">وضعیت: ${diagnostics ? `${diagnostics.engine} — ${diagnostics.state} — ${diagnostics.averageFps ? diagnostics.averageFps.toFixed(1)+" FPS" : "در انتظار نمونهٔ فریم"}` : "موتوری فعال نیست"}
      <button id="show-diagnostics" type="button">جزئیات تشخیصی</button>
    </div>
    <div class="card">دادهٔ ذخیره‌شده فقط روی همین دستگاه نگهداری می‌شود.
      <button id="clear-cache" type="button">پاک‌کردن حافظهٔ دارایی‌ها</button>
    </div>`;
  const engineSelect = root.querySelector("#engine-select");
  engineSelect.value = activeEngine;
  root.querySelector("#start-selected-engine").onclick = () => startEngine(engineSelect.value);
  const sensitivity = root.querySelector("#sensitivity");
  sensitivity.oninput = () => {
    game.state.settings.sensitivity = Number(sensitivity.value);
    root.querySelector("#sensitivity-value").textContent = sensitivity.value;
    scheduleSave();
  };
  root.querySelector("#show-diagnostics").onclick = () => {
    const snapshot = engines.diagnostics();
    setStatus(snapshot ? JSON.stringify(snapshot) : "هنوز موتور فعالی وجود ندارد");
  };
  root.querySelector("#clear-cache").onclick = async () => {
    try {
      const deleted = await engines.assets.clearVersionedCache();
      setStatus(deleted ? "حافظهٔ نسخه‌دار پاک شد" : "حافظهٔ Cache API در دسترس نیست");
    } catch (error) {
      game.errors.report(error, { stage: "clear-cache" });
      setStatus(`پاک‌کردن حافظه ناموفق بود: ${error.message}`);
    }
  };
}

document.getElementById("close-panel").onclick=()=>document.getElementById("panel").classList.remove("open");
document.querySelectorAll("[data-panel]").forEach(button=>button.onclick=()=>openPanel(button.dataset.panel));
document.querySelectorAll("[data-profile]").forEach(button=>button.onclick=()=>{
  const profile=button.dataset.profile;
  if(game.graphics.setProfile(profile,"manual")) {
    engines.setProfile(profile);
    scheduleSave();
  }
  syncGraphicsButtons();
  setStatus(`پروفایل گرافیک: ${game.graphics.profile().labelFa}`);
});
function syncGraphicsButtons() {
  document.querySelectorAll("[data-profile]").forEach(button=>button.classList.toggle("active",button.dataset.profile===game.graphics.profileId));
}
document.getElementById("engine-menu").onclick=()=>{
  openPanel("settings");
};

async function startEngine(id) {
  activeEngine=id;
  document.getElementById("loading-screen").classList.remove("hidden");
  document.getElementById("loading-progress").value = 0;
  document.getElementById("loading-detail").textContent = "در حال شروع…";
  document.getElementById("retry-load").hidden = true;
  setStatus(`در حال شروع ${id}…`);
  try {
    await engines.start(id);
    setStatus(`${id} آماده است`);
    game.state.settings.engine = id;
  } catch (error) {
    console.error(error);
    game.errors.report(error, { stage: `start:${id}` });
    updateLoading({ stage: "error", message: error.message });
    setStatus(error.message);
  }
  scheduleSave();
}

document.getElementById("retry-load").onclick=()=>startEngine(activeEngine);
document.getElementById("retry-babylon").onclick=()=>startEngine("babylon");
document.getElementById("retry-playcanvas").onclick=()=>startEngine("playcanvas");
const directions={ "move-left":"left","move-forward":"forward","move-back":"back","move-right":"right" };
function stopMovement() {
  for (const interval of movementIntervals.values()) clearInterval(interval);
  movementIntervals.clear();
}
for (const [id,direction] of Object.entries(directions)) {
  const button=document.getElementById(id);
  button.addEventListener("pointerdown",e=>{
    e.preventDefault(); engines.move(direction);
    movementIntervals.set(id, setInterval(()=>engines.move(direction),80));
  });
  const stop=()=>{
    clearInterval(movementIntervals.get(id));
    movementIntervals.delete(id);
  };
  button.addEventListener("pointerup",stop);
  button.addEventListener("pointercancel",stop);
  button.addEventListener("pointerleave",stop);
}
window.addEventListener("blur", stopMovement);
document.getElementById("interact").onclick=()=>{
  engines.interact();
  setStatus("تعامل ثبت شد");
  scheduleSave();
};

function connectivityText(online) {
  document.getElementById("connectivity").textContent = `وضعیت اتصال: ${online ? "آنلاین" : "آفلاین — دارایی‌های آماده‌شده قابل استفاده‌اند"}`;
}
window.addEventListener("online",()=>connectivityText(true));
window.addEventListener("offline",()=>connectivityText(false));
connectivityText(navigator.onLine);
window.NovaGame = {
  handleNativeBack() {
    const panel = document.getElementById("panel");
    if (panel.classList.contains("open")) {
      panel.classList.remove("open");
      return true;
    }
    return false;
  },
  onNativePause() {
    stopMovement();
    game.save();
    engines.pause();
  },
  onNativeResume() {
    engines.resume();
    game.save();
  },
  onNativeNetworkChanged(online) { connectivityText(Boolean(online)); },
  onNativeSave() { return game.save().ok; },
};
document.addEventListener("visibilitychange",()=>{
  if(document.hidden) {
    stopMovement();
    game.save();
    engines.pause();
    adaptiveMonitorRunning = false;
  } else {
    engines.resume();
    if (!adaptiveMonitorRunning) {
      adaptiveMonitorRunning = true;
      adaptiveLastFrame = performance.now();
      requestAnimationFrame(adaptiveFrameMonitor);
    }
  }
});
window.addEventListener("pagehide",()=>{ game.save(); engines.destroy(); }, { once: true });
game.bus.on("economyChanged",formatCurrency);
game.bus.on("missionStarted",()=>renderMissions(document.getElementById("panel-content")));
game.bus.on("missionCompleted",m=>setStatus(`ماموریت «${m.title}» تکمیل شد`));
game.bus.on("constructionPlaced",()=>scheduleSave());
game.bus.on("propertyOwned",()=>scheduleSave());
game.bus.on("vehicleOwned",()=>scheduleSave());
game.bus.on("animalAdopted",()=>scheduleSave());

formatCurrency();
syncGraphicsButtons();
engines.setProfile(game.graphics.profileId);
game.missions.start("welcome");
if (globalThis.NovaAndroidBridge?.postMessage) globalThis.NovaAndroidBridge.postMessage("ready");

async function prepareOfflineSupport() {
  if (!("serviceWorker" in navigator)) return false;
  try {
    await navigator.serviceWorker.register("../service-worker.js");
    const timeout = new Promise(resolve => setTimeout(resolve, 1500));
    await Promise.race([
      new Promise(resolve => {
        if (navigator.serviceWorker.controller) return resolve();
        navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true });
      }),
      timeout,
    ]);
    return true;
  } catch (error) {
    game.errors.report(error, { stage: "service-worker-registration" });
    return false;
  }
}

prepareOfflineSupport().finally(() => startEngine(activeEngine));

let adaptiveLastFrame = performance.now();
function adaptiveFrameMonitor(now) {
  if (document.hidden) {
    adaptiveMonitorRunning = false;
    return;
  }
  const frameMs = Math.min(250, now - adaptiveLastFrame);
  adaptiveLastFrame = now;
  if (frameMs > 0) {
    const previousProfile = game.graphics.profileId;
    const result = game.adaptiveGraphics.sample(frameMs);
    if (result && result.profileId !== previousProfile) {
      engines.setProfile(result.profileId);
      syncGraphicsButtons();
      setStatus(`تنظیم گرافیک خودکار شد: ${game.graphics.profile().labelFa}`);
      scheduleSave();
    }
  }
  if (adaptiveMonitorRunning) requestAnimationFrame(adaptiveFrameMonitor);
}
adaptiveMonitorRunning = true;
requestAnimationFrame(adaptiveFrameMonitor);
