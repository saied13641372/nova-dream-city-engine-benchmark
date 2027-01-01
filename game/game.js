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
let gameEntered = false;
let saveTimer = 0;
let adaptiveMonitorRunning = false;
const movementIntervals = new Map();
const vehicleIntervals = new Map();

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
    if (!gameEntered) {
      const entry = document.getElementById("game-entry");
      document.getElementById("entry-engine").value = activeEngine;
      entry.classList.remove("hidden");
    }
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
  if (name === "map") renderMap(content);
  if (name === "achievements") renderAchievements(content);
  if (name === "character") renderCharacter(content);
  if (name === "settings") renderSettings(content);
}

function renderConstruction(root) {
  const plots = game.city.plots().filter(plot => !plot.occupied);
  const selected = plots.find(plot => plot.id === game.selectedPlotId) || plots[0];
  if (selected) game.selectedPlotId = selected.id;
  const preview = game.previewConstruction;
  root.innerHTML = `<h2>ساخت‌وساز</h2>
    <p>قطعهٔ خالی را انتخاب کن. مصالح با شروع پروژه مصرف می‌شوند.</p>
    <label for="construction-plot">قطعه</label>
    <select id="construction-plot">${plots.map(plot => `<option value="${plot.id}" ${plot.id === selected?.id ? "selected" : ""}>${plot.id}</option>`).join("")}</select>
    ${Object.entries(catalog.buildings).map(([id,s]) => {
      const unlocked = game.progression.unlocked(id);
      return `<div class="card"><strong>${s.nameFa}</strong>
        <div>کیفیت ${s.quality} — هزینه: ${Object.entries(s.cost).map(([m,n])=>`${n} ${catalog.materials[m].nameFa}`).join("، ")}</div>
        <button type="button" data-preview="${id}" ${!unlocked || !selected ? "disabled" : ""}>پیش‌نمایش</button>
        ${preview?.kind === id && preview.plotId === selected?.id ? `<button type="button" data-rotate>چرخش ۹۰ درجه</button><button type="button" data-confirm-build>تایید شروع ساخت</button>` : ""}
      </div>`;
    }).join("")}
    <h3>پروژه‌ها و ساختمان‌ها</h3>
    ${game.state.construction.length ? game.state.construction.map(p=>`
      <div class="card">${escapeHtml(catalog.buildings[p.kind]?.nameFa || p.kind)} — سطح ${p.level}
      ${p.status === "building" ? `<progress max="1" value="${p.progress || 0}"></progress><span>${Math.floor((p.progress || 0) * 100)}٪</span>` : "<span>تکمیل‌شده</span>"}
      ${p.status === "complete" ? `<button type="button" data-upgrade="${escapeHtml(p.id)}">ارتقا</button>` : ""}
      <button type="button" data-remove="${escapeHtml(p.id)}">برداشتن</button></div>`).join("") : "<div class=\"card\">هنوز سازه‌ای ساخته نشده است.</div>"}`;
  root.querySelector("#construction-plot").onchange = event => {
    game.selectedPlotId = event.target.value;
    game.previewConstruction = null;
    engines.clearPreview();
    renderConstruction(root);
  };
  root.querySelectorAll("[data-preview]").forEach(button => button.onclick = () => {
    const kind = button.dataset.preview;
    const plot = plots.find(candidate => candidate.id === game.selectedPlotId);
    const rotation = game.previewConstruction?.rotation || 0;
    const result = game.construction.validate(kind, { x: plot.x, y: 0, z: plot.z }, rotation, plot.id);
    if (!result.valid) { setStatus(result.reason); return; }
    if (!engines.previewStructure(kind, plot.id, rotation)) {
      setStatus("موتور صحنه برای پیش‌نمایش فعال نیست"); return;
    }
    game.previewConstruction = { kind, plotId: plot.id, rotation };
    setStatus(`پیش‌نمایش ${catalog.buildings[kind].nameFa}`);
    renderConstruction(root);
  });
  root.querySelector("[data-rotate]")?.addEventListener("click", () => {
    game.previewConstruction.rotation = (game.previewConstruction.rotation + Math.PI / 2) % (Math.PI * 2);
    engines.previewStructure(game.previewConstruction.kind, game.previewConstruction.plotId, game.previewConstruction.rotation);
    setStatus("جهت سازه تغییر کرد");
  });
  root.querySelector("[data-confirm-build]")?.addEventListener("click", () => {
    const { kind, plotId, rotation } = game.previewConstruction;
    const plot = plots.find(candidate => candidate.id === plotId);
    const result = game.construction.place(kind, { x: plot.x, y: 0, z: plot.z }, rotation, plotId);
    if (result.valid) {
      game.previewConstruction = null;
      engines.clearPreview();
      setStatus("ساخت آغاز شد؛ پیشرفت در شهر ذخیره می‌شود");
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
  root.innerHTML = `<h2>خانه و ملک</h2>${Object.entries(catalog.buildings).map(([id,s])=>{
    const unlocked = game.progression.unlocked(id);
    const owned = game.state.properties.some(property=>property.type===id);
    return `<div class="card"><strong>${s.nameFa}</strong><div>${s.price} سکه — ${s.size}</div>
    <button type="button" data-buy-property="${id}" ${!unlocked || owned ? "disabled" : ""}>${!unlocked?"با پیشرفت باز می‌شود":owned?"در مالکیت شما":"خرید ملک"}</button></div>`;
  }).join("")}
    <h3>ملک‌های من</h3>${game.state.properties.length ? game.state.properties.map(p=>`
      <div class="card">${escapeHtml(catalog.buildings[p.type]?.nameFa || p.type)} — سطح ${p.level}
      <button type="button" data-enter="${escapeHtml(p.id)}">ورود</button>
      ${p.interiorDoorOpen ? `<button type="button" data-upgrade-property="${escapeHtml(p.id)}">ارتقای خانه</button>
      ${Object.entries(game.state.furniture).filter(([,quantity])=>quantity>0).map(([id])=>`<button type="button" data-furnish="${escapeHtml(p.id)}:${id}">چیدن ${escapeHtml(catalog.furniture[id]?.nameFa||id)}</button>`).join("")}
      <button type="button" data-leave="${escapeHtml(p.id)}">خروج</button>` : ""}</div>`).join("") : "<div class=\"card\">هنوز ملکی در مالکیت شما نیست.</div>"}`;
  root.querySelectorAll("[data-buy-property]").forEach(button => button.onclick=()=>{
    const result=game.properties.buy(button.dataset.buyProperty);
    setStatus(result.ok?"ملک به‌صورت محلی ثبت شد":result.reason);
    scheduleSave(); formatCurrency(); renderHousing(root);
  });
  root.querySelectorAll("[data-enter]").forEach(button=>button.onclick=()=>{
    const property=game.state.properties.find(item=>item.id===button.dataset.enter);
    game.properties.enter(button.dataset.enter);
    engines.moveTo(game.state.worldPosition);
    engines.enterProperty(property);
    setStatus("وارد خانه شدی؛ از گزینه‌های چیدمان استفاده کن");
    scheduleSave(); renderHousing(root);
  });
  root.querySelectorAll("[data-leave]").forEach(button=>button.onclick=()=>{
    game.properties.leave(button.dataset.leave);
    engines.leaveProperty();
    engines.moveTo(game.state.worldPosition);
    setStatus("از ملک خارج شدی");
    scheduleSave(); renderHousing(root);
  });
  root.querySelectorAll("[data-upgrade-property]").forEach(button=>button.onclick=()=>{
    const result=game.properties.upgrade(button.dataset.upgrade);
    setStatus(result.ok?"خانه ارتقا یافت":result.reason);
    scheduleSave(); formatCurrency(); renderHousing(root);
  });
  root.querySelectorAll("[data-furnish]").forEach(button=>button.onclick=()=>{
    const [propertyId,furnitureId]=button.dataset.furnish.split(":");
    const property=game.state.properties.find(item=>item.id===propertyId);
    const placed=Object.keys(property.furniture).length;
    const result=game.properties.placeFurniture(propertyId,furnitureId,{x:(placed%3-1)*2,y:.4,z:(Math.floor(placed/3)%3-1)*2});
    setStatus(result?"وسیله در خانه چیده شد":"چیدمان ممکن نیست");
    scheduleSave(); renderHousing(root);
  });
}

function renderShop(root) {
  root.innerHTML = `<h2>فروشگاه مجازی</h2>
    <p>خرید و فروش به صورت محلی در دستگاه ثبت می‌شود؛ تراکنش سروری یا خرید پول واقعی وجود ندارد.</p>
    <h3>مواد و وسایل</h3>${catalog.shops.materials.map(id=>{
      const s=catalog.materials[id];
      return `<div class="card">${s.icon} ${s.nameFa} — ${s.price||25} سکه
      <p>${escapeHtml(s.descriptionFa)}</p>
      <button type="button" data-buy-material="${id}">خرید</button>
      <button type="button" data-sell-material="${id}">فروش</button></div>`;
    }).join("")}
    <h3>اثاثیه</h3>${catalog.shops.furniture.map(id=>{
      const s=catalog.furniture[id];
      return `<div class="card">${s.nameFa} — ${s.price} سکه
      <p>${escapeHtml(s.descriptionFa)}</p>
      <button type="button" data-buy-furniture="${id}">خرید</button>
      <button type="button" data-sell-furniture="${id}">فروش</button></div>`;
    }).join("")}
    <h3>وسایل نقلیه و ماشین‌آلات</h3>${Object.entries(catalog.vehicles).map(([id,s])=>`
      <div class="card">${s.nameFa} — ${s.price} سکه
      <p>${escapeHtml(s.descriptionFa)}</p>
      <button type="button" data-buy-vehicle="${id}" ${s.unlock&&!game.progression.unlocked(s.unlock)?"disabled":""}>${s.unlock&&!game.progression.unlocked(s.unlock)?"با پیشرفت باز می‌شود":"خرید محلی"}</button></div>`).join("")}
    <h3>وسایل مراقبت از حیوان</h3><div class="card">غذا — ${catalog.materials.food.price} سکه
      <button type="button" data-buy-food>خرید محلی</button></div>
    <h3>حیوانات خانگی</h3>${Object.entries(catalog.animals).map(([id,s])=>`
      <div class="card">${s.nameFa} — ${s.price} سکه
      <p>${escapeHtml(s.descriptionFa)}</p>
      <button type="button" data-adopt-shop-pet="${id}" ${s.unlock&&!game.progression.unlocked(s.unlock)?"disabled":""}>${s.unlock&&!game.progression.unlocked(s.unlock)?"با پیشرفت باز می‌شود":"پذیرش محلی"}</button></div>`).join("")}`;
  root.querySelectorAll("[data-buy-material]").forEach(button=>button.onclick=()=>{
    const r=game.economy.buy(button.dataset.buyMaterial,"material");
    setStatus(r.ok?"خرید محلی ثبت شد؛ تایید سروری در این نسخه وجود ندارد":r.reason);
    if(r.ok) game.recordInteraction("purchase");
    scheduleSave();formatCurrency();renderShop(root);
  });
  root.querySelectorAll("[data-sell-material]").forEach(button=>button.onclick=()=>{
    const r=game.economy.sell(button.dataset.sellMaterial,"material");
    setStatus(r.ok?`${r.amount} سکه به صورت محلی ثبت شد`:r.reason);
    scheduleSave();formatCurrency();renderShop(root);
  });
  root.querySelectorAll("[data-buy-furniture]").forEach(button=>button.onclick=()=>{
    const r=game.economy.buy(button.dataset.buyFurniture,"furniture");
    setStatus(r.ok?"خرید محلی ثبت شد؛ تایید سروری در این نسخه وجود ندارد":r.reason);
    if(r.ok) game.recordInteraction("purchase");
    scheduleSave();formatCurrency();renderShop(root);
  });
  root.querySelectorAll("[data-sell-furniture]").forEach(button=>button.onclick=()=>{
    const r=game.economy.sell(button.dataset.sellFurniture,"furniture");
    setStatus(r.ok?`${r.amount} سکه به صورت محلی ثبت شد`:r.reason);
    scheduleSave();formatCurrency();renderShop(root);
  });
  root.querySelectorAll("[data-buy-vehicle]").forEach(button=>button.onclick=()=>{
    const r=game.vehicles.buy(button.dataset.buyVehicle);
    setStatus(r.ok?"وسیلهٔ نقلیه به صورت محلی ثبت شد؛ تایید سروری در این نسخه وجود ندارد":r.reason);
    scheduleSave();formatCurrency();renderShop(root);
  });
  root.querySelector("[data-buy-food]").onclick=()=>{
    const r=game.economy.buy("food","material");
    setStatus(r.ok?"غذا به صورت محلی خریداری شد":r.reason);
    if(r.ok) game.recordInteraction("purchase");
    scheduleSave();formatCurrency();renderShop(root);
  };
  root.querySelectorAll("[data-adopt-shop-pet]").forEach(button=>button.onclick=()=>{
    const result=game.animals.adopt(button.dataset.adoptShopPet);
    setStatus(result.ok?"حیوان به‌صورت محلی پذیرفته شد":result.reason);
    if(result.ok) startAnimalTicker();
    scheduleSave();formatCurrency();renderShop(root);
  });
}

function renderInventory(root) {
  root.innerHTML=`<h2>کوله‌پشتی و مواد</h2>${Object.entries(game.state.inventory).map(([id,v])=>{
    const s=catalog.materials[id]; return s?`<div class="card">${s.icon} ${s.nameFa} — ${v.quantity}</div>`:"";
  }).join("")}${Object.entries(game.state.furniture).map(([id,n])=>n?`<div class="card">${escapeHtml(catalog.furniture[id]?.nameFa||id)} — ${n}</div>`:"").join("")}
    <h3>تراکنش‌های محلی</h3><p>این نسخه سرور اقتصادی ندارد؛ این سوابق فقط روی همین دستگاه ذخیره می‌شوند.</p>
    <p>در انتظار همگام‌سازی: ${game.state.pendingTransactions?.length || 0} — همگام‌سازی هنوز فعال نیست.</p>
    ${[...game.state.transactions].reverse().slice(0,20).map(transaction=>`<div class="card">${escapeHtml(transaction.type)} — ${transaction.amount.toLocaleString("fa-IR")} سکه — محلی / ارسال‌نشده</div>`).join("") || "<div class=\"card\">تراکنشی ثبت نشده است.</div>"}`;
}

function renderMissions(root) {
  root.innerHTML=`<h2>ماموریت‌ها و فعالیت‌های اختیاری</h2>
  <p>فعالیت‌های روزانه اختیاری هستند؛ با از دست دادن روزها هیچ جایزه یا پیشرفتی حذف نمی‌شود.</p>
  ${game.missions.definitions().map(m=>{
    const state=game.state.missions[m.id];
    return `<div class="card"><strong>${m.title}</strong><div>${state?.status==="complete"?"تکمیل‌شده":state?.status==="reward-ready"?"جایزه آمادهٔ دریافت":state?"در حال انجام":"شروع‌نشده"}</div>
    ${state?.status==="reward-ready"?`<button type="button" data-claim-mission="${m.id}">دریافت جایزه</button>`:""}
    ${!state?`<button type="button" data-start-mission="${m.id}">شروع اختیاری</button>`:""}</div>`;
  }).join("")}`;
  root.querySelectorAll("[data-start-mission]").forEach(button=>button.onclick=()=>{
    game.missions.start(button.dataset.startMission);
    scheduleSave();renderMissions(root);
  });
  root.querySelectorAll("[data-claim-mission]").forEach(button=>button.onclick=()=>{
    setStatus(game.missions.claim(button.dataset.claimMission)?"جایزه دریافت شد":"برای جایزه فضای موجودی را خالی کن");
    scheduleSave();formatCurrency();renderMissions(root);
  });
}

function visitLocation(id) {
  if(game.state.activePropertyId && id!=="starter-home") {
    game.properties.leave(game.state.activePropertyId);
    engines.leaveProperty();
  }
  const result = game.city.visit(id);
  if (!result.ok) { setStatus(result.reason); return; }
  engines.moveTo(result.location.entrance);
  if(result.location.action==="home") {
    const home=game.state.properties.find(property=>property.isStarter);
    if(home) {
      game.properties.enter(home.id);
      engines.enterProperty(home);
    }
  }
  game.recordInteraction("exploration", 1, { locationId: id });
  scheduleSave();
  const panelByAction = {
    home: "housing", lesson: "missions", journal: "achievements", activity: "missions",
    pets: "living", shop: "shop", achievements: "achievements", missions: "missions",
  };
  if (panelByAction[result.location.action]) openPanel(panelByAction[result.location.action]);
  setStatus(result.firstVisit ? `مکان کشف شد: ${result.location.titleFa}` : `بازدید: ${result.location.titleFa}`);
}

function renderMap(root) {
  root.innerHTML = `<h2>نقشهٔ محلهٔ بنیان‌گذاران</h2>
    <p>۴۸ قطعه، ۵ مسیر اصلی و ۹ مکان تعاملی. مکان تازه: ${game.state.discoveredLandmarks.length} از ۹</p>
    ${game.city.plots().map(plot=>`<span class="plot-chip ${plot.occupied?"occupied":""}">${plot.id}</span>`).join("")}
    ${game.city.locations().map(location=>`
      <div class="card"><strong>${escapeHtml(location.titleFa)}</strong>
      <span>${game.state.discoveredLandmarks.includes(location.id)?"کشف‌شده":"کشف‌نشده"}</span>
      <button type="button" data-location="${escapeHtml(location.id)}">رفتن و تعامل</button></div>`).join("")}`;
  root.querySelectorAll("[data-location]").forEach(button=>button.onclick=()=>visitLocation(button.dataset.location));
}

function renderAchievements(root) {
  const definitions = game.progression.achievements;
  root.innerHTML = `<h2>تالار دستاوردها</h2>
    <div class="card">سطح ${game.state.progression.level} — ${game.state.progression.xp} امتیاز تجربه</div>
    <p>ماموریت‌های کامل‌شده: ${game.state.progression.completedMissions}</p>
    ${definitions.map(item=>`<div class="card"><strong>${escapeHtml(item.titleFa)}</strong>
      <span>${game.state.achievements.includes(item.id)?"دریافت‌شده":"قفل"}</span>
      <div>بازکردن: ${item.unlocks.join("، ")}</div></div>`).join("")}
    <p>محتوای بازشده: ${game.state.unlocked.map(escapeHtml).join("، ")}</p>`;
}

function renderCharacter(root) {
  root.innerHTML = `<h2>ظاهر شخصیت</h2><p>رنگ لباس در آواتار سه‌بعدی اعمال می‌شود.</p>
    ${Object.entries(game.character.options()).map(([id,outfit])=>`
      <button type="button" data-outfit="${id}" ${outfit.unlock&&!game.progression.unlocked(outfit.unlock)?"disabled":""}>
        ${escapeHtml(outfit.titleFa)} ${game.state.character.outfitId===id?"✓":""}</button>`).join("")}`;
  root.querySelectorAll("[data-outfit]").forEach(button=>button.onclick=()=>{
    const result=game.character.setOutfit(button.dataset.outfit);
    setStatus(result.ok?"لباس شخصیت تغییر کرد":result.reason);
    scheduleSave();renderCharacter(root);
  });
}

function renderLiving(root) {
  game.animals.update();
  root.innerHTML = `<h2>وسایل نقلیه و حیوانات</h2>
    <h3>وسایل نقلیه من</h3>${game.state.vehicles.length ? game.state.vehicles.map(v=>{
      const spec=catalog.vehicles[v.type];
      return `<div class="card">${escapeHtml(spec?.nameFa||v.type)} — ${v.entered?"داخل خودرو":"پارک‌شده"}
      <button type="button" data-enter-vehicle="${escapeHtml(v.id)}">ورود</button>
      <button type="button" data-exit-vehicle="${escapeHtml(v.id)}">خروج</button>
      ${v.entered?`<div>سرعت ${v.speed.toFixed(1)} — گاز، ترمز و فرمان</div>
        <button type="button" data-drive="${escapeHtml(v.id)}" data-control="forward">گاز</button>
        <button type="button" data-drive="${escapeHtml(v.id)}" data-control="left">چپ</button>
        <button type="button" data-drive="${escapeHtml(v.id)}" data-control="right">راست</button>
        <button type="button" data-drive="${escapeHtml(v.id)}" data-control="brake">ترمز</button>`:""}</div>`;
    }).join(""):"<div class=\"card\">وسایل نقلیه‌ای خریداری نشده است.</div>"}
    <h3>حیوانات باغ</h3>${Object.entries(catalog.animals).map(([id,s])=>`
      <div class="card">${s.nameFa} — قیمت ${s.price} سکه
      <p>${escapeHtml(s.descriptionFa)}</p>
      <button type="button" data-adopt-animal="${id}" ${s.unlock&&!game.progression.unlocked(s.unlock)?"disabled":""}>${s.unlock&&!game.progression.unlocked(s.unlock)?"با پیشرفت باز می‌شود":"پذیرش محلی"}</button></div>`).join("")}
    ${game.state.animals.map(a=>`<div class="card">${escapeHtml(catalog.animals[a.type]?.nameFa||a.type)} — گرسنگی ${a.hunger}
    <button type="button" data-care-animal="${escapeHtml(a.id)}">غذا دادن</button></div>`).join("")}`;
  root.insertAdjacentHTML("afterbegin", '<button type="button" id="visit-pets">رفتن به باغ حیوانات</button>');
  root.querySelector("#visit-pets").onclick=()=>visitLocation("animal-garden");
  root.querySelectorAll("[data-enter-vehicle]").forEach(button=>button.onclick=()=>{
    const entered=game.vehicles.enter(button.dataset.enterVehicle);
    if(entered) engines.moveTo(game.state.worldPosition);
    setStatus(entered?"داخل وسیله شدی":"ورود ممکن نیست");
    scheduleSave(); renderLiving(root);
  });
  root.querySelectorAll("[data-exit-vehicle]").forEach(button=>button.onclick=()=>{
    setStatus(game.vehicles.exit(button.dataset.exitVehicle)?"از وسیله خارج شدی":"خروج ممکن نیست");
    scheduleSave(); renderLiving(root);
  });
  root.querySelectorAll("[data-adopt-animal]").forEach(button=>button.onclick=()=>{
    const r=game.animals.adopt(button.dataset.adoptAnimal);
    setStatus(r.ok?"حیوان پذیرفته شد":r.reason);
    startAnimalTicker(); scheduleSave(); formatCurrency(); renderLiving(root);
  });
  root.querySelectorAll("[data-care-animal]").forEach(button=>button.onclick=()=>{
    const r=game.animals.care(button.dataset.careAnimal);
    setStatus(r?"مراقبت انجام شد":"غذا یا حیوان در دسترس نیست");
    scheduleSave(); renderLiving(root);
  });
  root.querySelectorAll("[data-drive]").forEach(button=>{
    const id=button.dataset.drive;
    const control=button.dataset.control;
    const apply=()=>{
      const controls={
        throttle:control==="forward"?1:0,
        brake:control==="brake"?1:0,
        steering:control==="left"?-1:control==="right"?1:0,
      };
      const vehicle=game.vehicles.drive(id,controls,.08);
      if(vehicle.ok) {
        game.state.worldPosition={...vehicle.vehicle.position,y:1.7};
        engines.moveTo(vehicle.vehicle.position);
        scheduleSave();
      } else setStatus(vehicle.reason);
    };
    button.onpointerdown=event=>{
      event.preventDefault();apply();
      const timer=setInterval(apply,80);
      vehicleIntervals.set(button,timer);
    };
    const stop=()=>{
      clearInterval(vehicleIntervals.get(button));
      vehicleIntervals.delete(button);
      scheduleSave();
    };
    button.onpointerup=stop;button.onpointercancel=stop;button.onpointerleave=stop;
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
  document.getElementById("game-entry").classList.add("hidden");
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
document.getElementById("enter-game").onclick=()=>{
  const selected = document.getElementById("entry-engine").value;
  gameEntered = true;
  document.getElementById("game-entry").classList.add("hidden");
  if (selected !== activeEngine) startEngine(selected);
  else scheduleSave();
};
const directions={ "move-left":"left","move-forward":"forward","move-back":"back","move-right":"right" };
function stopMovement() {
  for (const interval of movementIntervals.values()) clearInterval(interval);
  movementIntervals.clear();
  scheduleSave();
}
function stopVehicleMovement() {
  for (const interval of vehicleIntervals.values()) clearInterval(interval);
  vehicleIntervals.clear();
  scheduleSave();
}
function tickConstruction() {
  if (document.hidden) return;
  const completed = game.construction.advance();
  if (completed.length || game.state.construction.some(object=>object.status==="building")) {
    scheduleSave();
    if (document.getElementById("panel").classList.contains("open")
      && document.getElementById("panel-content").querySelector("#construction-plot")) {
      renderConstruction(document.getElementById("panel-content"));
    }
  }
  if (!game.state.construction.some(object=>object.status==="building")) {
    clearInterval(constructionTimer);
    constructionTimer = 0;
  }
}
let constructionTimer = 0;
let animalTimer = 0;
function startConstructionTicker() {
  if (!constructionTimer) constructionTimer = setInterval(tickConstruction, 1000);
}
function tickAnimals() {
  if (document.hidden) return;
  if (!game.state.animals.length) {
    clearInterval(animalTimer);
    animalTimer = 0;
    return;
  }
  game.animals.update();
  scheduleSave();
}
function startAnimalTicker() {
  if (game.state.animals.length && !animalTimer) animalTimer = setInterval(tickAnimals, 10000);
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
    scheduleSave();
  };
  button.addEventListener("pointerup",stop);
  button.addEventListener("pointercancel",stop);
  button.addEventListener("pointerleave",stop);
}
window.addEventListener("blur", stopMovement);
document.getElementById("interact").onclick=()=>{
  const position=game.state.worldPosition;
  const nearby=game.city.locations()
    .map(location=>({location,distance:Math.hypot(position.x-location.x,position.z-location.z)}))
    .sort((a,b)=>a.distance-b.distance)[0];
  if(nearby&&nearby.distance<22) visitLocation(nearby.location.id);
  else setStatus("مکان تعاملی نزدیک نیست؛ از نقشه مقصدی را انتخاب کن");
};

game.bus.on("worldObjectSelected", object=>{
  if(object.kind==="plot") {
    game.selectedPlotId=object.id;
    openPanel("construction");
  } else if(object.kind==="landmark") visitLocation(object.id);
  else if(object.kind==="construction"||object.kind==="vehicle") openPanel("living");
});
game.bus.on("constructionStarted",()=>{
  startConstructionTicker();
  scheduleSave();
});
game.bus.on("constructionPlaced",()=>{
  game.recordInteraction("construction");
  scheduleSave();
  formatCurrency();
});
game.bus.on("locationVisited",()=>scheduleSave());
game.bus.on("achievementUnlocked",achievement=>setStatus(`دستاورد باز شد: ${achievement.titleFa}`));
game.bus.on("playerLevelUp",progression=>setStatus(`به سطح ${progression.level} رسیدی`));
game.bus.on("vehicleMoved",vehicle=>{
  game.state.worldPosition={...vehicle.position,y:1.7};
});
game.bus.on("propertyOwned",scheduleSave);
game.bus.on("vehicleOwned",scheduleSave);
game.bus.on("animalAdopted",scheduleSave);
game.bus.on("animalCared",()=>game.recordInteraction("animal-care"));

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
    stopVehicleMovement();
    clearInterval(animalTimer); animalTimer=0;
    clearInterval(constructionTimer); constructionTimer=0;
    game.save();
    engines.pause();
  },
  onNativeResume() {
    tickConstruction();
    tickAnimals();
    startConstructionTicker();
    startAnimalTicker();
    engines.resume();
    game.save();
  },
  onNativeNetworkChanged(online) { connectivityText(Boolean(online)); },
  onNativeSave() { return game.save().ok; },
};
document.addEventListener("visibilitychange",()=>{
  if(document.hidden) {
    stopMovement();
    stopVehicleMovement();
    clearInterval(animalTimer); animalTimer=0;
    clearInterval(constructionTimer); constructionTimer=0;
    game.save();
    engines.pause();
    adaptiveMonitorRunning = false;
  } else {
    tickConstruction();
    tickAnimals();
    startConstructionTicker();
    startAnimalTicker();
    engines.resume();
    if (!adaptiveMonitorRunning) {
      adaptiveMonitorRunning = true;
      adaptiveLastFrame = performance.now();
      requestAnimationFrame(adaptiveFrameMonitor);
    }
  }
});
window.addEventListener("pagehide",()=>{ clearInterval(constructionTimer); clearInterval(animalTimer); stopVehicleMovement(); game.save(); engines.destroy(); }, { once: true });
game.bus.on("economyChanged",()=>{
  formatCurrency();
  scheduleSave();
});
game.bus.on("missionStarted",()=>renderMissions(document.getElementById("panel-content")));
game.bus.on("missionCompleted",m=>{
  setStatus(`ماموریت «${m.title}» تکمیل شد`);
  scheduleSave();
});
formatCurrency();
syncGraphicsButtons();
engines.setProfile(game.graphics.profileId);
game.missions.start("welcome");
game.recordInteraction("district", 1, { district: "founders" });
game.construction.advance();
if(game.state.construction.some(object=>object.status==="building")) startConstructionTicker();
startAnimalTicker();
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
window.addEventListener("pageshow", event => {
  if (event.persisted) startEngine(activeEngine);
});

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
