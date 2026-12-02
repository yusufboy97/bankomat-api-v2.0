/* =========================================================
 *  Bankomat — frontend (Spring Boot /api/atm API uchun)
 *  PIN brauzerda saqlanmaydi: har bir operatsiya PIN bilan tasdiqlanadi.
 * ========================================================= */

// Sahifa Spring Boot'ning o'zidan (8080) ochilsa — shu manzil, aks holda
// (IntelliJ preview, fayl sifatida ochilgan va h.k.) — to'g'ridan-to'g'ri backendga.
const BACKEND = location.port === "8080" ? "" : "http://localhost:8080";
const API = BACKEND + "/api/atm";
const SESSION_SECONDS = 300;      // 5 daqiqa faolsizlik → chiqish
const KOMISSIYA_FOIZ = 1;         // backenddagi KomissiyaService.FOIZ bilan bir xil

const TEST_CARDS = [
  ["Yusufboy", "9860060103246224"], ["Johongir", "9860060103246556"],
  ["Zohidjon", "9860060103246557"], ["Sarvarbk", "9860060103246558"],
  ["Doniyor", "9860060103246559"], ["Asadbek", "9860060103246560"],
  ["Rustam", "9860111133332222"], ["Eshmat", "9860290708394230"],
];

const TX_TYPES = {
  YECHISH:        { label: "Naqd yechish",       icon: "↑", cls: "q-red",   sign: -1 },
  TOLDIRISH:      { label: "Hisobni to'ldirish", icon: "↓", cls: "q-green", sign: +1 },
  OTKAZMA_CHIQIM: { label: "O'tkazma (chiqim)",  icon: "⇄", cls: "q-blue",  sign: -1 },
  OTKAZMA_KIRIM:  { label: "O'tkazma (kirim)",   icon: "⇄", cls: "q-green", sign: +1 },
};

const PAGE_TITLES = {
  home: "Asosiy", withdraw: "Naqd yechish", deposit: "Hisobni to'ldirish",
  transfer: "O'tkazmalar", history: "Operatsiyalar tarixi", settings: "Sozlamalar",
};

const state = {
  card: null,
  name: null,
  balance: 0,
  history: [],
  balanceHidden: false,
  historyFilter: "ALL",
  secondsLeft: SESSION_SECONDS,
};

/* ---------------- Yordamchilar ---------------- */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];

const fmt = (n) => Number(n || 0).toLocaleString("ru-RU").replace(/,/g, " ");
const som = (n) => `${fmt(n)} so'm`;
const digits = (v) => String(v || "").replace(/\D/g, "");
const formatCard = (v) => digits(v).slice(0, 16).replace(/(\d{4})(?=\d)/g, "$1 ");
const maskCard = (c) => `${c.slice(0, 4)} ${c.slice(4, 6)}•• •••• ${c.slice(12)}`;
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (ch) =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));

async function api(path, options = {}) {
  let res;
  try {
    res = await fetch(API + path, {
      headers: { "Content-Type": "application/json" },
      ...options,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new Error(`Server bilan aloqa yo'q (${API}). Backend ishlayaptimi?`);
  }
  let data = null;
  try { data = await res.json(); } catch { /* bo'sh javob */ }
  // Backend xatoni ikki xil qaytaradi: 400 + {xato}, yoki 200 + {xato}
  if (data && data.xato) throw new Error(data.xato);
  if (!res.ok) throw new Error(`Server xatosi (${res.status})`);
  return data;
}

function toast(msg, isError = false) {
  const el = document.createElement("div");
  el.className = "toast" + (isError ? " err" : "");
  el.textContent = msg;
  $("#toasts").appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function setBusy(btn, busy) {
  if (!btn) return;
  btn.disabled = busy;
  if (busy) { btn.dataset.text = btn.textContent; btn.textContent = "Kuting…"; }
  else if (btn.dataset.text) btn.textContent = btn.dataset.text;
}

function rows(pairs) {
  return pairs.map(([k, v, cls]) =>
    `<div class="row ${cls || ""}"><span>${esc(k)}</span><b>${esc(v)}</b></div>`).join("");
}

/* ---------------- Login ---------------- */
function initLogin() {
  const cardInput = $("#loginCard");
  cardInput.addEventListener("input", () => { cardInput.value = formatCard(cardInput.value); });
  $("#loginPin").addEventListener("input", (e) => { e.target.value = digits(e.target.value).slice(0, 4); });

  $("#demoCards").innerHTML = TEST_CARDS.map(([n, c]) =>
    `<button type="button" data-card="${c}"><span>${esc(n)}</span><span class="muted">${formatCard(c)}</span></button>`).join("");
  $("#demoCards").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    cardInput.value = formatCard(b.dataset.card);
    $("#loginPin").focus();
  });

  $("#loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const card = digits(cardInput.value);
    const pin = $("#loginPin").value;
    const errBox = $("#loginError");
    errBox.classList.add("hidden");

    if (card.length !== 16) return showLoginError("Karta raqami 16 ta raqamdan iborat bo'lishi kerak");
    if (pin.length !== 4) return showLoginError("PIN 4 ta raqamdan iborat bo'lishi kerak");

    const btn = $("#loginBtn");
    setBusy(btn, true);
    try {
      const info = await api(`/${card}/balans`);
      await verifyPin(card, pin);
      state.card = card;
      state.name = info.ism;
      state.balance = info.balans;
      sessionStorage.setItem("card", card);
      $("#loginPin").value = "";
      enterApp();
    } catch (err) {
      showLoginError(err.message);
    } finally {
      setBusy(btn, false);
    }
  });
}

function showLoginError(msg) {
  const box = $("#loginError");
  box.textContent = msg;
  box.classList.remove("hidden");
}

/*
 * Backendda alohida "login" endpoint yo'q. PIN ni tekshirish uchun
 * PATCH /pin ga eski = yangi PIN yuboramiz: backend avval kartani va PINni
 * tekshiradi, keyin "Yangi PIN eskisi bilan bir xil" deb rad etadi —
 * ya'ni hech narsa o'zgarmaydi, lekin PIN to'g'riligi ma'lum bo'ladi.
 */
async function verifyPin(card, pin) {
  try {
    await api("/pin", { method: "PATCH", body: { karta: card, eskiPin: pin, yangiPin: pin } });
  } catch (err) {
    const m = err.message.toLowerCase();
    if (m.includes("bir xil") || m.includes("4 ta raqam")) return;  // PIN to'g'ri
    throw err;
  }
}

/* ---------------- App ---------------- */
function enterApp() {
  $("#loginView").classList.add("hidden");
  $("#appView").classList.remove("hidden");
  $("#userName").textContent = state.name;
  $("#userCard").textContent = maskCard(state.card);
  $("#cardHolder").textContent = state.name.toUpperCase();
  $("#cardMasked").textContent = maskCard(state.card);
  $("#avatar").textContent = state.name.trim().charAt(0).toUpperCase();
  $("#loginError").classList.add("hidden");
  $("#historySearch").value = "";
  $("#todayLabel").textContent = todayUz();
  go("home");            // go("home") balans va tarixni o'zi yuklaydi
  resetSession();
}

function todayUz() {
  const days = ["Yakshanba", "Dushanba", "Seshanba", "Chorshanba", "Payshanba", "Juma", "Shanba"];
  const months = ["yanvar", "fevral", "mart", "aprel", "may", "iyun", "iyul",
    "avgust", "sentabr", "oktabr", "noyabr", "dekabr"];
  const d = new Date();
  return `${days[d.getDay()]}, ${d.getDate()}-${months[d.getMonth()]}, ${d.getFullYear()}`;
}

function logout(msg) {
  sessionStorage.removeItem("card");
  Object.assign(state, { card: null, name: null, balance: 0, history: [] });
  $("#appView").classList.add("hidden");
  $("#loginView").classList.remove("hidden");
  closeModal("#confirmModal");
  closeModal("#receiptModal");
  if (msg) toast(msg);
}

// Balans va tarix alohida yuklanadi: biri xato bersa, ikkinchisi baribir ko'rinadi
async function refresh() {
  await Promise.all([loadBalance(), loadHistory()]);
}

async function loadBalance() {
  if (!state.card) return;
  try {
    const info = await api(`/${state.card}/balans`);
    state.balance = info.balans;
    renderBalance();
  } catch (err) {
    toast("Balans: " + err.message, true);
  }
}

async function loadHistory() {
  if (!state.card) return;
  state.historyError = null;
  state.historyLoading = true;
  renderHistory();
  try {
    const data = await api(`/${state.card}/tarix`);
    if (!Array.isArray(data)) throw new Error("Server kutilmagan javob qaytardi");
    state.history = data;
  } catch (err) {
    state.historyError = err.message;
    toast("Tarix: " + err.message, true);
  } finally {
    state.historyLoading = false;
    renderStats();
    renderRecent();
    renderHistory();
  }
}

function go(page) {
  // Sahifaga kirganda ma'lumotni serverdan yangidan olamiz (Swagger'dan qilingan
  // operatsiyalar ham darhol ko'rinsin)
  if (page === "history" || page === "home") refresh();
  $$(".page").forEach((p) => p.classList.toggle("hidden", p.dataset.page !== page));
  $$(".nav a").forEach((a) => a.classList.toggle("active", a.dataset.page === page));
  $("#pageTitle").textContent = PAGE_TITLES[page];
  window.scrollTo(0, 0);
}

/* ---------------- Render ---------------- */
function renderBalance() {
  $("#balanceValue").textContent = state.balanceHidden ? "••••••• so'm" : som(state.balance);
}

function renderStats() {
  let inn = 0, out = 0, fee = 0;
  for (const t of state.history) {
    const sign = TX_TYPES[t.tur]?.sign ?? 0;
    if (sign > 0) inn += t.summa; else out += t.summa;
    fee += t.komissiya || 0;
  }
  $("#statIn").textContent = "+" + som(inn);
  $("#statOut").textContent = "−" + som(out);
  $("#statFee").textContent = som(fee);
  $("#statCount").textContent = fmt(state.history.length);
}

function txCounterparty(t) {
  if (t.tur === "OTKAZMA_CHIQIM") return t.receiver ? `→ ${t.receiver}` : "—";
  if (t.tur === "OTKAZMA_KIRIM") return t.sender ? `← ${t.sender}` : "—";
  return "Bankomat";
}

function renderRecent() {
  const list = state.history.slice(0, 6);
  $("#recentList").innerHTML = list.length ? list.map((t) => {
    const ty = TX_TYPES[t.tur] || { label: t.tur, icon: "•", cls: "q-gray", sign: 0 };
    return `<div class="tx">
      <div class="tx-ic ${ty.cls}">${ty.icon}</div>
      <div class="tx-main">
        <div class="tx-title">${esc(ty.label)}</div>
        <div class="muted small">${esc(t.sana)} · ${esc(txCounterparty(t))}</div>
      </div>
      <div>
        <div class="tx-amt ${ty.sign > 0 ? "pos" : "neg"}">${ty.sign > 0 ? "+" : "−"}${som(t.summa)}</div>
        ${t.komissiya ? `<div class="muted small r">kom. ${som(t.komissiya)}</div>` : ""}
      </div>
    </div>`;
  }).join("") : `<div class="empty">Hozircha operatsiyalar yo'q</div>`;
}

function renderHistory() {
  if (state.historyError) {
    $("#historyBody").innerHTML = `<tr><td colspan="7" class="empty neg">Tarixni yuklab bo'lmadi: ${esc(state.historyError)}</td></tr>`;
    return;
  }
  if (state.historyLoading && !state.history.length) {
    $("#historyBody").innerHTML = `<tr><td colspan="7" class="empty">Yuklanmoqda…</td></tr>`;
    return;
  }
  let q = $("#historySearch").value.trim().toLowerCase();
  // O'z karta raqamini yozish — "hammasini ko'rsat" degani (tarix allaqachon shu karta bo'yicha)
  if (digits(q) === state.card) q = "";
  const list = state.history.filter((t) => {
    const sign = TX_TYPES[t.tur]?.sign ?? 0;
    if (state.historyFilter === "IN" && sign <= 0) return false;
    if (state.historyFilter === "OUT" && sign >= 0) return false;
    if (!q) return true;
    const hay = [t.sana, TX_TYPES[t.tur]?.label, t.sender, t.receiver, t.summa, fmt(t.summa)].join(" ").toLowerCase();
    return hay.includes(q);
  });

  $("#historyBody").innerHTML = list.length ? list.map((t) => {
    const ty = TX_TYPES[t.tur] || { label: t.tur, sign: 0 };
    return `<tr>
      <td class="muted">${t.id}</td>
      <td>${esc(t.sana)}</td>
      <td><span class="badge ${ty.sign > 0 ? "b-in" : "b-out"}">${esc(ty.label)}</span></td>
      <td>${esc(txCounterparty(t))}</td>
      <td class="r ${ty.sign > 0 ? "pos" : "neg"}"><b>${ty.sign > 0 ? "+" : "−"}${fmt(t.summa)}</b></td>
      <td class="r muted">${t.komissiya ? fmt(t.komissiya) : "—"}</td>
      <td class="r">${fmt(t.balansKeyin)}</td>
    </tr>`;
  }).join("") : `<tr><td colspan="7" class="empty">${
    state.history.length
      ? `Filtr bo'yicha hech narsa topilmadi. <a class="link" id="clearFilter">Filtrni tozalash</a>`
      : "Bu kartada hozircha operatsiyalar yo'q"}</td></tr>`;
  const clr = $("#clearFilter");
  if (clr) clr.onclick = () => {
    $("#historySearch").value = "";
    state.historyFilter = "ALL";
    $$("#historyTabs button").forEach((x) => x.classList.toggle("active", x.dataset.f === "ALL"));
    renderHistory();
  };
}

/* ---------------- Summa inputlari ---------------- */
function initMoneyInputs() {
  $$("input.money").forEach((inp) => {
    inp.addEventListener("input", () => {
      const d = digits(inp.value).slice(0, 12);
      inp.value = d ? fmt(d) : "";
      updateSummary(inp.form);
    });
  });
  $$("input.cardnum").forEach((inp) =>
    inp.addEventListener("input", () => { inp.value = formatCard(inp.value); }));

  $$(".chips").forEach((box) => box.addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    const inp = box.closest("form").elements[box.dataset.for];
    inp.value = fmt(b.dataset.v);
    updateSummary(inp.form);
  }));
}

function amountOf(form, name = "summa") {
  return Number(digits(form.elements[name].value));
}

function updateSummary(form) {
  const box = form && $(".summary", form);
  if (!box) return;
  const sum = amountOf(form);
  if (!sum) { box.innerHTML = ""; return; }
  const fee = box.dataset.kind === "fee" ? Math.floor(sum * KOMISSIYA_FOIZ / 100) : 0;
  const total = box.dataset.kind === "fee" ? sum + fee : sum;
  box.innerHTML = rows([
    ["Summa", som(sum)],
    ["Komissiya (" + (fee ? KOMISSIYA_FOIZ : 0) + "%)", som(fee)],
    [box.dataset.kind === "fee" ? "Balansdan yechiladi" : "Kartaga tushadi", som(total), "total"],
  ]);
}

/* ---------------- Modal: PIN bilan tasdiqlash ---------------- */
let confirmAction = null;

function askPin(title, detailRows, action) {
  $("#confirmTitle").textContent = title;
  $("#confirmBody").innerHTML = rows(detailRows);
  $("#confirmPin").value = "";
  $("#confirmError").classList.add("hidden");
  confirmAction = action;
  $("#confirmModal").classList.remove("hidden");
  setTimeout(() => $("#confirmPin").focus(), 50);
}

function closeModal(sel) { $(sel).classList.add("hidden"); }

async function onConfirm() {
  const pin = $("#confirmPin").value;
  const err = $("#confirmError");
  if (pin.length !== 4) {
    err.textContent = "PIN 4 ta raqamdan iborat";
    err.classList.remove("hidden");
    return;
  }
  const btn = $("#confirmOk");
  setBusy(btn, true);
  try {
    await confirmAction(pin);
    closeModal("#confirmModal");
  } catch (e) {
    err.textContent = e.message;
    err.classList.remove("hidden");
  } finally {
    setBusy(btn, false);
  }
}

function showReceipt(title, amount, detailRows) {
  $("#receiptTitle").textContent = title;
  $("#receiptAmount").textContent = amount;
  $("#receiptRows").innerHTML = rows([
    ...detailRows,
    ["Karta", maskCard(state.card)],
    ["Sana", new Date().toLocaleString("ru-RU")],
  ]);
  $("#receiptModal").classList.remove("hidden");
}

/* ---------------- Operatsiyalar ---------------- */
function validAmount(sum, mult5000 = true) {
  if (!sum) { toast("Summani kiriting", true); return false; }
  if (mult5000 && sum % 5000 !== 0) { toast("Summa 5 000 so'mga karrali bo'lishi kerak", true); return false; }
  return true;
}

function initOperations() {
  // Naqd yechish
  $("#withdrawForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target, sum = amountOf(form);
    if (!validAmount(sum)) return;
    const fee = Math.floor(sum * KOMISSIYA_FOIZ / 100);
    askPin("Naqd yechishni tasdiqlang",
      [["Summa", som(sum)], ["Komissiya", som(fee)], ["Jami", som(sum + fee)]],
      async (pin) => {
        const r = await api("/yechish", { method: "POST", body: { karta: state.card, pin, summa: sum } });
        form.reset(); updateSummary(form);
        showReceipt(r.xabar, "−" + som(r.yechildi), [["Komissiya", som(fee)], ["Qoldiq", som(r.qoldiq)]]);
        refresh();
      });
  });

  // To'ldirish
  $("#depositForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target, sum = amountOf(form);
    if (!validAmount(sum)) return;
    askPin("To'ldirishni tasdiqlang", [["Summa", som(sum)], ["Komissiya", som(0)]],
      async (pin) => {
        const r = await api("/toldirish", { method: "POST", body: { karta: state.card, pin, summa: sum } });
        form.reset(); updateSummary(form);
        showReceipt(r.xabar, "+" + som(r.toldirildi), [["Qoldiq", som(r.qoldiq)]]);
        refresh();
      });
  });

  // O'tkazma: qabul qiluvchi ismini ko'rsatish
  const recvInput = $("#transferForm").elements.receiver;
  let recvName = null, lookupSeq = 0;
  recvInput.addEventListener("input", async () => {
    const c = digits(recvInput.value), info = $("#receiverInfo"), seq = ++lookupSeq;
    recvName = null;
    info.className = "receiver-info muted small";
    info.textContent = "";
    if (c.length !== 16) return;
    if (c === state.card) { info.className += " err"; info.textContent = "Bu sizning kartangiz"; return; }
    info.textContent = "Tekshirilmoqda…";
    try {
      const r = await api(`/${c}/balans`);
      if (seq !== lookupSeq) return;
      recvName = r.ism;
      info.className = "receiver-info ok";
      info.textContent = "✓ " + r.ism;
    } catch (err) {
      if (seq !== lookupSeq) return;
      info.className = "receiver-info err";
      info.textContent = err.message;
    }
  });

  $("#transferForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const form = e.target, sum = amountOf(form), receiver = digits(recvInput.value);
    if (receiver.length !== 16) return toast("Qabul qiluvchi karta raqamini to'liq kiriting", true);
    if (!validAmount(sum, false)) return;
    const fee = Math.floor(sum * KOMISSIYA_FOIZ / 100);
    askPin("O'tkazmani tasdiqlang",
      [["Qabul qiluvchi", recvName || "—"], ["Karta", formatCard(receiver)],
       ["Summa", som(sum)], ["Komissiya", som(fee)], ["Jami", som(sum + fee)]],
      async (pin) => {
        const r = await api("/otkazma", { method: "POST",
          body: { karta: state.card, pin, receiverCard: receiver, summaSom: sum } });
        const name = recvName;
        form.reset(); updateSummary(form);
        $("#receiverInfo").textContent = "";
        showReceipt(r.xabar, "−" + som(r.otkazildi),
          [["Qabul qiluvchi", name || formatCard(receiver)], ["Komissiya", som(fee)], ["Qoldiq", som(r.qoldiq)]]);
        refresh();
      });
  });
}

/* ---------------- Sozlamalar ---------------- */
function initSettings() {
  $$("#pinForm input").forEach((i) => i.addEventListener("input", () => { i.value = digits(i.value).slice(0, 4); }));

  $("#pinForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, oldPin = f.elements.old.value, n1 = f.elements.new1.value, n2 = f.elements.new2.value;
    if (n1 !== n2) return toast("Yangi PIN kodlar mos emas", true);
    const btn = $("button", f);
    setBusy(btn, true);
    try {
      const r = await api("/pin", { method: "PATCH", body: { karta: state.card, eskiPin: oldPin, yangiPin: n1 } });
      f.reset();
      toast(r.xabar);
    } catch (err) {
      toast(err.message, true);
    } finally {
      setBusy(btn, false);
    }
  });

  const sms = (on) => askPin(on ? "SMS-xabarnomani yoqish" : "SMS-xabarnomani o'chirish",
    [["Holat", on ? "Yoqiladi" : "O'chiriladi"]],
    async (pin) => {
      const r = await api("/sms", { method: "PATCH", body: { karta: state.card, pin, yoqilgan: on } });
      toast(r.xabar);
    });
  $("#smsOn").addEventListener("click", () => sms(true));
  $("#smsOff").addEventListener("click", () => sms(false));

  $("#limitForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const f = e.target, limit = amountOf(f, "limit");
    if (!validAmount(limit)) return;
    askPin("Kunlik limitni o'zgartirish", [["Yangi limit", som(limit)]],
      async (pin) => {
        const r = await api("/limit", { method: "PATCH", body: { karta: state.card, pin, yangiLimit: limit } });
        f.reset();
        toast(r.xabar);
      });
  });
}

/* ---------------- Sessiya taymeri ---------------- */
function resetSession() { state.secondsLeft = SESSION_SECONDS; }

setInterval(() => {
  if (!state.card) return;
  state.secondsLeft--;
  const m = String(Math.floor(state.secondsLeft / 60)).padStart(2, "0");
  const s = String(state.secondsLeft % 60).padStart(2, "0");
  $("#sessionTimer").textContent = `${m}:${s}`;
  if (state.secondsLeft <= 0) logout("Sessiya muddati tugadi");
}, 1000);
["click", "keydown", "mousemove"].forEach((ev) => document.addEventListener(ev, resetSession, { passive: true }));

/* ---------------- Start ---------------- */
function init() {
  initLogin();
  initMoneyInputs();
  initOperations();
  initSettings();

  $$(".nav a").forEach((a) => a.addEventListener("click", () => go(a.dataset.page)));
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-go]");
    if (t) go(t.dataset.go);
  });
  $("#logoutBtn").addEventListener("click", () => logout("Tizimdan chiqdingiz"));
  $("#refreshBtn").addEventListener("click", () => { refresh(); toast("Ma'lumotlar yangilandi"); });
  $("#toggleBalance").addEventListener("click", () => { state.balanceHidden = !state.balanceHidden; renderBalance(); });

  $("#historyTabs").addEventListener("click", (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    state.historyFilter = b.dataset.f;
    $$("#historyTabs button").forEach((x) => x.classList.toggle("active", x === b));
    renderHistory();
  });
  $("#historySearch").addEventListener("input", renderHistory);
  $("#historyRefresh").addEventListener("click", loadHistory);

  $("#confirmOk").addEventListener("click", onConfirm);
  $("#confirmPin").addEventListener("input", (e) => { e.target.value = digits(e.target.value).slice(0, 4); });
  $("#confirmPin").addEventListener("keydown", (e) => { if (e.key === "Enter") onConfirm(); });
  $("#confirmCancel").addEventListener("click", () => closeModal("#confirmModal"));
  $("#receiptClose").addEventListener("click", () => closeModal("#receiptModal"));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") { closeModal("#confirmModal"); closeModal("#receiptModal"); }
  });

  // Sahifa yangilanganda sessiyani tiklash (faqat karta raqami saqlanadi, PIN emas)
  const saved = sessionStorage.getItem("card");
  if (saved) {
    api(`/${saved}/balans`).then((info) => {
      state.card = saved; state.name = info.ism; state.balance = info.balans;
      enterApp();
    }).catch(() => sessionStorage.removeItem("card"));
  }
}

init();
