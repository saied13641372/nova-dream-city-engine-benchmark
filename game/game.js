import { GameState } from "./core/GameState.js";
import { EngineRegistry } from "./engine/EngineRegistry.js";
import { catalog } from "./core/catalog.js";

const game = new GameState();
const canvas = document.getElementById("game-canvas");
const engines = new EngineRegistry(canvas, game);
let activeEngine = "babylon";
let saveTimer = 0;

function scheduleSave() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const result = game.save();
    setStatus(result.ok ? "ذخیرهٔ خودکار انجام شد" : `ذخیره نشد: ${result.reason}`);
  }, 250);
}

function setStatus(text) {
  document.getElementById("engine-status").textContent = text;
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
      <div class="card">${catalog.buildings[p.kind]?.nameFa || p.kind} — سطح ${p.level}
      <button type="button" data-upgrade="${p.id}">ارتقا</button>
      <button type="button" data-remove="${p.id}">برداشتن</button></div>`).join("") : "<div class=\"card\">هنوز سازه‌ای ساخته نشده است.</div>"}`;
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
      <div class="card">${catalog.buildings[p.type]?.nameFa}
      <button type="button" data-enter="${p.id}">ورود</button>
      <button type="button" data-leave="${p.id}">خروج</button></div>`).join("") : "<div class=\"card\">هنوز ملکی در مالکیت شما نیست.</div>"}`;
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
  }).join("")}${Object.entries(game.state.furniture).map(([id,n])=>n?`<div class="card">${catalog.furniture[id]?.nameFa||id} — ${n}</div>`:"").join("")}`;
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
      return `<div class="card">${spec?.nameFa||v.type} — ${v.entered?"داخل خودرو":"پارک‌شده"}
      <button type="button" data-enter-vehicle="${v.id}">ورود</button>
      <button type="button" data-exit-vehicle="${v.id}">خروج</button></div>`;
    }).join(""):"<div class=\"card\">وسایل نقلیه‌ای خریداری نشده است.</div>"}
    <h3>حیوانات</h3>${Object.entries(catalog.animals).map(([id,s])=>`
      <div class="card">${s.nameFa} — قیمت ${s.price} سکه
      <button type="button" data-adopt-animal="${id}">پذیرش</button></div>`).join("")}
    ${game.state.animals.map(a=>`<div class="card">${catalog.animals[a.type]?.nameFa||a.type} — گرسنگی ${a.hunger}
    <button type="button" data-care-animal="${a.id}">غذا دادن</button></div>`).join("")}`;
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
  const choice=prompt("موتور را انتخاب کنید:\n1 = Babylon.js\n2 = PlayCanvas\n3 = Wonderland", activeEngine==="babylon"?"1":activeEngine==="playcanvas"?"2":"3");
  const id=choice==="2"?"playcanvas":choice==="3"?"wonderland":"babylon";
  startEngine(id);
};

async function startEngine(id) {
  activeEngine=id;
  setStatus(`در حال شروع ${id}…`);
  try {
    await engines.start(id);
    setStatus(`${id} آماده است`);
  } catch (error) {
    console.error(error);
    setStatus(error.message);
  }
  scheduleSave();
}

document.querySelectorAll(".action-bar button[data-move]").forEach(()=>{});
const directions={ "move-left":"left","move-forward":"forward","move-back":"back","move-right":"right" };
for (const [id,direction] of Object.entries(directions)) {
  const button=document.getElementById(id);
  let hold=null;
  button.addEventListener("pointerdown",e=>{
    e.preventDefault(); engines.move(direction);
    hold=setInterval(()=>engines.move(direction),80);
  });
  const stop=()=>{clearInterval(hold);hold=null};
  button.addEventListener("pointerup",stop);
  button.addEventListener("pointercancel",stop);
  button.addEventListener("pointerleave",stop);
}
document.getElementById("interact").onclick=()=>{
  engines.interact();
  setStatus("تعامل ثبت شد");
  scheduleSave();
};

window.addEventListener("beforeunload",()=>game.save());
document.addEventListener("visibilitychange",()=>{ if(document.hidden) scheduleSave(); });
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
startEngine(activeEngine);

let adaptiveLastFrame = performance.now();
function adaptiveFrameMonitor(now) {
  const frameMs = Math.min(250, now - adaptiveLastFrame);
  adaptiveLastFrame = now;
  if (frameMs > 0) {
    const result = game.adaptiveGraphics.sample(frameMs);
    if (result && result.profileId !== game.graphics.profileId) syncGraphicsButtons();
  }
  requestAnimationFrame(adaptiveFrameMonitor);
}
requestAnimationFrame(adaptiveFrameMonitor);
