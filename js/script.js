// Ажилтны (баристын) бүртгэлийн код: ЗӨВХӨН ЖИШЭЭ. Бодит ашиглалтад сервер талд шалгана.
const STAFF_CODE = "CORNER2026";
const CARD_SLOTS = 9;

// ===== Хэл (MN / EN) =====
function getLang() {
  try { return localStorage.getItem("cs_lang") === "en" ? "en" : "mn"; } catch (e) { return "mn"; }
}
function t(mn, en) { return getLang() === "en" ? en : mn; }

function applyLang() {
  const en = getLang() === "en";
  document.documentElement.classList.toggle("lang-en", en);
  document.documentElement.lang = en ? "en" : "mn";
  document.querySelectorAll("[data-mn]").forEach(function (el) {
    el.textContent = en ? el.dataset.en : el.dataset.mn;
  });
  document.querySelectorAll("[data-ph-mn]").forEach(function (el) {
    el.placeholder = en ? el.dataset.phEn : el.dataset.phMn;
  });
  const btn = document.getElementById("langBtn");
  if (btn) btn.textContent = en ? "MN" : "EN";
}
function toggleLang() {
  try { localStorage.setItem("cs_lang", getLang() === "en" ? "mn" : "en"); } catch (e) {}
  window.location.reload();
}

// ===== Туслах функцууд =====
function esc(s) {
  return String(s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
function getJSON(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v === null ? fallback : v;
  } catch (e) {
    return fallback;
  }
}
function setJSON(key, val) { localStorage.setItem(key, JSON.stringify(val)); }
function fmtDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
}
function alertBox(type, html) { return '<div class="alert alert-' + type + '">' + html + "</div>"; }
async function sha256(text) {
  if (window.crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  return "plain:" + text;
}

// ===== Хэрэглэгчид ба нэвтрэлт (хөтөчийн санах ойд) =====
function getUsers() {
  const users = getJSON("cs_users", {});
  const legacy = getJSON("user", null);
  if (legacy && legacy.email && !users[legacy.email.toLowerCase()]) {
    users[legacy.email.toLowerCase()] = {
      name: legacy.name, email: legacy.email.toLowerCase(), pass: legacy.pass,
      legacy: true, joined: new Date().toISOString()
    };
    setJSON("cs_users", users);
  }
  return users;
}
function getSession() { return getJSON("cs_session", null); }
function setSession(u) { setJSON("cs_session", { email: u.email, name: u.name, role: u.role || "customer" }); }
function logout() {
  localStorage.removeItem("cs_session");
  window.location.href = "index.html";
}

async function registerUser() {
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const pass = document.getElementById("regPass").value;
  const msg = document.getElementById("regMsg");

  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) {
    msg.innerHTML = alertBox("danger", t("Нэр болон зөв имэйл хаягаа бичнэ үү.", "Please enter your name and a valid email."));
    return;
  }
  if (pass.length < 6) {
    msg.innerHTML = alertBox("danger", t("Нууц үг 6-аас дээш тэмдэгттэй байх ёстой.", "Password must be at least 6 characters."));
    return;
  }
  const staffEl = document.getElementById("regStaff");
  const staffCode = staffEl ? staffEl.value.trim() : "";
  let role = "customer";
  if (staffCode) {
    if (staffCode !== STAFF_CODE) {
      msg.innerHTML = alertBox("danger", t("Баристын код буруу байна.", "The barista code is wrong."));
      return;
    }
    role = "barista";
  }
  const users = getUsers();
  if (users[email]) {
    msg.innerHTML = alertBox("warning", t("Энэ имэйл бүртгэлтэй байна.", "This email is already registered.") + ' <a href="login.html">' + t("Нэвтрэх", "Log in") + "</a>");
    return;
  }
  users[email] = { name: name, email: email, role: role, pass: await sha256(pass), joined: new Date().toISOString() };
  setJSON("cs_users", users);
  setSession(users[email]);
  msg.innerHTML = alertBox("success", t("Амжилттай бүртгэгдлээ! Профайл руу шилжиж байна...", "Registered! Taking you to your profile..."));
  setTimeout(function () { window.location.href = "profile.html"; }, 1000);
}

async function loginUser() {
  const email = document.getElementById("loginEmail").value.trim().toLowerCase();
  const pass = document.getElementById("loginPass").value;
  const msg = document.getElementById("loginMsg");
  const users = getUsers();
  const u = users[email];
  let ok = false;

  if (u) {
    if (u.legacy) {
      ok = (u.pass === pass);
      if (ok) {
        u.pass = await sha256(pass);
        delete u.legacy;
        setJSON("cs_users", users);
      }
    } else {
      ok = (u.pass === await sha256(pass));
    }
  }
  if (!ok) {
    msg.innerHTML = alertBox("danger", t("Имэйл эсвэл нууц үг буруу байна.", "Wrong email or password."));
    return;
  }
  setSession(u);
  msg.innerHTML = alertBox("success", t("Тавтай морил, ", "Welcome, ") + esc(u.name) + t("! Профайл руу шилжиж байна...", "! Taking you to your profile..."));
  setTimeout(function () { window.location.href = "profile.html"; }, 1000);
}

function updateAuthUI() {
  const item = document.getElementById("authItem");
  const s = getSession();
  if (!item || !s) return;
  const cur = location.pathname.split("/").pop();
  const onProfile = cur === "profile.html" || cur === "barista.html";
  item.classList.add("dropdown");
  item.innerHTML =
    '<a class="nav-link dropdown-toggle' + (onProfile ? " active" : "") + '" href="#" data-bs-toggle="dropdown">' +
    '<i class="bi bi-person-circle"></i> ' + esc(s.name) + "</a>" +
    '<ul class="dropdown-menu dropdown-menu-end">' +
    '<li><a class="dropdown-item" href="profile.html">' + t("Миний профайл", "My profile") + "</a></li>" +
    (s.role === "barista" ? '<li><a class="dropdown-item" href="barista.html">' + t("Баристын самбар", "Barista panel") + "</a></li>" : "") +
    '<li><a class="dropdown-item" href="#" id="logoutBtn">' + t("Гарах", "Log out") + "</a></li></ul>";
  document.getElementById("logoutBtn").addEventListener("click", function (e) {
    e.preventDefault();
    logout();
  });
}

// ===== Профайл хуудас =====
function renderProfile() {
  if (!document.getElementById("profileBox")) return;
  const s = getSession();
  const u = s ? getUsers()[s.email] : null;
  if (!u) {
    localStorage.removeItem("cs_session");
    window.location.href = "login.html";
    return;
  }
  document.getElementById("pfAvatar").textContent = u.name.charAt(0).toUpperCase();
  document.getElementById("pfName").textContent = u.name;
  document.getElementById("pfEmail").textContent = u.email;
  document.getElementById("pfJoined").textContent = fmtDate(u.joined);
  document.getElementById("pfNameInput").value = u.name;
  renderOrders();
  const lb = document.getElementById("loyaltyBox");
  if (lb) lb.innerHTML = loyaltyHTML(u.email);
  const bb = document.getElementById("baristaBanner");
  if (bb && u.role === "barista") {
    bb.innerHTML = '<div class="alert alert-success d-flex justify-content-between align-items-center">' +
      t("Та баристын эрхтэй байна.", "You have barista access.") +
      ' <a class="btn btn-gold btn-sm" href="barista.html">' + t("Баристын самбар", "Barista panel") + "</a></div>";
  }
}

function saveProfileName() {
  const s = getSession();
  const users = getUsers();
  const name = document.getElementById("pfNameInput").value.trim();
  const msg = document.getElementById("pfMsg");
  if (!s || !users[s.email]) return;
  if (!name) {
    msg.innerHTML = alertBox("danger", t("Нэрээ бичнэ үү.", "Please enter your name."));
    return;
  }
  users[s.email].name = name;
  setJSON("cs_users", users);
  setSession(users[s.email]);
  msg.innerHTML = alertBox("success", t("Нэр шинэчлэгдлээ.", "Name updated."));
  setTimeout(function () { window.location.reload(); }, 700);
}

// ===== Захиалга =====
const ORDER_TYPES = {
  beans: ["Кофены үр", "Coffee beans"],
  catering: ["Catering", "Catering"],
  vip: ["VIP өрөө", "VIP room"],
  giftcard: ["Бэлгийн карт", "Gift card"],
  other: ["Бусад", "Other"]
};
let currentOrderType = "beans";

function getOrders() { return getJSON("cs_orders", []); }

function showOrderType(type) {
  if (!ORDER_TYPES[type]) type = "beans";
  currentOrderType = type;
  document.querySelectorAll(".order-group").forEach(function (g) {
    g.style.display = g.dataset.type === type ? "" : "none";
  });
  document.querySelectorAll(".order-pill").forEach(function (b) {
    b.classList.toggle("active", b.dataset.type === type);
  });
  if (history.replaceState) history.replaceState(null, "", "#" + type);
}

function val(id) { const el = document.getElementById(id); return el ? el.value.trim() : ""; }
function selText(id) {
  const el = document.getElementById(id);
  return el && el.selectedIndex > -1 ? el.options[el.selectedIndex].textContent : "";
}

function submitOrder() {
  const msg = document.getElementById("orderMsg");
  const name = val("ordName");
  const phone = val("ordPhone");
  const note = val("ordNote");
  const type = currentOrderType;
  let date = "";
  let summary = "";
  const needMsg = t("Нэр, утасны дугаараа бөглөнө үү.", "Please fill in your name and phone number.");

  if (!name || !phone) { msg.innerHTML = alertBox("danger", needMsg); return; }

  if (type === "beans") {
    summary = selText("beanSize") + ", " + selText("beanGrind") + " × " + (val("beanQty") || 1);
  } else if (type === "catering") {
    date = val("catDate");
    if (!date) { msg.innerHTML = alertBox("danger", t("Арга хэмжээний огноогоо сонгоно уу.", "Please choose the event date.")); return; }
    summary = selText("catSet") + " × " + (val("catQty") || 1) +
      (val("catGuests") ? ", " + val("catGuests") + t(" хүн", " guests") : "") +
      (val("catPlace") ? ", " + val("catPlace") : "");
  } else if (type === "vip") {
    date = val("vipDate");
    if (!date) { msg.innerHTML = alertBox("danger", t("Огноогоо сонгоно уу.", "Please choose a date.")); return; }
    const g = parseInt(val("vipGuests"), 10);
    if (g > 20) { msg.innerHTML = alertBox("danger", t("VIP өрөө 20 хүртэл хүний багтаамжтай.", "The VIP room holds up to 20 people.")); return; }
    summary = (val("vipTime") ? val("vipTime") : "") + (g ? ", " + g + t(" хүн", " guests") : "");
  } else if (type === "giftcard") {
    summary = selText("giftAmount") + " × " + (val("giftQty") || 1);
  } else {
    if (!val("otherText")) { msg.innerHTML = alertBox("danger", t("Юу захиалахаа бичнэ үү.", "Please tell us what you would like.")); return; }
    summary = val("otherText");
  }
  if (note) summary += " — " + note;

  const s = getSession();
  let extra = "";
  if (s) {
    const list = getOrders();
    list.push({ id: Date.now(), email: s.email, type: type, date: date, summary: summary, name: name, phone: phone });
    setJSON("cs_orders", list);
    extra = ' <a href="profile.html">' + t("Профайл дээрээс харах", "See it in your profile") + "</a>";
  }
  msg.innerHTML = alertBox("success", t("Баярлалаа, ", "Thank you, ") + esc(name) + t("! Захиалгыг хүлээн авлаа. Бид тантай холбогдоно.", "! We received your order and will contact you.") + extra);
}

function renderOrders() {
  const box = document.getElementById("bookingList");
  const s = getSession();
  if (!box || !s) return;
  const mine = getOrders().filter(function (o) { return o.email === s.email; });
  if (mine.length === 0) {
    box.innerHTML = '<p class="text-muted mb-0">' + t("Захиалга одоогоор байхгүй.", "No orders yet.") + ' <a href="order.html">' + t("Захиалга өгөх", "Place an order") + "</a></p>";
    return;
  }
  box.innerHTML = '<ul class="list-group">' + mine.map(function (o) {
    const lbl = ORDER_TYPES[o.type] ? t(ORDER_TYPES[o.type][0], ORDER_TYPES[o.type][1]) : o.type;
    return '<li class="list-group-item d-flex justify-content-between align-items-start">' +
      "<div><strong>" + esc(lbl) + "</strong>" + (o.date ? " · " + esc(o.date) : "") +
      '<br><small class="text-muted">' + esc(o.summary) + "</small></div>" +
      '<button class="btn btn-sm btn-outline-danger" onclick="deleteOrder(' + o.id + ')">' + t("Устгах", "Delete") + "</button></li>";
  }).join("") + "</ul>";
}
function deleteOrder(id) {
  setJSON("cs_orders", getOrders().filter(function (o) { return o.id !== id; }));
  renderOrders();
}

function sendContact() {
  const name = val("ctName");
  const text = val("ctText");
  const msg = document.getElementById("contactMsg");
  if (!name || !text) {
    msg.innerHTML = alertBox("danger", t("Нэр болон мессежээ бичнэ үү.", "Please enter your name and message."));
    return;
  }
  msg.innerHTML = alertBox("success", t("Баярлалаа! Таны мессежийг хүлээн авлаа.", "Thank you! We received your message."));
}

// ===== Loyalty card =====
function getCards() { return getJSON("cs_cards", {}); }
function getCard(email) {
  const cards = getCards();
  if (!cards[email]) {
    cards[email] = { issued: new Date().toISOString(), stamps: [], redeemed: 0 };
    setJSON("cs_cards", cards);
  }
  return cards[email];
}
function saveCard(email, card) {
  const cards = getCards();
  cards[email] = card;
  setJSON("cs_cards", cards);
}
function cardExpiry(card) {
  const d = new Date(card.issued);
  d.setFullYear(d.getFullYear() + 1);
  return d;
}
function cardExpired(card) { return new Date() > cardExpiry(card); }

function loyaltyHTML(email) {
  const c = getCard(email);
  const n = Math.min(c.stamps.length, CARD_SLOTS);
  const expired = cardExpired(c);
  let slots = "";
  for (let i = 0; i < CARD_SLOTS; i++) {
    slots += i < n
      ? '<div class="stamp filled"><img src="images/logo.png" alt=""></div>'
      : '<div class="stamp"></div>';
  }
  slots += '<div class="stamp free' + (n >= CARD_SLOTS && !expired ? " earned" : "") + '"><i class="bi bi-star-fill"></i><span>FREE</span></div>';

  let status;
  if (expired) status = '<span class="text-danger"><i class="bi bi-exclamation-circle"></i> ' + t("Картын хугацаа дууссан. Баристад хэлж шинэ карт нээлгээрэй.", "Your card has expired. Ask the barista for a new one.") + "</span>";
  else if (n >= CARD_SLOTS) status = '<strong class="text-success"><i class="bi bi-gift"></i> ' + t("Танд 1 үнэгүй ундаа байна! Баристад үзүүлнэ үү.", "You have 1 free drink! Show this to the barista.") + "</strong>";
  else status = t("Үнэгүй ундаа хүртэл ", "Drinks left until your free one: ") + "<strong>" + (CARD_SLOTS - n) + "</strong>" + t(" ундаа үлдлээ.", ".");

  return '<div class="loyalty-card">' +
    '<div class="loyalty-top"><img src="images/logo.png" class="loyalty-logo" alt="Cornerstone"><span>' + t("Авсан огноо: ", "Issued: ") + fmtDate(c.issued) + "</span></div>" +
    '<div class="stamp-grid">' + slots + "</div>" +
    '<p class="loyalty-note">' + t("Санамж: Энэхүү Loyalty card нь 1 жилийн хугацаанд хүчинтэй. Дуусах огноо: ", "Note: this Loyalty card is valid for 1 year. Expires: ") + fmtDate(cardExpiry(c)) + "</p>" +
    "</div>" +
    '<p class="mt-3 mb-0">' + status + (c.redeemed ? ' <small class="text-muted">(' + t("Авсан үнэгүй ундаа: ", "Free drinks redeemed: ") + c.redeemed + ")</small>" : "") + "</p>";
}

// ===== Баристын самбар =====
let selectedCustomer = null;

function currentBarista() {
  const s = getSession();
  const u = s ? getUsers()[s.email] : null;
  return u && u.role === "barista" ? u : null;
}

function renderBarista() {
  if (!document.getElementById("baristaBox")) return;
  if (!getSession()) { window.location.href = "login.html"; return; }
  if (!currentBarista()) { window.location.href = "profile.html"; return; }
  renderCustomerList();
  renderSelected();
}

function renderCustomerList() {
  const box = document.getElementById("custList");
  if (!box) return;
  const q = (document.getElementById("custSearch").value || "").trim().toLowerCase();
  const list = Object.values(getUsers()).filter(function (u) {
    return u.role !== "barista" && (u.name.toLowerCase().indexOf(q) > -1 || u.email.indexOf(q) > -1);
  });
  if (!list.length) {
    box.innerHTML = '<p class="text-muted mb-0">' + t("Үйлчлүүлэгч олдсонгүй.", "No customers found.") + "</p>";
    return;
  }
  box.innerHTML = '<div class="list-group">' + list.map(function (u) {
    const c = getCard(u.email);
    return '<button type="button" class="list-group-item list-group-item-action d-flex justify-content-between align-items-center' +
      (selectedCustomer === u.email ? " active" : "") + '" data-email="' + esc(u.email) + '" onclick="selectCustomer(this.dataset.email)">' +
      "<span>" + esc(u.name) + "<br><small>" + esc(u.email) + "</small></span>" +
      '<span class="badge badge-green">' + Math.min(c.stamps.length, CARD_SLOTS) + "/" + CARD_SLOTS + "</span></button>";
  }).join("") + "</div>";
}

function selectCustomer(email) {
  selectedCustomer = email;
  document.getElementById("baristaMsg").innerHTML = "";
  renderCustomerList();
  renderSelected();
}

function renderSelected() {
  const box = document.getElementById("selectedBox");
  if (!box || !selectedCustomer) return;
  const u = getUsers()[selectedCustomer];
  if (!u) return;
  const c = getCard(u.email);
  let btn;
  if (cardExpired(c)) btn = '<button class="btn btn-gold" onclick="renewCard()">' + t("Шинэ карт нээх", "Open a new card") + "</button>";
  else if (c.stamps.length >= CARD_SLOTS) btn = '<button class="btn btn-gold" onclick="redeemFree()"><i class="bi bi-gift"></i> ' + t("Үнэгүй ундаа олгох", "Give the free drink") + "</button>";
  else btn = '<button class="btn btn-gold" onclick="addStamp()"><i class="bi bi-plus-circle"></i> ' + t("Тамга дарах", "Add a stamp") + "</button>";
  box.innerHTML = "<h5>" + esc(u.name) + '</h5><p class="text-muted">' + esc(u.email) + "</p>" +
    loyaltyHTML(u.email) + '<div class="mt-3">' + btn + "</div>";
}

function baristaMsg(type, text) {
  document.getElementById("baristaMsg").innerHTML = alertBox(type, text);
}

function addStamp() {
  const b = currentBarista();
  if (!b || !selectedCustomer) return;
  const c = getCard(selectedCustomer);
  if (cardExpired(c)) { baristaMsg("danger", t("Картын хугацаа дууссан байна.", "The card has expired.")); return; }
  if (c.stamps.length >= CARD_SLOTS) { baristaMsg("warning", t("Карт дүүрсэн. Үнэгүй ундаа олгоно уу.", "The card is full. Give the free drink.")); return; }
  c.stamps.push({ date: new Date().toISOString(), by: b.name });
  saveCard(selectedCustomer, c);
  baristaMsg("success", t("Тамга дарагдлаа (", "Stamp added (") + c.stamps.length + "/" + CARD_SLOTS + ").");
  renderCustomerList();
  renderSelected();
}

function redeemFree() {
  const b = currentBarista();
  if (!b || !selectedCustomer) return;
  const c = getCard(selectedCustomer);
  if (c.stamps.length < CARD_SLOTS || cardExpired(c)) return;
  saveCard(selectedCustomer, { issued: new Date().toISOString(), stamps: [], redeemed: (c.redeemed || 0) + 1 });
  baristaMsg("success", t("Үнэгүй ундаа олгогдлоо. Үйлчлүүлэгчид шинэ карт нээгдлээ.", "Free drink given. A new card was opened for the customer."));
  renderCustomerList();
  renderSelected();
}

function renewCard() {
  const b = currentBarista();
  if (!b || !selectedCustomer) return;
  const c = getCard(selectedCustomer);
  saveCard(selectedCustomer, { issued: new Date().toISOString(), stamps: [], redeemed: c.redeemed || 0 });
  baristaMsg("success", t("Шинэ карт нээгдлээ.", "A new card was opened."));
  renderCustomerList();
  renderSelected();
}

// ===== Хуудас ачаалахад =====
applyLang();
updateAuthUI();
renderProfile();
renderBarista();

const pageName = location.pathname.split("/").pop();
if ((pageName === "login.html" || pageName === "register.html") && getSession()) {
  window.location.href = "profile.html";
}

// Захиалгын хуудас
if (document.getElementById("orderMsg")) {
  const s = getSession();
  const note = document.getElementById("orderAuthNote");
  if (s) {
    document.getElementById("ordName").value = s.name;
    if (note) note.innerHTML = '<i class="bi bi-check-circle"></i> ' + t("Та нэвтэрсэн байна. Захиалга таны профайлд хадгалагдана.", "You are logged in. Your order will be saved in your profile.");
  } else if (note) {
    note.innerHTML = '<i class="bi bi-info-circle"></i> <a href="login.html">' + t("Нэвтэрвэл", "Log in") + "</a> " + t("захиалга профайл дээр хадгалагдана.", "to save your order in your profile.");
  }
  showOrderType(location.hash.replace("#", ""));
  window.addEventListener("hashchange", function () { showOrderType(location.hash.replace("#", "")); });
}

// Өнөөдрийн огноо
const todayEl = document.getElementById("today");
if (todayEl) {
  const d = new Date();
  if (getLang() === "en") {
    todayEl.textContent = d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  } else {
    const days = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
    todayEl.textContent = d.getFullYear() + " оны " + (d.getMonth() + 1) + "-р сарын " + d.getDate() + ", " + days[d.getDay()] + " гараг";
  }
}

// Баннер дээрх солигддог уриа
const sloganEl = document.getElementById("slogan");
if (sloganEl) {
  const slogans = [
    [t("Өөрсдөө хуурсан кофе, тайван орчин.", "Our own roasted coffee in a calm place.")],
    [t("Өглөө бүр шинэ амтаар эхэл.", "Start every morning with a fresh taste.")],
    [t("Таны арга хэмжээнд кофег бид авчирна.", "We bring the coffee to your event.")]
  ];
  let i = 0;
  setInterval(function () {
    sloganEl.classList.add("fade-out");
    setTimeout(function () {
      i = (i + 1) % slogans.length;
      sloganEl.textContent = slogans[i][0];
      sloganEl.classList.remove("fade-out");
    }, 600);
  }, 3500);
}
