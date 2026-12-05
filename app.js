(() => {
"use strict";

/* ---------- Stałe ---------- */
const APP_VERSION = "1.0.2";
const SOULS = {
  boss:     { label: "Boss",             hint: "pokonany boss z duszą", bonus: false },
  greed:    { label: "Dusza Chciwości",  hint: "25¢",                   bonus: true },
  gluttony: { label: "Dusza Obżarstwa",  hint: "10 kart Łupu",          bonus: true },
  guppy:    { label: "Dusza Guppy'ego",  hint: "2 przedmioty Guppy'ego", bonus: true },
  other:    { label: "Inna dusza",       hint: "inna karta duszy",      bonus: true },
};
const WIN_SOULS = 4;
const COLORS = ["#b8322a","#3f6fb0","#3d8a4f","#8a4fb0","#c7792a","#2c8c8c","#b0476f","#6b6b2c"];
const MONTHS = ["sty","lut","mar","kwi","maj","cze","lip","sie","wrz","paź","lis","gru"];
const MONTHS_FULL = ["Styczeń","Luty","Marzec","Kwiecień","Maj","Czerwiec","Lipiec","Sierpień","Wrzesień","Październik","Listopad","Grudzień"];
const SET_ORDER = ["Podstawka", "Requiem"];

/* ---------- Ikonki ---------- */
const SOUL_SVG = (fill = "#c6e4ec") => `<svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 3c11 0 19 8 19 19v27l-5-4-4.5 4.5L29 45l-5 4.5-5-4.5-4.5 4.5L10 45l-5 4V22C5 11 13 3 24 3z" fill="${fill}" stroke="#2a1b13" stroke-width="3.5" stroke-linejoin="round"/><ellipse cx="17" cy="23" rx="3.4" ry="5" fill="#2a1b13"/><ellipse cx="31" cy="23" rx="3.4" ry="5" fill="#2a1b13"/></svg>`;
const EMPTY_SOUL_SVG = `<svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 3c11 0 19 8 19 19v27l-5-4-4.5 4.5L29 45l-5 4.5-5-4.5-4.5 4.5L10 45l-5 4V22C5 11 13 3 24 3z" fill="none" stroke="#6b5442" stroke-width="3" stroke-dasharray="5 4" stroke-linejoin="round"/></svg>`;
const HEART_SVG = `<svg viewBox="0 0 48 54" aria-hidden="true"><path d="M24 46S6 35 4.5 22C3.5 13 9 7 15.5 7c4.5 0 7 2.5 8.5 5.5C25.5 9.5 28 7 32.5 7 39 7 44.5 13 43.5 22 42 35 24 46 24 46z" fill="#b8322a" stroke="#2a1b13" stroke-width="3.5" stroke-linejoin="round"/></svg>`;
const COIN_SVG = `<svg viewBox="0 0 48 54" aria-hidden="true"><ellipse cx="24" cy="28" rx="19" ry="20" fill="#e2aa3b" stroke="#2a1b13" stroke-width="3.5"/><text x="24" y="37" text-anchor="middle" font-family="Caveat Brush, cursive" font-size="26" fill="#2a1b13">¢</text></svg>`;
const CLOCK_SVG = `<svg viewBox="0 0 48 54" aria-hidden="true"><circle cx="24" cy="28" r="19" fill="#ebdcbf" stroke="#2a1b13" stroke-width="3.5"/><path d="M24 16v13l8 5" fill="none" stroke="#2a1b13" stroke-width="3.5" stroke-linecap="round"/></svg>`;
const soulIcon = (type) => SOUL_SVG(type === "boss" ? "#e9b9b2" : type === "greed" ? "#e2aa3b" : "#c6e4ec");

/* ---------- Pomocnicze ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clone = (o) => JSON.parse(JSON.stringify(o ?? null));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const fmtDur = (sec) => { sec = Math.max(0, Math.round(sec || 0)); const h = Math.floor(sec / 3600), m = Math.round((sec % 3600) / 60); return h ? `${h} h ${String(m).padStart(2, "0")} min` : `${m} min`; };
const fmtClock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), x = s % 60; return (h ? h + ":" + String(m).padStart(2, "0") : String(m)) + ":" + String(x).padStart(2, "0"); };
const fmtDate = (iso) => { if (!iso) return "—"; const [y, m, d] = iso.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
const pl = (n, one, few, many) => { const a = Math.abs(n) % 100, b = a % 10; if (n === 1) return one; if (b >= 2 && b <= 4 && (a < 12 || a > 14)) return few; return many; };
const safeImg = (u) => typeof u === "string" && /^data:image\/(png|jpe?g|webp|gif);base64,/.test(u) ? u : "";
const safeColor = (c) => /^#[0-9a-f]{6}$/i.test(c || "") ? c : "#b8322a";
const slug = (s) => (s || "").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40) || "postac";

function toast(msg) {
  const root = $("#toast-root");
  root.innerHTML = `<div class="toast">${esc(msg)}</div>`;
  clearTimeout(toast.t); toast.t = setTimeout(() => { root.innerHTML = ""; }, 3600);
}

/* ---------- Magazyn danych: Firebase (wspólna baza, działa offline) albo tryb próbny w telefonie ---------- */
const FB_VER = "10.12.2";
const FB_BASE = `https://www.gstatic.com/firebasejs/${FB_VER}/`;
const CFG = window.KRONIKA_FIREBASE || {};
const firebaseReady = !!(CFG.apiKey && CFG.projectId && !/WKLEJ/i.test(String(CFG.apiKey)));
const JOIN_KEY = "kronika-joined";
const isJoined = () => { try { return localStorage.getItem(JOIN_KEY) === "1"; } catch { return false; } };

const Store = (() => {
  let fs = null, am = null, db = null, auth = null, mem = {};
  const LK = "kronika-czterech-dusz-local";
  const subs = new Set(), pendingBy = new Map();
  const loadLocal = () => { try { mem = JSON.parse(localStorage.getItem(LK) || "{}") || {}; } catch { mem = {}; } };
  const saveLocal = () => { try { localStorage.setItem(LK, JSON.stringify(mem)); } catch {} };
  const ping = () => subs.forEach(f => f());
  const track = (key, meta) => { pendingBy.set(key, !!meta.hasPendingWrites); Store.pending = [...pendingBy.values()].some(Boolean); setStatus(); };
  const remoteErr = (e) => onWriteError(e);
  return {
    shared: false, pending: false, uid: null,
    async init() {
      if (!firebaseReady) { loadLocal(); return; }
      const [app, f, a] = await Promise.all([import(FB_BASE + "firebase-app.js"), import(FB_BASE + "firebase-firestore.js"), import(FB_BASE + "firebase-auth.js")]);
      fs = f; am = a;
      const fbApp = app.initializeApp(CFG);
      try { db = fs.initializeFirestore(fbApp, { localCache: fs.persistentLocalCache({ tabManager: fs.persistentMultipleTabManager() }) }); }
      catch { db = fs.getFirestore(fbApp); }
      auth = am.getAuth(fbApp);
      const user = await new Promise(res => { const un = am.onAuthStateChanged(auth, u => { un(); res(u); }); });
      this.uid = user ? user.uid : null;
      this.shared = true;
    },
    /* Dołączenie do grupy: wymaga internetu. Reguły bazy przepuszczają tylko poprawny kod. */
    async join(code) {
      if (!auth.currentUser) { const c = await am.signInAnonymously(auth); this.uid = c.user.uid; }
      else this.uid = auth.currentUser.uid;
      await fs.setDoc(fs.doc(db, "members", this.uid), { code, joinedAt: Date.now() });
    },
    watchColl(name, cb, err) {
      if (db) return fs.onSnapshot(fs.collection(db, name), { includeMetadataChanges: true }, s => { track(name, s.metadata); cb(s.docs.map(d => ({ ...d.data(), id: d.id })), s.metadata); }, err);
      const f = () => cb(Object.entries(mem).filter(([p]) => p.startsWith(name + "/")).map(([p, v]) => ({ ...clone(v), id: p.slice(name.length + 1) })), { fromCache: false });
      subs.add(f); f(); return () => subs.delete(f);
    },
    watchDoc(path, cb, err) {
      if (db) return fs.onSnapshot(fs.doc(db, path), { includeMetadataChanges: true }, s => { track(path, s.metadata); cb(s.exists() ? s.data() : null, s.metadata); }, err);
      const f = () => cb(mem[path] ? clone(mem[path]) : null, { fromCache: false });
      subs.add(f); f(); return () => subs.delete(f);
    },
    /* Firebase zapisuje od razu w telefonie i sam wysyła zmiany, gdy jest internet (także po ponownym otwarciu aplikacji). */
    async set(path, data) { if (db) { fs.setDoc(fs.doc(db, path), data).catch(remoteErr); return; } mem[path] = clone(data); saveLocal(); ping(); },
    async del(path) { if (db) { fs.deleteDoc(fs.doc(db, path)).catch(remoteErr); return; } delete mem[path]; saveLocal(); ping(); },
  };
})();

/* ---------- Status zapisu ---------- */
let lastWriteError = false;
function setStatus() {
  const el = $("#status"); if (!el) return;
  let cls = "status", txt = "zsynchronizowane";
  if (!Store.shared) { cls += " local"; txt = firebaseReady ? "łączenie…" : "tryb próbny: tylko to urządzenie"; }
  else if (!navigator.onLine) { cls = "status err"; txt = Store.pending ? "offline · zmiany poczekają na internet" : "offline · wszystko zapisane w telefonie"; }
  else if (Store.pending) { cls = "status busy"; txt = "wysyłam zmiany…"; }
  else if (lastWriteError) { cls = "status err"; txt = "ostatni zapis się nie udał"; }
  el.className = cls; el.textContent = txt;
}
window.addEventListener("online", setStatus);
window.addEventListener("offline", setStatus);

function guardWrite() {
  if (state.demo) { toast("To tylko przykład. Wróć do waszych danych, żeby zapisywać."); return false; }
  return true;
}
async function save(path, data, okMsg) {
  if (!guardWrite()) return false;
  try { await Store.set(path, data); if (okMsg) toast(okMsg); return true; }
  catch (e) { onWriteError(e); return false; }
}
async function remove(path, okMsg) {
  if (!guardWrite()) return false;
  try { await Store.del(path); if (okMsg) toast(okMsg); return true; }
  catch (e) { onWriteError(e); return false; }
}
function onWriteError(e) {
  lastWriteError = true; setStatus();
  const c = e && e.code;
  toast(c === "permission-denied" ? "Baza odrzuciła zapis. Dołącz ponownie kodem grupy w Ustawieniach."
    : c === "resource-exhausted" ? "Przekroczono dzienny limit bazy. Spróbuj jutro."
    : "Nie udało się zapisać. Spróbuj ponownie.");
}

/* ---------- Stan ---------- */
const state = {
  players: [], games: [], characters: [], live: null, liveSeatRows: [],
  loaded: { players: false, games: false, characters: false, live: false, liveSeats: false },
  slow: false, demo: false, needJoin: false, installPrompt: null,
  route: "stol",
  year: String(new Date().getFullYear()),
  setup: { seats: [], excluded: [] },
  openMenu: null, confirmDel: null,
};
try { const d = JSON.parse(localStorage.getItem("kronika-setup") || "null"); if (d && Array.isArray(d.seats)) state.setup = { excluded: [], ...d }; } catch {}
const saveSetup = () => { try { localStorage.setItem("kronika-setup", JSON.stringify(state.setup)); } catch {} };

const D = () => state.demo ? DEMO : state;
const playerById = (id) => D().players.find(p => p.id === id);
const pname = (id) => playerById(id)?.name || "Usunięty gracz";

/* Postacie */
function sortedChars() {
  const so = (s) => { const i = SET_ORDER.indexOf(s); return i < 0 ? 99 : i; };
  return [...state.characters].sort((a, b) => so(a.set) - so(b.set) || (a.set || "").localeCompare(b.set || "", "pl") || (a.order ?? 999) - (b.order ?? 999) || (a.name || "").localeCompare(b.name || "", "pl"));
}
function charSets() { const out = []; sortedChars().forEach(c => { const s = c.set || "Inne"; if (!out.includes(s)) out.push(s); }); return out; }
const charByName = (n) => n ? state.characters.find(c => c.name === n) : null;
const itemPrompt = (n) => charByName(n)?.needsItem ? "Jaki przedmiot wybrał(a)? (wymagane przy tej postaci)" : "Przedmiot / notatka (opcjonalnie)";

/* Partia na żywo: meta w live/current, każdy gracz w liveSeats/<id> (mniej kolizji przy zapisie z wielu telefonów) */
function liveSeats() {
  const L = state.live; if (!L) return [];
  return (L.order || []).map(pid => {
    const r = state.liveSeatRows.find(x => x.id === pid && x.gameId === L.gameId);
    return { playerId: pid, character: r?.character || "", item: r?.item || "", souls: r?.souls || [] };
  });
}
function liveElapsed(L) { if (!L) return 0; return (L.pausedAt || Date.now()) - L.startedAt - (L.pausedTotal || 0); }

/* ---------- Przykładowe dane (tylko podgląd, nie zapisywane) ---------- */
const DEMO = (() => {
  const players = [
    { id: "d1", name: "Ola", color: COLORS[0] }, { id: "d2", name: "Kuba", color: COLORS[1] },
    { id: "d3", name: "Magda", color: COLORS[2] }, { id: "d4", name: "Tomek", color: COLORS[3] },
    { id: "d5", name: "Zosia", color: COLORS[4] },
  ];
  const names = ["Isaac","Maggy","Kain","Judasz","Samson","Ewa","Lilith","Eden","Łazarz","Betania","Zbieracz","Dzikus","Fanatyk","Oszust"];
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pick = (a) => a[Math.floor(rnd() * a.length)];
  const y = new Date().getFullYear(), games = [];
  for (let i = 0; i < 26; i++) {
    const month = Math.min(11, Math.floor(i / 2.3));
    const date = `${y}-${String(month + 1).padStart(2, "0")}-${String(1 + Math.floor(rnd() * 27)).padStart(2, "0")}`;
    const n = 3 + Math.floor(rnd() * 3);
    const ps = [...players].sort(() => rnd() - .5).slice(0, n);
    const chars = [...names].sort(() => rnd() - .5);
    const winIdx = Math.floor(rnd() * n);
    const seats = ps.map((p, k) => {
      const cnt = k === winIdx ? 4 : Math.floor(rnd() * 4);
      const souls = Array.from({ length: cnt }, () => ({ type: rnd() < .62 ? "boss" : pick(["greed", "gluttony", "guppy"]) }));
      return { playerId: p.id, character: chars[k], item: chars[k] === "Eden" ? pick(["Kość K6", "Księga Beliala"]) : "", souls };
    });
    games.push({ id: "g" + i, date, durationSec: 2400 + Math.floor(rnd() * 5400), seats, winnerId: seats[winIdx].playerId, notes: "" });
  }
  return { players, games };
})();

/* ---------- Statystyki ---------- */
function computeStats(games) {
  const byP = new Map();
  const P = (id) => { if (!byP.has(id)) byP.set(id, { id, games: 0, wins: 0, souls: 0, bonus: 0, chars: {} }); return byP.get(id); };
  const chars = {}, soulTypes = {}, months = Array(12).fill(0);
  let total = 0, longest = null, shortest = null;
  for (const g of games) {
    total += g.durationSec || 0;
    if (g.durationSec && (!longest || g.durationSec > longest.durationSec)) longest = g;
    if (g.durationSec && (!shortest || g.durationSec < shortest.durationSec)) shortest = g;
    const m = Number((g.date || "").slice(5, 7)); if (m) months[m - 1]++;
    for (const s of g.seats || []) {
      const r = P(s.playerId); r.games++;
      const win = s.playerId === g.winnerId; if (win) r.wins++;
      const souls = s.souls || [];
      r.souls += souls.length;
      for (const so of souls) { soulTypes[so.type] = (soulTypes[so.type] || 0) + 1; if (SOULS[so.type]?.bonus) r.bonus++; }
      if (s.character) {
        r.chars[s.character] = (r.chars[s.character] || 0) + 1;
        const c = chars[s.character] || (chars[s.character] = { name: s.character, played: 0, wins: 0 });
        c.played++; if (win) c.wins++;
      }
    }
  }
  const ranking = [...byP.values()].map(r => ({ ...r, pct: r.games ? r.wins / r.games : 0, fav: Object.entries(r.chars).sort((a, b) => b[1] - a[1])[0]?.[0] || "—" }))
    .sort((a, b) => b.wins - a.wins || b.pct - a.pct || b.souls - a.souls);
  return { ranking, chars: Object.values(chars).sort((a, b) => b.played - a.played || b.wins - a.wins), soulTypes, months, total, longest, shortest, count: games.length };
}
const gamesInYear = (games, y) => y === "all" ? games : games.filter(g => (g.date || "").startsWith(y));

/* ---------- Render ---------- */
let pendingRender = false;
function scheduleRender() {
  const a = document.activeElement;
  if (a && $("#view").contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { pendingRender = true; return; }
  render();
}
document.addEventListener("focusout", () => { if (pendingRender) setTimeout(() => { const a = document.activeElement; if (pendingRender && !(a && $("#view").contains(a) && /INPUT|TEXTAREA|SELECT/.test(a.tagName))) { pendingRender = false; render(); } }, 0); });

function render() {
  document.querySelectorAll("nav.tabs a").forEach(a => a.setAttribute("aria-current", a.getAttribute("href") === "#" + state.route ? "page" : "false"));
  renderBanner();
  const v = $("#view"), r = state.route;
  $("nav.tabs").hidden = !!(state.needJoin || state.initError);
  if (state.initError) { v.innerHTML = emptyCard("Nie mogę uruchomić kroniki", "Przy pierwszym uruchomieniu potrzebny jest internet, żeby aplikacja zapisała się w telefonie. Połącz się z siecią i otwórz ją ponownie.", ""); return; }
  if (state.needJoin) { v.innerHTML = viewJoin(); setTimeout(() => $("#join-code")?.focus(), 0); return; }
  v.innerHTML = r === "ustawienia" ? viewSettings() : r === "historia" ? viewHistory() : r === "statystyki" ? viewStats() : r === "gracze" ? viewPlayers() : r === "postacie" ? viewChars() : viewTable();
  tick();
}

function renderBanner() {
  let html = "";
  if (state.demo) html = `<div class="banner demo"><span>Oglądasz przykładowe dane. Nic tutaj nie jest zapisywane.</span><button class="btn small gold" data-act="demo-off">Wróć do naszych danych</button></div>`;
  else if (!firebaseReady) html = `<div class="banner warn"><span>Tryb próbny: aplikacja nie jest jeszcze połączona z bazą Firebase, więc dane zostają tylko na tym urządzeniu. Uzupełnij plik firebase-config.js (patrz instrukcja).</span></div>`;
  else if (state.slow && !(state.loaded.players && state.loaded.games)) html = `<div class="banner"><span>Nie mogę jeszcze połączyć się z kroniką. Dane pojawią się, gdy wróci połączenie.</span></div>`;
  $("#banner").innerHTML = html;
}

function avatar(p, cls = "") {
  if (!p) return `<span class="ava ${cls}" style="--c:#6b5442">?</span>`;
  const img = safeImg(p.avatar);
  return `<span class="ava ${cls}" style="--c:${safeColor(p.color)}">${img ? `<img src="${esc(img)}" alt="">` : esc((p.name || "?").trim().slice(0, 1).toUpperCase())}</span>`;
}
function emptyCard(title, text, buttons = "") {
  return `<div class="card empty">${SOUL_SVG()}<h3>${title}</h3><p class="muted">${text}</p><div class="row" style="justify-content:center">${buttons}</div></div>`;
}

/* ===== Liderzy ===== */
function leadersCard(opts = {}) {
  const src = D();
  const y = opts.year || String(new Date().getFullYear());
  const games = gamesInYear(src.games, y);
  const title = y === "all" ? "Liderzy wszech czasów" : `Liderzy ${y}`;
  if (!games.length) return `<div class="card leaders"><h3>${title}</h3><p class="muted" style="margin:0">Po pierwszej zapisanej partii w ${y === "all" ? "kronice" : y + " roku"} pojawi się tu podium.</p></div>`;
  const rk = computeStats(games).ranking;
  const top = rk.slice(0, 3), rest = rk.slice(3);
  const order = [1, 0, 2].filter(i => top[i]);
  const pod = (r, i) => `<div class="pod p${i + 1}">${avatar(playerById(r.id), i === 0 ? "xl" : "lg")}<div class="nm">${esc(pname(r.id))}</div><div class="meta">${r.wins} ${pl(r.wins, "wygrana", "wygrane", "wygranych")} · ${Math.round(r.pct * 100)}%</div><div class="step">${i + 1}</div></div>`;
  return `<div class="card leaders">
    <div class="row" style="justify-content:space-between"><h3>${title}</h3><span class="muted" style="font-size:15px">${games.length} ${pl(games.length, "partia", "partie", "partii")} · kolejność: wygrane, potem % wygranych</span></div>
    <div class="podium" style="grid-template-columns:repeat(${order.length}, minmax(0,1fr))">${order.map(i => pod(top[i], i)).join("")}</div>
    <div class="podium-base"></div>
    ${rest.length ? `<div class="rest">${rest.map((r, k) => `<div class="r"><span class="rank">${k + 4}</span>${avatar(playerById(r.id), "sm")}<span>${esc(pname(r.id))}</span><span class="val">${r.wins} / ${r.games} · ${Math.round(r.pct * 100)}%</span></div>`).join("")}</div>` : ""}
  </div>`;
}

/* ===== Stół ===== */
function viewTable() {
  if (state.demo) return leadersCard() + emptyCard("Stół w przykładzie jest pusty", "Przykład pokazuje liderów, historię i statystyki.", `<a class="btn" href="#statystyki">Zobacz statystyki</a>`);
  if (!state.loaded.live || !state.loaded.players || !state.loaded.characters) return `<div class="loading">Rozkładamy karty…</div>`;
  return state.live ? viewLive() + leadersCard() : leadersCard() + viewSetup();
}

function charOptions(selected) {
  let html = `<option value="">— wybierz postać —</option>`;
  for (const set of charSets()) {
    html += `<optgroup label="${esc(set)}">` + sortedChars().filter(c => (c.set || "Inne") === set).map(c => `<option value="${esc(c.name)}"${c.name === selected ? " selected" : ""}>${esc(c.name)}</option>`).join("") + `</optgroup>`;
  }
  html += `<option value="__other"${selected && !charByName(selected) ? " selected" : ""}>Inna postać (wpisz)…</option>`;
  return html;
}

function viewSetup() {
  const S = state.setup, players = state.players;
  if (!players.length) return `<div class="section-head"><h2>Nowa partia</h2></div>` +
    emptyCard("Najpierw dodajcie graczy", "Każdy z was dostanie swoją kartę ze zdjęciem. Potem wybierzecie, kto dziś gra, i wylosujecie postacie.", `<a class="btn red" href="#gracze">Dodaj graczy</a>`);
  S.seats = S.seats.filter(s => playerById(s.playerId));
  const chosen = new Set(S.seats.map(s => s.playerId));
  const sets = charSets();
  return `
  <div class="section-head"><h2>Nowa partia</h2><button class="btn small ghost" data-act="manual-add">Dopisz rozegraną partię</button></div>
  <div class="card">
    <h3>Kto dziś gra?</h3>
    <p class="muted" style="margin:4px 0 10px">Kliknij gracza, żeby posadzić go przy stole.</p>
    <div class="chips">${players.map(p => `<button class="chip" aria-pressed="${chosen.has(p.id)}" data-act="toggle-seat" data-id="${esc(p.id)}">${avatar(p, "sm")}${esc(p.name)}</button>`).join("")}</div>
  </div>
  ${S.seats.length ? `
  <div class="row" style="justify-content:space-between">
    <div class="row" style="gap:6px 14px;color:var(--muted)"><span>losuj z:</span>${sets.map((s, k) => `<label class="check"><input type="checkbox" id="set-${k}" data-set="${esc(s)}" ${S.excluded.includes(s) ? "" : "checked"}>${esc(s)}</label>`).join("") || `<a href="#postacie" style="color:var(--gold)">najpierw dodaj postacie</a>`}</div>
    <div class="row"><button class="btn" data-act="roll-all">Losuj postacie wszystkim</button><button class="btn red" data-act="start">Zaczynamy! (włącz timer)</button></div>
  </div>
  <div class="seats">${S.seats.map((s, i) => seatSetupCard(s, i)).join("")}</div>` : ""}`;
}

function seatSetupCard(s, i) {
  const p = playerById(s.playerId), known = charByName(s.character), custom = s.character && !known;
  return `<div class="card">
    <div class="seat-head">${avatar(p)}<span class="name">${esc(p.name)}</span></div>
    <div class="seat-grid">
      <div class="charline">
        <label class="field"><span>Postać</span><select id="char-${i}" data-act="set-char" data-i="${i}">${charOptions(s.character)}</select></label>
        <button class="btn small" data-act="roll-one" data-i="${i}">Losuj</button>
      </div>
      ${custom || s._other ? `<label class="field"><span>Nazwa postaci</span><input type="text" id="custom-${i}" data-act="set-custom" data-i="${i}" value="${esc(custom ? s.character : "")}" placeholder="np. postać z innego dodatku"></label>` : ""}
      ${known ? `<div class="charinfo">Przedmiot startowy: ${esc(known.item || "—")}${known.needsItem ? `<span class="tag">dopisz przedmiot</span>` : ""}</div>` : ""}
      <label class="field"><span>Przedmiot / notatka</span><input type="text" id="item-${i}" data-act="set-item" data-i="${i}" value="${esc(s.item || "")}" placeholder="${esc(itemPrompt(s.character))}"></label>
    </div>
  </div>`;
}

function rollChar(exclude) {
  const ex = state.setup.excluded || [];
  const pool = state.characters.filter(c => c.active !== false && !ex.includes(c.set || "Inne") && !exclude.has(c.name));
  return pool.length ? pool[Math.floor(Math.random() * pool.length)].name : "";
}

function viewLive() {
  const L = state.live, seats = liveSeats();
  const leaders = seats.filter(s => s.souls.length >= WIN_SOULS);
  return `
  <div class="section-head"><h2>Partia trwa</h2><span class="hint">rozpoczęta ${esc(fmtDate(L.date))} · widzą ją wszyscy z kroniki</span></div>
  ${leaders.length ? `<div class="winbar"><span>${leaders.map(s => esc(pname(s.playerId))).join(" i ")} ${leaders.length > 1 ? "mają" : "ma"} ${WIN_SOULS} dusze!</span><button class="btn red" data-act="finish">Zakończ i zapisz</button></div>` : ""}
  <div class="card timer-card">
    <div>
      <div class="timer ${L.pausedAt ? "paused" : ""}" id="timer">${fmtClock(liveElapsed(L))}</div>
      <div class="muted">${L.pausedAt ? "pauza (np. na pizzę)" : "czas gry"}</div>
    </div>
    <div class="row">
      ${L.pausedAt ? `<button class="btn gold" data-act="resume">Wznów</button>` : `<button class="btn" data-act="pause">Pauza</button>`}
      <button class="btn red" data-act="finish">Zakończ grę</button>
      <button class="btn small ghost" data-act="cancel-live">Anuluj partię</button>
    </div>
  </div>
  <div class="seats">${seats.map(seatLiveCard).join("")}</div>`;
}

function seatLiveCard(s) {
  const p = playerById(s.playerId), souls = s.souls, known = charByName(s.character), pid = esc(s.playerId);
  const slots = Array.from({ length: WIN_SOULS }, (_, k) => k < souls.length ? soulIcon(souls[k].type) : EMPTY_SOUL_SVG).join("");
  const menuOpen = state.openMenu === s.playerId;
  return `<div class="card">
    <div class="seat-head">${avatar(p)}<div style="min-width:0"><div class="name">${esc(p ? p.name : "Usunięty gracz")}</div>
      <div class="muted">${esc(s.character || "bez postaci")}${s.item ? " · " + esc(s.item) : known?.needsItem ? ` <span class="tag">brak przedmiotu</span>` : ""}
      <button class="btn small ghost" style="padding:0 6px;margin-left:4px" data-act="edit-live-seat" data-pid="${pid}" aria-label="Zmień postać lub przedmiot">✎</button></div></div></div>
    <div class="souls-slots" aria-label="${souls.length} z ${WIN_SOULS} dusz">${slots}${souls.length > WIN_SOULS ? `<b style="font-family:var(--display);font-size:26px">+${souls.length - WIN_SOULS}</b>` : ""}</div>
    <div class="soul-list">${souls.map((so, k) => `<span class="soul-chip ${so.type === "boss" ? "boss" : ""}">${soulIcon(so.type)}${esc(SOULS[so.type]?.label || "Dusza")}<button data-act="del-soul" data-pid="${pid}" data-k="${k}" aria-label="Usuń duszę">×</button></span>`).join("") || `<span class="muted">jeszcze bez dusz</span>`}</div>
    <div class="row" style="margin-top:10px"><button class="btn small ${menuOpen ? "gold" : ""}" data-act="soul-menu" data-pid="${pid}">+ Dusza</button></div>
    ${menuOpen ? `<div class="menu">${Object.entries(SOULS).map(([k, v]) => `<button class="btn small" data-act="add-soul" data-pid="${pid}" data-type="${k}">${esc(v.label)} <span class="muted">· ${esc(v.hint)}</span></button>`).join("")}</div>` : ""}
  </div>`;
}

/* ===== Historia ===== */
function viewHistory() {
  const src = D();
  if (!state.demo && !state.loaded.games) return `<div class="loading">Przeglądamy stare karty…</div>`;
  const games = [...src.games].sort((a, b) => (b.date || "").localeCompare(a.date || "") || (b.createdAt || 0) - (a.createdAt || 0));
  const tools = state.demo ? "" : `<button class="btn red" data-act="manual-add">Dopisz partię</button>${games.length ? `<button class="btn small" data-act="export-csv">Tabela (CSV)</button><button class="btn small" data-act="export-json">Kopia zapasowa</button>` : ""}`;
  const head = `<div class="section-head"><h2>Historia partii</h2><div class="row">${tools}</div></div>`;
  if (!games.length) return head + emptyCard("Jeszcze żadnej partii", "Rozegrajcie grę na zakładce Stół albo dopiszcie wcześniejsze partie z Messengera.", `<button class="btn red" data-act="manual-add">Dopisz partię</button><button class="btn" data-act="demo-on">Pokaż przykład</button>`);
  let out = head, lastMonth = null;
  for (const g of games) {
    const mk = (g.date || "").slice(0, 7);
    if (mk !== lastMonth) { lastMonth = mk; const [y, m] = mk.split("-").map(Number); out += `<div class="month">${m ? MONTHS_FULL[m - 1] + " " + y : "Bez daty"}</div>`; }
    out += gameCard(g);
  }
  return out;
}

function gameCard(g) {
  const seats = g.seats || [], confirm = state.confirmDel === g.id;
  return `<div class="card game">
    <div class="game-top">
      <span class="date">${esc(fmtDate(g.date))}</span>
      <span class="muted">${esc(fmtDur(g.durationSec))} · ${seats.length} ${pl(seats.length, "gracz", "graczy", "graczy")}${g.winnerId ? ` · <span class="crown">wygrywa ${esc(pname(g.winnerId))}</span>` : ""}</span>
    </div>
    <div class="game-seats">${seats.map(s => `<div class="gs ${s.playerId === g.winnerId ? "win" : ""}">${avatar(playerById(s.playerId), "sm")}<div class="who"><b>${esc(pname(s.playerId))}</b><span>${esc(s.character || "—")}${s.item ? " · " + esc(s.item) : ""} · <span class="souln">${SOUL_SVG()}${(s.souls || []).length}</span></span></div></div>`).join("")}</div>
    ${g.notes ? `<div class="muted">„${esc(g.notes)}”</div>` : ""}
    ${state.demo ? "" : `<div class="row">
      <button class="btn small" data-act="edit-game" data-id="${esc(g.id)}">Edytuj</button>
      ${confirm ? `<button class="btn small red" data-act="del-game-yes" data-id="${esc(g.id)}">Na pewno usunąć?</button><button class="btn small ghost" data-act="del-game-no">Nie</button>` : `<button class="btn small ghost" data-act="del-game" data-id="${esc(g.id)}">Usuń</button>`}
    </div>`}
  </div>`;
}

/* ===== Statystyki ===== */
function viewStats() {
  const src = D();
  if (!state.demo && !state.loaded.games) return `<div class="loading">Liczymy dusze…</div>`;
  const cy = String(new Date().getFullYear());
  const years = [...new Set([cy, ...src.games.map(g => (g.date || "").slice(0, 4)).filter(Boolean)])].sort().reverse();
  if (state.year !== "all" && !years.includes(state.year)) state.year = cy;
  const games = gamesInYear(src.games, state.year);
  const head = `<div class="section-head"><h2>Statystyki ${state.year === "all" ? "z całej historii" : state.year}</h2>
    <div class="years">${years.map(y => `<button class="btn small ${state.year === y ? "red" : ""}" data-act="year" data-y="${y}">${y}</button>`).join("")}<button class="btn small ${state.year === "all" ? "red" : ""}" data-act="year" data-y="all">Wszystko</button></div></div>`;
  if (!games.length) return head + emptyCard("Brak partii w tym okresie", "Gdy zapiszecie pierwsze partie, zobaczycie tu ranking, ulubione postacie i rekordy roku.", state.demo ? "" : `<button class="btn" data-act="demo-on">Pokaż przykład</button>`);
  const st = computeStats(games);
  const maxChar = Math.max(1, ...st.chars.map(c => c.played)), maxMonth = Math.max(1, ...st.months);
  const topChar = [...st.chars].filter(c => c.played >= 2).sort((a, b) => b.wins / b.played - a.wins / a.played || b.played - a.played)[0];
  return head + leadersCard({ year: state.year }) + `
  <div class="kpis">
    <div class="card kpi"><div class="v">${st.count}</div><div class="l">${pl(st.count, "partia", "partie", "partii")}</div></div>
    <div class="card kpi"><div class="v">${Math.round(st.total / 3600)} h</div><div class="l">razem przy stole</div></div>
    <div class="card kpi"><div class="v">${esc(fmtDur(st.total / st.count))}</div><div class="l">średnio na partię</div></div>
    <div class="card kpi"><div class="v">${Object.values(st.soulTypes).reduce((a, b) => a + b, 0)}</div><div class="l">zdobytych dusz</div></div>
  </div>
  <div class="card">
    <h3>Pełny ranking</h3>
    <div class="tbl-wrap"><table>
      <thead><tr><th></th><th>Gracz</th><th class="num">Partie</th><th class="num">Wygrane</th><th>% wygranych</th><th class="num">Dusze</th><th class="num">Darmowe</th><th>Ulubiona postać</th></tr></thead>
      <tbody>${st.ranking.map((r, i) => `<tr>
        <td class="rank">${i + 1}</td>
        <td><span class="pname">${avatar(playerById(r.id), "sm")}${esc(pname(r.id))}</span></td>
        <td class="num">${r.games}</td><td class="num">${r.wins}</td>
        <td><div class="row" style="gap:8px;flex-wrap:nowrap"><div class="bar" style="flex:1"><i style="width:${Math.round(r.pct * 100)}%"></i></div><span style="font-variant-numeric:tabular-nums;min-width:3ch;text-align:right">${Math.round(r.pct * 100)}%</span></div></td>
        <td class="num">${r.souls}</td><td class="num">${r.bonus}</td><td>${esc(r.fav)}</td></tr>`).join("")}</tbody>
    </table></div>
    <p class="muted" style="margin:8px 0 0;font-size:15px">„Darmowe” to dusze bonusowe (Chciwość, Obżarstwo, Guppy i inne), a nie z bossów.</p>
  </div>
  <div class="grid2">
    <div class="card">
      <h3>Postacie</h3>
      <p class="muted" style="margin:2px 0 12px;font-size:15px">ile razy grana · ile razy wygrała</p>
      <div class="hbars">${st.chars.slice(0, 12).map(c => `<div class="hbar"><span class="lab">${esc(c.name)}</span><div class="bar"><i style="width:${Math.round(c.played / maxChar * 100)}%"></i></div><span class="val">${c.played}× · ${c.wins} ${pl(c.wins, "wygrana", "wygrane", "wygranych")}</span></div>`).join("")}</div>
      ${st.chars.length > 12 ? `<p class="muted" style="margin:10px 0 0;font-size:15px">i ${st.chars.length - 12} innych</p>` : ""}
    </div>
    <div class="card">
      <h3>Rekordy</h3>
      <div class="facts" style="margin-top:12px">
        ${st.ranking[0] ? `<div class="fact">${HEART_SVG}<span><b>${esc(pname(st.ranking[0].id))}</b> prowadzi z ${st.ranking[0].wins} ${pl(st.ranking[0].wins, "wygraną", "wygranymi", "wygranymi")}</span></div>` : ""}
        ${st.longest ? `<div class="fact">${CLOCK_SVG}<span>Najdłuższa partia: <b>${esc(fmtDur(st.longest.durationSec))}</b> (${esc(fmtDate(st.longest.date))})</span></div>` : ""}
        ${st.shortest ? `<div class="fact">${CLOCK_SVG}<span>Najkrótsza partia: <b>${esc(fmtDur(st.shortest.durationSec))}</b> (${esc(fmtDate(st.shortest.date))})</span></div>` : ""}
        ${topChar ? `<div class="fact">${SOUL_SVG()}<span>Najskuteczniejsza postać: <b>${esc(topChar.name)}</b>, ${topChar.wins} z ${topChar.played} wygranych</span></div>` : ""}
        ${st.soulTypes.greed ? `<div class="fact">${COIN_SVG}<span>Duszę Chciwości (25¢) zdobyto ${st.soulTypes.greed} ${pl(st.soulTypes.greed, "raz", "razy", "razy")}</span></div>` : ""}
      </div>
    </div>
  </div>
  <div class="grid2">
    <div class="card">
      <h3>Rodzaje dusz</h3>
      <div class="soultypes" style="margin-top:12px">${Object.entries(SOULS).map(([k, v]) => `<div class="st">${soulIcon(k)}<div><b>${st.soulTypes[k] || 0}</b><div class="muted" style="font-size:15px">${esc(v.label)}</div></div></div>`).join("")}</div>
    </div>
    ${state.year !== "all" ? `<div class="card">
      <h3>Partie w miesiącach</h3>
      <div class="months">${st.months.map((n, i) => `<div class="m"><span class="n">${n || ""}</span><div class="col" style="height:${Math.round(n / maxMonth * 100)}%"></div><span>${MONTHS[i]}</span></div>`).join("")}</div>
    </div>` : ""}
  </div>`;
}

/* ===== Postacie ===== */
function viewChars() {
  if (state.demo) return emptyCard("Postacie są tylko w waszych danych", "Wróć do waszych danych, żeby przeglądać i edytować postacie.", `<button class="btn gold" data-act="demo-off">Wróć do naszych danych</button>`);
  if (!state.loaded.characters) return `<div class="loading">Tasujemy karty postaci…</div>`;
  const head = `<div class="section-head"><h2>Postacie</h2><div class="row"><button class="btn small ghost" data-act="load-default-chars">Uzupełnij z listy</button><button class="btn red" data-act="add-char">Dodaj postać</button></div></div>`;
  if (!state.characters.length) return head + emptyCard("Brak postaci w kronice", "Wczytaj gotową listę 30 postaci z podstawki i Requiem albo dodaj własne. Pojawią się w losowaniu i w statystykach.", `<button class="btn red" data-act="load-default-chars">Wczytaj 30 postaci</button><button class="btn" data-act="add-char">Dodaj własną postać</button>`);
  const played = {}, wins = {};
  state.games.forEach(g => (g.seats || []).forEach(s => { if (!s.character) return; played[s.character] = (played[s.character] || 0) + 1; if (s.playerId === g.winnerId) wins[s.character] = (wins[s.character] || 0) + 1; }));
  const q = (state.charQuery || "").trim().toLowerCase();
  const list = sortedChars().filter(c => !q || [c.name, c.item, c.desc, c.set].some(x => (x || "").toLowerCase().includes(q)));
  let out = head + `<div class="row" style="justify-content:space-between"><input type="search" id="char-q" placeholder="Szukaj postaci lub przedmiotu…" value="${esc(state.charQuery || "")}" style="max-width:360px"><span class="hint">${state.characters.length} ${pl(state.characters.length, "postać", "postacie", "postaci")} · wyłączone nie biorą udziału w losowaniu</span></div>`;
  for (const set of charSets()) {
    const cs = list.filter(c => (c.set || "Inne") === set);
    if (!cs.length) continue;
    out += `<div class="setname">${esc(set)} <span style="font-size:18px">(${cs.length})</span></div><div class="chars">${cs.map(c => `<div class="card ccard">
      <div class="cn">${esc(c.name)}${c.active === false ? `<span class="tag off">wyłączona</span>` : ""}${c.needsItem ? `<span class="tag">wybiera przedmiot</span>` : ""}</div>
      ${c.item ? `<div class="ci">${esc(c.item)}</div>` : ""}
      ${c.desc ? `<div class="cd">${esc(c.desc)}</div>` : ""}
      <div class="cfoot"><span class="muted" style="font-size:15px">grana ${played[c.name] || 0}× · ${wins[c.name] || 0} ${pl(wins[c.name] || 0, "wygrana", "wygrane", "wygranych")}</span><button class="btn small" data-act="edit-char" data-id="${esc(c.id)}">Edytuj</button></div>
    </div>`).join("")}</div>`;
  }
  if (!list.length) out += `<p class="hint">Nic nie pasuje do „${esc(state.charQuery)}”.</p>`;
  return out;
}

/* ===== Gracze ===== */
function viewPlayers() {
  if (state.demo) return emptyCard("Gracze z przykładu", "W przykładzie są wymyśleni gracze. Wróć do waszych danych, żeby dodać prawdziwych.", `<button class="btn gold" data-act="demo-off">Wróć do naszych danych</button>`);
  if (!state.loaded.players) return `<div class="loading">Szukamy graczy…</div>`;
  const counts = {};
  state.games.forEach(g => (g.seats || []).forEach(s => counts[s.playerId] = (counts[s.playerId] || 0) + 1));
  const ps = [...state.players].sort((a, b) => (a.name || "").localeCompare(b.name || "", "pl"));
  return `
  <div class="section-head"><h2>Gracze</h2><button class="btn red" data-act="add-player">Dodaj gracza</button></div>
  ${ps.length ? `<div class="players">${ps.map(p => `<div class="card pcard">
      <label title="Zmień zdjęcie">${avatar(p, "lg")}<input class="sr" type="file" accept="image/*" data-act="avatar-file" data-id="${esc(p.id)}"></label>
      <div style="min-width:0;display:grid;gap:6px">
        <div class="pn">${esc(p.name)}</div>
        <div class="muted">${counts[p.id] || 0} ${pl(counts[p.id] || 0, "partia", "partie", "partii")}</div>
        <div class="row"><button class="btn small" data-act="edit-player" data-id="${esc(p.id)}">Edytuj</button></div>
      </div></div>`).join("")}</div>
    <p class="hint">Każdy może kliknąć swoje zdjęcie i wgrać nowe. Zdjęcie przycina się do kwadratu.</p>`
  : emptyCard("Nikt jeszcze nie zszedł do piwnicy", "Dodaj siebie i znajomych. Każdy może mieć swoje zdjęcie profilowe.", `<button class="btn red" data-act="add-player">Dodaj gracza</button>`)}`;
}

/* ---------- Timer ---------- */
function tick() { const t = $("#timer"); if (t && state.live) t.textContent = fmtClock(liveElapsed(state.live)); }
setInterval(tick, 1000);

/* ---------- Zdjęcie ---------- */
function fileToAvatar(file) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const s = Math.min(img.naturalWidth, img.naturalHeight), c = document.createElement("canvas"); c.width = c.height = 192;
      c.getContext("2d").drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, 192, 192);
      URL.revokeObjectURL(url); res(c.toDataURL("image/jpeg", .82));
    };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error("img")); };
    img.src = url;
  });
}

/* ---------- Modale ---------- */
let modal = null;
function openModal(m) { modal = m; drawModal(); }
function closeModal() { modal = null; $("#modal-root").innerHTML = ""; }
function drawModal() { if (!modal) return; $("#modal-root").innerHTML = `<div class="overlay" data-act="overlay"><div class="card modal" role="dialog" aria-modal="true">${modal.html()}</div></div>`; modal.after && modal.after(); }

function playerModal(p) {
  const draft = { id: p?.id || uid(), name: p?.name || "", color: p?.color || COLORS[state.players.length % COLORS.length], avatar: p?.avatar || "", createdAt: p?.createdAt || Date.now() };
  openModal({
    draft, isNew: !p, confirmDel: false,
    html() {
      return `<h2>${this.isNew ? "Nowy gracz" : "Edytuj gracza"}</h2>
      <div class="row" style="align-items:flex-start;gap:18px">
        <label title="Wgraj zdjęcie" style="cursor:pointer;display:grid;justify-items:center;gap:4px">${avatar(draft, "lg")}<span class="muted" style="font-size:15px">zmień zdjęcie</span><input class="sr" type="file" accept="image/*" id="m-avatar"></label>
        <div style="flex:1;min-width:200px;display:grid;gap:10px">
          <label class="field"><span>Imię lub ksywka</span><input type="text" id="m-name" value="${esc(draft.name)}" maxlength="24" placeholder="np. Ola"></label>
          <div class="field"><span>Kolor</span><div class="swatches">${COLORS.map(c => `<button class="sw" style="background:${c}" aria-label="kolor ${c}" aria-pressed="${draft.color === c}" data-act="m-color" data-c="${c}"></button>`).join("")}</div></div>
          ${draft.avatar ? `<button class="btn small ghost" style="justify-self:start" data-act="m-noavatar">Usuń zdjęcie</button>` : ""}
        </div>
      </div>
      <div class="modal-actions">
        ${this.isNew ? "" : this.confirmDel ? `<button class="btn small red" data-act="m-del-yes" style="margin-right:auto">Na pewno usunąć gracza?</button>` : `<button class="btn small ghost" style="margin-right:auto" data-act="m-del">Usuń gracza</button>`}
        <button class="btn" data-act="close">Anuluj</button><button class="btn red" data-act="m-save-player">Zapisz</button>
      </div>`;
    },
    after() { const n = $("#m-name"); n.addEventListener("input", e => draft.name = e.target.value); if (this.isNew && !draft.name) n.focus(); },
  });
}

function charModal(c) {
  const draft = { id: c?.id || "", name: c?.name || "", item: c?.item || "", set: c?.set || "", desc: c?.desc || "", needsItem: !!c?.needsItem, active: c ? c.active !== false : true, order: c?.order ?? 999 };
  openModal({
    draft, isNew: !c, oldName: c?.name || "", confirmDel: false,
    html() {
      const uses = state.games.filter(g => (g.seats || []).some(s => s.character === this.oldName)).length;
      return `<h2>${this.isNew ? "Nowa postać" : "Edytuj postać"}</h2>
      <div class="form-grid">
        <label class="field"><span>Nazwa</span><input type="text" id="c-name" maxlength="40" value="${esc(draft.name)}" placeholder="np. Keeper"></label>
        <label class="field"><span>Dodatek / zestaw</span><input type="text" id="c-set" maxlength="30" list="c-sets" value="${esc(draft.set)}" placeholder="np. Requiem"><datalist id="c-sets">${charSets().map(s => `<option value="${esc(s)}"></option>`).join("")}</datalist></label>
      </div>
      <label class="field" style="margin-top:10px"><span>Przedmiot startowy</span><input type="text" id="c-item" maxlength="80" value="${esc(draft.item)}" placeholder="np. Wool Bag"></label>
      <label class="field" style="margin-top:10px"><span>Co robi (opcjonalnie)</span><textarea id="c-desc" maxlength="800">${esc(draft.desc)}</textarea></label>
      <div class="row" style="margin-top:10px;gap:8px 20px">
        <label class="check"><input type="checkbox" id="c-active" ${draft.active ? "checked" : ""}> bierze udział w losowaniu</label>
        <label class="check"><input type="checkbox" id="c-needs" ${draft.needsItem ? "checked" : ""}> gracz wybiera przedmiot (jak Eden)</label>
      </div>
      ${!this.isNew && uses ? `<p class="muted" style="font-size:15px;margin:10px 0 0">Ta postać jest w ${uses} ${pl(uses, "zapisanej partii", "zapisanych partiach", "zapisanych partiach")}. Zmiana nazwy poprawi ją też w historii.</p>` : ""}
      <div class="modal-actions">
        ${this.isNew ? "" : this.confirmDel ? `<button class="btn small red" data-act="c-del-yes" style="margin-right:auto">Na pewno usunąć postać?</button>` : `<button class="btn small ghost" style="margin-right:auto" data-act="c-del">Usuń postać</button>`}
        <button class="btn" data-act="close">Anuluj</button><button class="btn red" data-act="c-save">Zapisz</button>
      </div>`;
    },
    after() {
      $("#c-name").addEventListener("input", e => draft.name = e.target.value);
      $("#c-set").addEventListener("input", e => draft.set = e.target.value);
      $("#c-item").addEventListener("input", e => draft.item = e.target.value);
      $("#c-desc").addEventListener("input", e => draft.desc = e.target.value);
      $("#c-active").addEventListener("change", e => draft.active = e.target.checked);
      $("#c-needs").addEventListener("change", e => draft.needsItem = e.target.checked);
      if (this.isNew) $("#c-name").focus();
    },
    async save() {
      const name = draft.name.trim();
      if (!name) { toast("Wpisz nazwę postaci."); return; }
      if (state.characters.some(x => x.name.toLowerCase() === name.toLowerCase() && x.id !== draft.id)) { toast("Taka postać już jest."); return; }
      let id = draft.id;
      if (!id) { id = slug(name); while (state.characters.some(x => x.id === id)) id = slug(name) + "-" + Math.random().toString(36).slice(2, 5); }
      const doc = { name, item: draft.item.trim(), set: draft.set.trim() || "Inne", desc: draft.desc.trim(), needsItem: draft.needsItem, active: draft.active, order: draft.order };
      if (!(await save("characters/" + id, doc))) return;
      const old = this.oldName;
      if (old && old !== name) {
        const affected = state.games.filter(g => (g.seats || []).some(s => s.character === old));
        for (const g of affected) {
          const { id: gid, ...rest } = clone(g);
          rest.seats.forEach(s => { if (s.character === old) s.character = name; });
          await save("games/" + gid, rest);
        }
        if (affected.length) toast(`Zapisano. Poprawiono nazwę w ${affected.length} ${pl(affected.length, "partii", "partiach", "partiach")}.`); else toast("Zapisano postać.");
      } else toast(this.isNew ? `Dodano postać ${name}.` : "Zapisano postać.");
      closeModal();
    },
  });
}

function seatEditorHTML(s, i, players) {
  return `<div class="edit-seat">
    <div class="form-grid">
      <label class="field"><span>Gracz</span><select data-f="playerId" data-i="${i}">${players.map(p => `<option value="${esc(p.id)}"${p.id === s.playerId ? " selected" : ""}>${esc(p.name)}</option>`).join("")}${!players.find(p => p.id === s.playerId) ? `<option value="${esc(s.playerId)}" selected>Usunięty gracz</option>` : ""}</select></label>
      <label class="field"><span>Postać</span><select data-f="charSel" data-i="${i}">${charOptions(s.character)}</select></label>
      ${(s.character && !charByName(s.character)) || s._other ? `<label class="field"><span>Nazwa postaci</span><input type="text" data-f="custom" data-i="${i}" value="${esc(charByName(s.character) ? "" : s.character)}"></label>` : ""}
      <label class="field"><span>Przedmiot / notatka</span><input type="text" data-f="item" data-i="${i}" value="${esc(s.item || "")}" placeholder="${esc(itemPrompt(s.character))}"></label>
    </div>
    <div class="soul-list">${(s.souls || []).map((so, k) => `<span class="soul-chip ${so.type === "boss" ? "boss" : ""}">${soulIcon(so.type)}${esc(SOULS[so.type]?.label || "Dusza")}<button data-act="g-del-soul" data-i="${i}" data-k="${k}" aria-label="Usuń duszę">×</button></span>`).join("") || `<span class="muted">bez dusz</span>`}</div>
    <div class="row">
      <select data-f="newSoul" data-i="${i}" aria-label="Dodaj duszę" style="width:auto;flex:1;min-width:160px"><option value="">+ dodaj duszę…</option>${Object.entries(SOULS).map(([k, v]) => `<option value="${k}">${esc(v.label)} (${esc(v.hint)})</option>`).join("")}</select>
      <button class="btn small ghost" data-act="g-del-seat" data-i="${i}">Usuń z partii</button>
    </div>
  </div>`;
}

function gameModal(g, opts = {}) {
  const draft = clone(g) || { id: uid(), date: todayISO(), durationSec: 3600, seats: [], winnerId: "", notes: "", createdAt: Date.now() };
  draft.seats = draft.seats || [];
  const title = opts.title || (g ? "Edytuj partię" : "Dopisz partię");
  openModal({
    draft, busy: false,
    html() {
      const players = state.players, free = players.filter(p => !draft.seats.find(s => s.playerId === p.id));
      return `<h2>${title}</h2>
      <div class="form-grid">
        <label class="field"><span>Data</span><input type="date" id="g-date" value="${esc(draft.date)}"></label>
        <label class="field"><span>Czas gry (minuty)</span><input type="number" min="0" step="1" id="g-dur" value="${Math.round((draft.durationSec || 0) / 60)}"></label>
        <label class="field"><span>Zwycięzca</span><select id="g-win"><option value="">— nikt / nie wiadomo —</option>${draft.seats.map(s => `<option value="${esc(s.playerId)}"${s.playerId === draft.winnerId ? " selected" : ""}>${esc(pname(s.playerId))}</option>`).join("")}</select></label>
      </div>
      <h3 style="margin:16px 0 8px;font-size:24px">Gracze</h3>
      <div style="display:grid;gap:10px">${draft.seats.map((s, i) => seatEditorHTML(s, i, players)).join("") || `<p class="muted">Dodaj graczy, którzy grali.</p>`}</div>
      ${free.length ? `<div class="row" style="margin-top:10px"><select id="g-addp" style="width:auto;flex:1;min-width:160px"><option value="">+ dodaj gracza do partii…</option>${free.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join("")}</select></div>` : players.length ? "" : `<p class="muted">Najpierw dodaj graczy w zakładce Gracze.</p>`}
      <label class="field" style="margin-top:12px"><span>Notatka</span><textarea id="g-notes" maxlength="600" placeholder="np. epicki comeback Oli">${esc(draft.notes || "")}</textarea></label>
      <div class="modal-actions"><button class="btn" data-act="close">Anuluj</button><button class="btn red" data-act="g-save" ${this.busy ? "disabled" : ""}>${this.busy ? "Zapisuję…" : opts.saveLabel || "Zapisz partię"}</button></div>`;
    },
    after() {
      const root = $("#modal-root");
      $("#g-date").addEventListener("input", e => draft.date = e.target.value);
      $("#g-dur").addEventListener("input", e => draft.durationSec = Math.max(0, Number(e.target.value) || 0) * 60);
      $("#g-win").addEventListener("change", e => draft.winnerId = e.target.value);
      $("#g-notes").addEventListener("input", e => draft.notes = e.target.value);
      const addp = $("#g-addp"); addp && addp.addEventListener("change", e => { if (e.target.value) { draft.seats.push({ playerId: e.target.value, character: "", item: "", souls: [] }); drawModal(); } });
      root.querySelectorAll("[data-f]").forEach(el => {
        const s = draft.seats[Number(el.dataset.i)], f = el.dataset.f;
        el.addEventListener(el.tagName === "SELECT" ? "change" : "input", e => {
          const v = e.target.value;
          if (f === "playerId") { if (draft.winnerId === s.playerId) draft.winnerId = v; s.playerId = v; drawModal(); }
          else if (f === "charSel") { s._other = v === "__other"; s.character = v === "__other" ? "" : v; drawModal(); }
          else if (f === "custom") s.character = v;
          else if (f === "item") s.item = v;
          else if (f === "newSoul" && v) { (s.souls = s.souls || []).push({ type: v }); drawModal(); }
        });
      });
    },
    async save() {
      if (this.busy) return;
      if (!draft.date) { toast("Wpisz datę partii."); return; }
      if (!draft.seats.length) { toast("Dodaj przynajmniej jednego gracza."); return; }
      const out = { date: draft.date, durationSec: draft.durationSec || 0, winnerId: draft.winnerId || "", notes: (draft.notes || "").trim(), createdAt: draft.createdAt || Date.now(), updatedAt: Date.now(),
        seats: draft.seats.map(s => ({ playerId: s.playerId, character: (s.character || "").trim(), item: (s.item || "").trim(), souls: (s.souls || []).map(so => ({ type: so.type })) })) };
      this.busy = true; drawModal();
      const ok = await save("games/" + draft.id, out);
      this.busy = false;
      if (!ok) { drawModal(); return; }
      closeModal();
      if (opts.fromLive) { await clearLive(); location.hash = "#historia"; toast("Partia zapisana w kronice. Gratulacje dla zwycięzcy!"); }
      else toast(g ? "Zapisano zmiany." : "Partia dopisana do kroniki.");
    },
  });
}

/* ---------- Partia na żywo: zapisy ---------- */
async function clearLive() {
  const L = state.live;
  await remove("live/current");
  for (const pid of (L?.order || [])) await remove("liveSeats/" + pid);
}
function seatDoc(s) { return { gameId: state.live.gameId, character: s.character || "", item: s.item || "", souls: s.souls || [], updatedAt: Date.now() }; }
function currentSeat(pid) { return clone(liveSeats().find(s => s.playerId === pid)); }

/* ---------- Eksport ---------- */
async function exportFile(kind) {
  const stamp = todayISO();
  let filename, data;
  if (kind === "json") {
    filename = `kronika-czterech-dusz-${stamp}.json`;
    data = JSON.stringify({ app: "kronika-czterech-dusz", exportedAt: new Date().toISOString(), players: state.players, characters: state.characters, games: state.games }, null, 2);
  } else {
    filename = `kronika-partie-${stamp}.csv`;
    const q = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [["data", "czas_min", "gracz", "postac", "przedmiot", "dusze", "dusze_boss", "dusze_darmowe", "wygrana", "notatka"]];
    [...state.games].sort((a, b) => (a.date || "").localeCompare(b.date || "")).forEach(g => (g.seats || []).forEach(s => {
      const souls = s.souls || [];
      rows.push([g.date, Math.round((g.durationSec || 0) / 60), pname(s.playerId), s.character, s.item, souls.length, souls.filter(x => x.type === "boss").length, souls.filter(x => SOULS[x.type]?.bonus).length, s.playerId === g.winnerId ? "tak" : "nie", g.notes]);
    }));
    data = "﻿" + rows.map(r => r.map(q).join(";")).join("\r\n");
  }
  const blob = new Blob([data], { type: kind === "json" ? "application/json" : "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob), a = document.createElement("a");
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/* ---------- Import kopii zapasowej (np. dane przeniesione z claude.ai) ---------- */
const pick = (o, keys) => Object.fromEntries(keys.filter(k => o[k] !== undefined).map(k => [k, o[k]]));
async function importBackup(file) {
  let json;
  try { json = JSON.parse(await file.text()); } catch { toast("To nie jest plik kopii zapasowej kroniki."); return; }
  const players = Array.isArray(json.players) ? json.players : [], games = Array.isArray(json.games) ? json.games : [], chars = Array.isArray(json.characters) ? json.characters : [];
  if (!players.length && !games.length && !chars.length) { toast("Plik nie zawiera graczy, postaci ani partii."); return; }
  const okId = (id) => typeof id === "string" && /^[A-Za-z0-9_-]{1,80}$/.test(id);
  let np = 0, nc = 0, n = 0;
  for (const p of players) if (okId(p.id) && p.name) { await save("players/" + p.id, { name: String(p.name).slice(0, 24), color: safeColor(p.color), avatar: safeImg(p.avatar), createdAt: Number(p.createdAt) || Date.now() }); np++; }
  for (const c of chars) if (okId(c.id) && c.name) { await save("characters/" + c.id, charDoc(c)); nc++; }
  for (const g of games) if (okId(g.id) && Array.isArray(g.seats)) {
    await save("games/" + g.id, { date: String(g.date || ""), durationSec: Number(g.durationSec) || 0, winnerId: String(g.winnerId || ""), notes: String(g.notes || ""), createdAt: Number(g.createdAt) || Date.now(),
      seats: g.seats.map(s => ({ playerId: String(s.playerId || ""), character: String(s.character || ""), item: String(s.item || ""), souls: (s.souls || []).filter(x => SOULS[x.type]).map(x => ({ type: x.type })) })) });
    n++;
  }
  toast(`Wczytano: ${np} ${pl(np, "gracza", "graczy", "graczy")}, ${nc} ${pl(nc, "postać", "postacie", "postaci")}, ${n} ${pl(n, "partię", "partie", "partii")}.`);
}

const charDoc = (c) => ({ name: String(c.name), item: String(c.item || ""), set: String(c.set || "Inne"), desc: String(c.desc || ""), needsItem: !!c.needsItem, active: c.active !== false, order: Number(c.order) || 999 });
async function loadDefaultChars() {
  let list;
  try { list = await (await fetch("postacie.json")).json(); } catch { toast("Nie mogę wczytać listy postaci. Sprawdź internet i spróbuj ponownie."); return; }
  const ids = new Set(state.characters.map(c => c.id)), names = new Set(state.characters.map(c => (c.name || "").toLowerCase()));
  let n = 0;
  for (const c of list) if (c && c.id && c.name && !ids.has(c.id) && !names.has(c.name.toLowerCase())) { await save("characters/" + c.id, charDoc(c)); n++; }
  toast(n ? `Dodano ${n} ${pl(n, "postać", "postacie", "postaci")} z listy.` : "Wszystkie postacie z listy już są w kronice.");
}

/* ===== Dołączanie i ustawienia ===== */
function viewJoin() {
  return `<div class="card empty" style="max-width:520px;margin:0 auto">${SOUL_SVG()}
    <h3>Dołącz do kroniki</h3>
    <p class="muted">Wpisz kod grupy, który dostałeś od organizatora. Robisz to tylko raz, przy pierwszym uruchomieniu, i potrzebujesz do tego internetu.</p>
    <label class="field" style="width:100%;max-width:300px;text-align:left"><span>Kod grupy</span><input type="text" id="join-code" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="np. piwnica2026"></label>
    <button class="btn red" data-act="join" ${state.joining ? "disabled" : ""}>${state.joining ? "Sprawdzam…" : "Dołącz"}</button>
    ${state.joinError ? `<p style="color:var(--blood);margin:0">${esc(state.joinError)}</p>` : ""}
  </div>`;
}

function viewSettings() {
  const standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<div class="section-head"><h2>Ustawienia</h2></div>
  <div class="grid2">
    <div class="card" style="display:grid;gap:10px;align-content:start">
      <h3>Aplikacja na telefonie</h3>
      ${standalone ? `<p class="muted" style="margin:0">Kronika jest zainstalowana. Otwiera się także bez internetu.</p>`
        : state.installPrompt ? `<p class="muted" style="margin:0">Dodaj kronikę do ekranu głównego. Będzie działać jak aplikacja, także bez internetu.</p><button class="btn red" data-act="install" style="justify-self:start">Zainstaluj aplikację</button>`
        : ios ? `<p class="muted" style="margin:0">Na iPhonie: otwórz w Safari, stuknij przycisk Udostępnij (kwadrat ze strzałką), a potem „Do ekranu początkowego”.</p>`
        : `<p class="muted" style="margin:0">W menu przeglądarki (⋮) wybierz „Zainstaluj aplikację” albo „Dodaj do ekranu głównego”.</p>`}
    </div>
    <div class="card" style="display:grid;gap:10px;align-content:start">
      <h3>Kopia zapasowa</h3>
      <p class="muted" style="margin:0">Pobierz wszystkie dane do pliku albo wczytaj kopię, na przykład dane przeniesione z claude.ai.</p>
      <div class="row">
        <button class="btn small" data-act="export-json">Pobierz kopię (JSON)</button>
        <button class="btn small" data-act="export-csv">Tabela partii (CSV)</button>
        <label class="btn small" style="cursor:pointer">Wczytaj kopię<input class="sr" type="file" accept="application/json,.json" id="import-file"></label>
      </div>
    </div>
    <div class="card" style="display:grid;gap:8px;align-content:start">
      <h3>Połączenie</h3>
      <p class="muted" style="margin:0">${!firebaseReady ? "Tryb próbny: brak połączenia z bazą Firebase." : `Baza: ${esc(CFG.projectId)}. Status: <span id="status-copy">${esc($("#status")?.textContent || "")}</span>.`}</p>
      <p class="muted" style="margin:0;font-size:15px">Wersja aplikacji: ${esc(APP_VERSION)}</p>
      ${firebaseReady ? `<button class="btn small ghost" data-act="rejoin" style="justify-self:start">Dołącz ponownie kodem grupy</button>` : ""}
    </div>
  </div>`;
}

/* ---------- Kliknięcia ---------- */
document.addEventListener("click", async (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) { if (state.openMenu !== null && !e.target.closest(".menu")) { state.openMenu = null; render(); } return; }
  if (el.tagName === "INPUT" || el.tagName === "SELECT") return;
  const act = el.dataset.act, i = Number(el.dataset.i), pid = el.dataset.pid;
  if (act === "overlay") { if (e.target === el) closeModal(); return; }
  e.preventDefault();
  const S = state.setup;
  switch (act) {
    case "close": closeModal(); break;
    case "demo-on": state.demo = true; render(); window.scrollTo(0, 0); break;
    case "demo-off": state.demo = false; render(); break;
    case "year": state.year = el.dataset.y; render(); break;

    case "toggle-seat": {
      const id = el.dataset.id, k = S.seats.findIndex(s => s.playerId === id);
      if (k >= 0) S.seats.splice(k, 1); else S.seats.push({ playerId: id, character: "", item: "" });
      saveSetup(); render(); break;
    }
    case "roll-one": {
      const taken = new Set(S.seats.filter((_, k) => k !== i).map(s => s.character));
      const c = rollChar(taken); if (!c) { toast("Brak postaci do losowania. Sprawdź zestawy albo dodaj postacie."); break; }
      Object.assign(S.seats[i], { character: c, _other: false, item: "" }); saveSetup(); render(); break;
    }
    case "roll-all": {
      const taken = new Set();
      S.seats.forEach(s => { s.character = rollChar(taken); taken.add(s.character); s._other = false; s.item = ""; });
      if (S.seats.some(s => !s.character)) toast("Za mało postaci w wybranych zestawach dla wszystkich.");
      saveSetup(); render(); break;
    }
    case "start": {
      if (state.live) { toast("Partia już trwa."); break; }
      if (!S.seats.length) { toast("Wybierz graczy."); break; }
      if (!guardWrite()) break;
      const gameId = uid();
      el.disabled = true;
      state.pendingLive = true;
      for (const s of S.seats) {
        if (!(await save("liveSeats/" + s.playerId, { gameId, character: (s.character || "").trim(), item: (s.item || "").trim(), souls: [], updatedAt: Date.now() }))) { el.disabled = false; return; }
      }
      const ok = await save("live/current", { gameId, date: todayISO(), startedAt: Date.now(), pausedAt: null, pausedTotal: 0, order: S.seats.map(s => s.playerId) });
      if (ok) { S.seats.forEach(s => { s.character = ""; s.item = ""; }); saveSetup(); toast("Timer ruszył. Powodzenia!"); } else el.disabled = false;
      break;
    }
    case "pause": { const L = clone(state.live); L.pausedAt = Date.now(); save("live/current", L); break; }
    case "resume": { const L = clone(state.live); L.pausedTotal = (L.pausedTotal || 0) + (Date.now() - L.pausedAt); L.pausedAt = null; save("live/current", L); break; }
    case "soul-menu": state.openMenu = state.openMenu === pid ? null : pid; render(); break;
    case "add-soul": {
      const s = currentSeat(pid); s.souls.push({ type: el.dataset.type });
      state.openMenu = null; save("liveSeats/" + pid, seatDoc(s)); break;
    }
    case "del-soul": { const s = currentSeat(pid); s.souls.splice(Number(el.dataset.k), 1); save("liveSeats/" + pid, seatDoc(s)); break; }
    case "edit-live-seat": {
      const s = currentSeat(pid);
      openModal({
        html() { return `<h2>${esc(pname(pid))}</h2>
          <div class="form-grid">
            <label class="field"><span>Postać</span><select id="ls-char">${charOptions(s.character)}</select></label>
            ${(s.character && !charByName(s.character)) || s._other ? `<label class="field"><span>Nazwa postaci</span><input type="text" id="ls-custom" value="${esc(charByName(s.character) ? "" : s.character)}"></label>` : ""}
            <label class="field"><span>Przedmiot / notatka</span><input type="text" id="ls-item" value="${esc(s.item || "")}" placeholder="${esc(itemPrompt(s.character))}"></label>
          </div>
          <div class="modal-actions"><button class="btn" data-act="close">Anuluj</button><button class="btn red" data-act="modal-save">Zapisz</button></div>`; },
        after() {
          $("#ls-char").addEventListener("change", e => { const v = e.target.value; s._other = v === "__other"; s.character = v === "__other" ? "" : v; drawModal(); });
          const c = $("#ls-custom"); c && c.addEventListener("input", e => s.character = e.target.value);
          $("#ls-item").addEventListener("input", e => s.item = e.target.value);
        },
        async save() {
          const fresh = currentSeat(pid);
          fresh.character = (s.character || "").trim(); fresh.item = (s.item || "").trim();
          if (await save("liveSeats/" + pid, seatDoc(fresh))) closeModal();
        },
      });
      break;
    }
    case "finish": {
      const L = state.live; if (!L) break;
      const seats = liveSeats();
      const best = [...seats].sort((a, b) => b.souls.length - a.souls.length)[0];
      const g = { id: L.gameId, date: L.date, durationSec: Math.round(liveElapsed(L) / 1000), seats: clone(seats), winnerId: best && best.souls.length ? best.playerId : "", notes: "", createdAt: Date.now() };
      gameModal(g, { title: "Koniec gry!", saveLabel: "Zapisz w kronice", fromLive: true });
      break;
    }
    case "cancel-live":
      openModal({ html() { return `<h2>Anulować partię?</h2><p>Timer i zdobyte dusze z tej partii znikną. Nic nie trafi do historii.</p><div class="modal-actions"><button class="btn" data-act="close">Graj dalej</button><button class="btn red" data-act="cancel-live-yes">Anuluj partię</button></div>`; } });
      break;
    case "cancel-live-yes": closeModal(); await clearLive(); toast("Partia anulowana."); break;

    case "manual-add": if (!state.players.length) { location.hash = "#gracze"; toast("Najpierw dodaj graczy."); break; } gameModal(null); break;
    case "edit-game": { const g = state.games.find(x => x.id === el.dataset.id); if (g) gameModal(g); break; }
    case "del-game": state.confirmDel = el.dataset.id; render(); clearTimeout(state.cdT); state.cdT = setTimeout(() => { state.confirmDel = null; render(); }, 5000); break;
    case "del-game-no": state.confirmDel = null; render(); break;
    case "del-game-yes": state.confirmDel = null; remove("games/" + el.dataset.id, "Partia usunięta."); break;
    case "g-save": case "modal-save": case "c-save": modal && modal.save(); break;
    case "g-del-seat": { const d = modal.draft; if (d.winnerId === d.seats[i].playerId) d.winnerId = ""; d.seats.splice(i, 1); drawModal(); break; }
    case "g-del-soul": modal.draft.seats[i].souls.splice(Number(el.dataset.k), 1); drawModal(); break;
    case "export-csv": exportFile("csv"); break;
    case "join": doJoin(); break;
    case "rejoin": state.needJoin = true; state.joinError = ""; render(); break;
    case "install": if (state.installPrompt) { state.installPrompt.prompt(); try { await state.installPrompt.userChoice; } catch {} state.installPrompt = null; render(); } break;
    case "export-json": exportFile("json"); break;

    case "add-char": charModal(null); break;
    case "load-default-chars": loadDefaultChars(); break;
    case "edit-char": { const c = state.characters.find(x => x.id === el.dataset.id); if (c) charModal(c); break; }
    case "c-del": modal.confirmDel = true; drawModal(); break;
    case "c-del-yes": if (await remove("characters/" + modal.draft.id, "Postać usunięta. Zapisane partie zostają bez zmian.")) closeModal(); break;

    case "add-player": playerModal(null); break;
    case "edit-player": { const p = state.players.find(x => x.id === el.dataset.id); if (p) playerModal(p); break; }
    case "m-color": modal.draft.color = el.dataset.c; drawModal(); break;
    case "m-noavatar": modal.draft.avatar = ""; drawModal(); break;
    case "m-del": modal.confirmDel = true; drawModal(); break;
    case "m-del-yes": if (await remove("players/" + modal.draft.id, "Gracz usunięty.")) closeModal(); break;
    case "m-save-player": {
      const d = modal.draft, name = (d.name || "").trim();
      if (!name) { toast("Wpisz imię gracza."); break; }
      if (await save("players/" + d.id, { name, color: d.color, avatar: d.avatar || "", createdAt: d.createdAt }, modal.isNew ? `Witaj w piwnicy, ${name}!` : "Zapisano.")) closeModal();
      break;
    }
  }
});

document.addEventListener("change", async (e) => {
  const el = e.target;
  if (el.id === "m-avatar" && el.files[0]) {
    try { modal.draft.avatar = await fileToAvatar(el.files[0]); drawModal(); } catch { toast("Nie udało się wczytać zdjęcia. Spróbuj JPG lub PNG."); }
    return;
  }
  if (el.dataset.act === "avatar-file" && el.files[0]) {
    const p = state.players.find(x => x.id === el.dataset.id); if (!p) return;
    try { const a = await fileToAvatar(el.files[0]); save("players/" + p.id, { name: p.name, color: p.color, avatar: a, createdAt: p.createdAt || Date.now() }, "Nowe zdjęcie zapisane."); }
    catch { toast("Nie udało się wczytać zdjęcia. Spróbuj JPG lub PNG."); }
    return;
  }
  if (el.id === "import-file" && el.files[0]) { await importBackup(el.files[0]); el.value = ""; return; }
  if (el.dataset.set !== undefined) {
    const ex = new Set(state.setup.excluded || []); el.checked ? ex.delete(el.dataset.set) : ex.add(el.dataset.set);
    state.setup.excluded = [...ex]; saveSetup(); return;
  }
  if (el.dataset.act === "set-char") {
    const s = state.setup.seats[Number(el.dataset.i)], v = el.value;
    s._other = v === "__other"; s.character = v === "__other" ? "" : v;
    saveSetup(); render();
  }
});
document.addEventListener("input", (e) => {
  const el = e.target, S = state.setup;
  if (el.dataset.act === "set-item") { S.seats[Number(el.dataset.i)].item = el.value; saveSetup(); }
  if (el.dataset.act === "set-custom") { S.seats[Number(el.dataset.i)].character = el.value; saveSetup(); }
  if (el.id === "char-q") {
    state.charQuery = el.value;
    clearTimeout(state.qT); state.qT = setTimeout(() => { const pos = el.selectionStart; render(); const n = $("#char-q"); if (n) { n.focus(); n.setSelectionRange(pos, pos); } }, 200);
  }
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && modal) closeModal(); if (e.key === "Enter" && e.target.id === "join-code") doJoin(); });

/* ---------- Routing ---------- */
const ROUTES = ["stol", "historia", "statystyki", "postacie", "gracze", "ustawienia"];
function route() { const h = location.hash.slice(1); state.route = ROUTES.includes(h) ? h : "stol"; closeModal(); state.openMenu = null; render(); }
window.addEventListener("hashchange", route);

/* ---------- Instalacja na telefonie i tryb offline ---------- */
window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); state.installPrompt = e; if (state.route === "ustawienia") render(); });
window.addEventListener("appinstalled", () => { state.installPrompt = null; toast("Kronika zainstalowana na ekranie głównym."); });
if ("serviceWorker" in navigator && location.protocol !== "file:") {
  navigator.serviceWorker.register("sw.js").then(reg => {
    reg.addEventListener("updatefound", () => {
      const w = reg.installing;
      w && w.addEventListener("statechange", () => { if (w.state === "installed" && navigator.serviceWorker.controller) toast("Jest nowa wersja kroniki. Zamknij i otwórz aplikację, żeby ją włączyć."); });
    });
  }).catch(() => {});
}

/* ---------- Start ---------- */
function startListeners() {
  if (state.listening) return;
  state.listening = true;
  const slowT = setTimeout(() => { state.slow = true; renderBanner(); }, 10000);
  const done = (k) => { state.loaded[k] = true; if (state.loaded.players && state.loaded.games) { clearTimeout(slowT); state.slow = false; } };
  const onErr = (k) => (err) => {
    state.loaded[k] = true; clearTimeout(slowT);
    if (err && err.code === "permission-denied") {
      try { localStorage.removeItem(JOIN_KEY); } catch {}
      if (!state.needJoin) { state.needJoin = true; state.joinError = "Baza nie wpuściła tego telefonu. Wpisz kod grupy jeszcze raz."; render(); }
      return;
    }
    toast("Nie udało się wczytać części kroniki. Zamknij i otwórz aplikację.");
    scheduleRender();
  };
  Store.watchColl("players", (rows) => { state.players = rows; done("players"); scheduleRender(); }, onErr("players"));
  Store.watchColl("games", (rows) => { state.games = rows; done("games"); scheduleRender(); }, onErr("games"));
  Store.watchColl("characters", (rows) => { state.characters = rows; done("characters"); scheduleRender(); }, onErr("characters"));
  Store.watchColl("liveSeats", (rows) => { state.liveSeatRows = rows; done("liveSeats"); if (state.live) scheduleRender(); }, onErr("liveSeats"));
  Store.watchDoc("live/current", (doc) => {
    state.live = doc && doc.gameId && doc.startedAt ? doc : null;
    done("live");
    if (!state.live) state.openMenu = null;
    scheduleRender();
  }, onErr("live"));
}

async function doJoin() {
  const code = ($("#join-code")?.value || "").trim();
  if (!code) { state.joinError = "Wpisz kod grupy."; render(); return; }
  if (!navigator.onLine) { state.joinError = "Do dołączenia potrzebny jest internet. Później aplikacja działa też bez niego."; render(); return; }
  state.joining = true; state.joinError = ""; render();
  try {
    await Promise.race([Store.join(code), new Promise((_, rej) => setTimeout(() => rej({ code: "timeout" }), 15000))]);
    try { localStorage.setItem(JOIN_KEY, "1"); } catch {}
    state.needJoin = false; state.joining = false; state.joinError = "";
    location.hash = "#stol"; render(); startListeners();
    toast("Witaj w kronice!");
  } catch (e) {
    state.joining = false;
    state.joinError = e && e.code === "permission-denied" ? "Zły kod grupy. Sprawdź wielkość liter."
      : e && e.code === "timeout" ? "Baza nie odpowiada. Sprawdź internet i spróbuj ponownie."
      : e && e.code === "auth/operation-not-allowed" ? "W Firebase nie jest włączone logowanie anonimowe (patrz instrukcja, krok 3)."
      : "Nie udało się dołączyć" + (e && e.code ? ` (${e.code})` : "") + ".";
    render();
  }
}

(async () => {
  const h = location.hash.slice(1); state.route = ROUTES.includes(h) ? h : "stol";
  render();
  try { await Store.init(); }
  catch (e) {
    state.initError = true; render();
    return;
  }
  setStatus();
  if (Store.shared && (!Store.uid || !isJoined())) { state.needJoin = true; render(); return; }
  startListeners();
})();
})();
