// Ажилтны (баристын) бүртгэлийн код: ЗӨВХӨН ЖИШЭЭ. Бодит ашиглалтад сервер талд шалгана.
const STAFF_CODE = "CORNER2026";
const CARD_SLOTS = 9;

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
function setJSON(key, val) {
  localStorage.setItem(key, JSON.stringify(val));
}
function fmtDate(iso) {
  const d = new Date(iso);
  if (isNaN(d)) return "";
  return d.getFullYear() + "." + String(d.getMonth() + 1).padStart(2, "0") + "." + String(d.getDate()).padStart(2, "0");
}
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
  // Өмнөх хувилбарын нэг хэрэглэгчийг шилжүүлэх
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

// Бүртгүүлэх
async function registerUser() {
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim().toLowerCase();
  const pass = document.getElementById("regPass").value;
  const msg = document.getElementById("regMsg");

  if (!name || !email || !/^\S+@\S+\.\S+$/.test(email)) {
    msg.innerHTML = '<div class="alert alert-danger">Нэр болон зөв имэйл хаягаа бичнэ үү.</div>';
    return;
  }
  if (pass.length < 6) {
    msg.innerHTML = '<div class="alert alert-danger">Нууц үг 6-аас дээш тэмдэгттэй байх ёстой.</div>';
    return;
  }
  const staffEl = document.getElementById("regStaff");
  const staffCode = staffEl ? staffEl.value.trim() : "";
  let role = "customer";
  if (staffCode) {
    if (staffCode !== STAFF_CODE) {
      msg.innerHTML = '<div class="alert alert-danger">Баристын код буруу байна.</div>';
      return;
    }
    role = "barista";
  }
  const users = getUsers();
  if (users[email]) {
    msg.innerHTML = '<div class="alert alert-warning">Энэ имэйл бүртгэлтэй байна. <a href="login.html">Нэвтрэх</a></div>';
    return;
  }
  users[email] = { name: name, email: email, role: role, pass: await sha256(pass), joined: new Date().toISOString() };
  setJSON("cs_users", users);
  setSession(users[email]);
  msg.innerHTML = '<div class="alert alert-success">Амжилттай бүртгэгдлээ! Профайл руу шилжиж байна...</div>';
  setTimeout(function () { window.location.href = "profile.html"; }, 1000);
}

// Нэвтрэх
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
    msg.innerHTML = '<div class="alert alert-danger">Имэйл эсвэл нууц үг буруу байна.</div>';
    return;
  }
  setSession(u);
  msg.innerHTML = '<div class="alert alert-success">Тавтай морил, ' + esc(u.name) + '! Профайл руу шилжиж байна...</div>';
  setTimeout(function () { window.location.href = "profile.html"; }, 1000);
}

// Навбар дахь "Нэвтрэх" -> нэвтэрсэн хэрэглэгчийн нэр + Гарах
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
    '<li><a class="dropdown-item" href="profile.html">Миний профайл</a></li>' +
    (s.role === "barista" ? '<li><a class="dropdown-item" href="barista.html">Баристын самбар</a></li>' : "") +
    '<li><a class="dropdown-item" href="#" id="logoutBtn">Гарах</a></li></ul>';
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
  renderBookings();
  const lb = document.getElementById("loyaltyBox");
  if (lb) lb.innerHTML = loyaltyHTML(u.email);
  const bb = document.getElementById("baristaBanner");
  if (bb && u.role === "barista") {
    bb.innerHTML = '<div class="alert alert-success d-flex justify-content-between align-items-center">Та баристын эрхтэй байна. <a class="btn btn-gold btn-sm" href="barista.html">Баристын самбар</a></div>';
  }
}

function saveProfileName() {
  const s = getSession();
  const users = getUsers();
  const name = document.getElementById("pfNameInput").value.trim();
  const msg = document.getElementById("pfMsg");
  if (!s || !users[s.email]) return;
  if (!name) {
    msg.innerHTML = '<div class="alert alert-danger">Нэрээ бичнэ үү.</div>';
    return;
  }
  users[s.email].name = name;
  setJSON("cs_users", users);
  setSession(users[s.email]);
  msg.innerHTML = '<div class="alert alert-success">Нэр шинэчлэгдлээ.</div>';
  setTimeout(function () { window.location.reload(); }, 700);
}

function getBookings() { return getJSON("cs_bookings", []); }

function renderBookings() {
  const box = document.getElementById("bookingList");
  const s = getSession();
  if (!box || !s) return;
  const mine = getBookings().filter(function (b) { return b.email === s.email; });
  if (mine.length === 0) {
    box.innerHTML = '<p class="text-muted mb-0">Захиалга одоогоор байхгүй. <a href="booking.html">Захиалга өгөх</a></p>';
    return;
  }
  box.innerHTML = '<ul class="list-group">' + mine.map(function (b) {
    return '<li class="list-group-item d-flex justify-content-between align-items-start">' +
      '<div><strong>' + esc(b.type) + '</strong> · ' + esc(b.date) +
      '<br><small class="text-muted">' + esc(b.package) + (b.guests ? ", " + esc(b.guests) + " хүн" : "") + "</small></div>" +
      '<button class="btn btn-sm btn-outline-danger" onclick="deleteBooking(' + b.id + ')">Устгах</button></li>';
  }).join("") + "</ul>";
}

function deleteBooking(id) {
  setJSON("cs_bookings", getBookings().filter(function (b) { return b.id !== id; }));
  renderBookings();
}

// ===== Захиалга =====
function sendBooking() {
  const name = document.getElementById("bkName").value.trim();
  const phone = document.getElementById("bkPhone").value.trim();
  const date = document.getElementById("bkDate").value;
  const msg = document.getElementById("bookMsg");

  if (!name || !phone || !date) {
    msg.innerHTML = '<div class="alert alert-danger">Нэр, утас, огноогоо бөглөнө үү.</div>';
    return;
  }
  const s = getSession();
  let extra = "";
  if (s) {
    const list = getBookings();
    list.push({
      id: Date.now(), email: s.email, name: name, phone: phone,
      type: document.getElementById("bkType").value, date: date,
      guests: document.getElementById("bkGuests").value,
      package: document.getElementById("bkPackage").value,
      note: document.getElementById("bkNote").value.trim()
    });
    setJSON("cs_bookings", list);
    extra = ' Захиалгаа <a href="profile.html">профайл</a> дээрээс харна уу.';
  }
  msg.innerHTML = '<div class="alert alert-success">Баярлалаа, ' + esc(name) + "! Захиалгыг хүлээн авлаа. Бид тантай холбогдоно." + extra + "</div>";
}

// ===== Санал хүсэлт =====
function sendContact() {
  const name = document.getElementById("ctName").value.trim();
  const text = document.getElementById("ctText").value.trim();
  const msg = document.getElementById("contactMsg");

  if (!name || !text) {
    msg.innerHTML = '<div class="alert alert-danger">Нэр болон мессежээ бичнэ үү.</div>';
    return;
  }
  msg.innerHTML = '<div class="alert alert-success">Баярлалаа! Таны мессежийг хүлээн авлаа.</div>';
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
      ? '<div class="stamp filled"><img src="images/logo.png" alt="тамга"></div>'
      : '<div class="stamp"></div>';
  }
  slots += '<div class="stamp free' + (n >= CARD_SLOTS && !expired ? " earned" : "") + '"><i class="bi bi-star-fill"></i><span>FREE</span></div>';

  let status;
  if (expired) status = '<span class="text-danger"><i class="bi bi-exclamation-circle"></i> Картын хугацаа дууссан. Баристад хэлж шинэ карт нээлгээрэй.</span>';
  else if (n >= CARD_SLOTS) status = '<strong class="text-success"><i class="bi bi-gift"></i> Танд 1 үнэгүй ундаа байна! Баристад үзүүлнэ үү.</strong>';
  else status = 'Үнэгүй ундаа хүртэл <strong>' + (CARD_SLOTS - n) + '</strong> ундаа үлдлээ.';

  return '<div class="loyalty-card">' +
    '<div class="loyalty-top"><img src="images/logo.png" class="loyalty-logo" alt="Cornerstone"><span>Авсан огноо: ' + fmtDate(c.issued) + '</span></div>' +
    '<div class="stamp-grid">' + slots + '</div>' +
    '<p class="loyalty-note">Санамж: Энэхүү Loyalty card нь 1 жилийн хугацаанд хүчинтэй. Дуусах огноо: ' + fmtDate(cardExpiry(c)) + '</p>' +
    '</div>' +
    '<p class="mt-3 mb-0">' + status + (c.redeemed ? ' <small class="text-muted">(Авсан үнэгүй ундаа: ' + c.redeemed + ')</small>' : "") + '</p>';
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
    box.innerHTML = '<p class="text-muted mb-0">Үйлчлүүлэгч олдсонгүй.</p>';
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
  if (cardExpired(c)) btn = '<button class="btn btn-gold" onclick="renewCard()">Шинэ карт нээх</button>';
  else if (c.stamps.length >= CARD_SLOTS) btn = '<button class="btn btn-gold" onclick="redeemFree()"><i class="bi bi-gift"></i> Үнэгүй ундаа олгох</button>';
  else btn = '<button class="btn btn-gold" onclick="addStamp()"><i class="bi bi-plus-circle"></i> Тамга дарах</button>';
  box.innerHTML = "<h5>" + esc(u.name) + '</h5><p class="text-muted">' + esc(u.email) + "</p>" +
    loyaltyHTML(u.email) + '<div class="mt-3">' + btn + "</div>";
}

function baristaMsg(type, text) {
  document.getElementById("baristaMsg").innerHTML = '<div class="alert alert-' + type + '">' + text + "</div>";
}

function addStamp() {
  const b = currentBarista();
  if (!b || !selectedCustomer) return;
  const c = getCard(selectedCustomer);
  if (cardExpired(c)) { baristaMsg("danger", "Картын хугацаа дууссан байна."); return; }
  if (c.stamps.length >= CARD_SLOTS) { baristaMsg("warning", "Карт дүүрсэн. Үнэгүй ундаа олгоно уу."); return; }
  c.stamps.push({ date: new Date().toISOString(), by: b.name });
  saveCard(selectedCustomer, c);
  baristaMsg("success", "Тамга дарагдлаа (" + c.stamps.length + "/" + CARD_SLOTS + ").");
  renderCustomerList();
  renderSelected();
}

function redeemFree() {
  const b = currentBarista();
  if (!b || !selectedCustomer) return;
  const c = getCard(selectedCustomer);
  if (c.stamps.length < CARD_SLOTS || cardExpired(c)) return;
  saveCard(selectedCustomer, { issued: new Date().toISOString(), stamps: [], redeemed: (c.redeemed || 0) + 1 });
  baristaMsg("success", "Үнэгүй ундаа олгогдлоо. Үйлчлүүлэгчид шинэ карт нээгдлээ.");
  renderCustomerList();
  renderSelected();
}

function renewCard() {
  const b = currentBarista();
  if (!b || !selectedCustomer) return;
  const c = getCard(selectedCustomer);
  saveCard(selectedCustomer, { issued: new Date().toISOString(), stamps: [], redeemed: c.redeemed || 0 });
  baristaMsg("success", "Шинэ карт нээгдлээ.");
  renderCustomerList();
  renderSelected();
}

// ===== Хуудас ачаалахад =====
updateAuthUI();
renderProfile();
renderBarista();

const pageName = location.pathname.split("/").pop();
if ((pageName === "login.html" || pageName === "register.html") && getSession()) {
  window.location.href = "profile.html";
}

// Захиалгын хуудас: нэвтэрсэн бол нэрийг нөхөх
const bkNameEl = document.getElementById("bkName");
if (bkNameEl) {
  const s = getSession();
  const note = document.getElementById("bookAuthNote");
  if (s) {
    bkNameEl.value = s.name;
    if (note) note.innerHTML = '<i class="bi bi-check-circle"></i> Та нэвтэрсэн байна. Захиалга таны профайлд хадгалагдана.';
  } else if (note) {
    note.innerHTML = '<i class="bi bi-info-circle"></i> <a href="login.html">Нэвтэрвэл</a> захиалга профайл дээр хадгалагдана.';
  }
}

// ===== Өнөөдрийн огноо =====
const todayEl = document.getElementById("today");
if (todayEl) {
  const days = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
  const d = new Date();
  todayEl.textContent =
    d.getFullYear() + " оны " + (d.getMonth() + 1) + "-р сарын " +
    d.getDate() + ", " + days[d.getDay()] + " гараг";
}

// ===== Баннер дээрх солигддог уриа =====
const sloganEl = document.getElementById("slogan");
if (sloganEl) {
  const slogans = [
    "Өөрсдөө хуурсан кофе, тайван орчин.",
    "Өглөө бүр шинэ амтаар эхэл.",
    "Таны арга хэмжээнд кофег бид авчирна."
  ];
  let i = 0;
  setInterval(function () {
    sloganEl.classList.add("fade-out");
    setTimeout(function () {
      i = (i + 1) % slogans.length;
      sloganEl.textContent = slogans[i];
      sloganEl.classList.remove("fade-out");
    }, 600);
  }, 3500);
}
