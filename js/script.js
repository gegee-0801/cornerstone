// 1. Өнөөдрийн огноо
const todayEl = document.getElementById("today");
if (todayEl) {
  const days = ["Ням", "Даваа", "Мягмар", "Лхагва", "Пүрэв", "Баасан", "Бямба"];
  const d = new Date();
  todayEl.textContent =
    d.getFullYear() + " оны " + (d.getMonth() + 1) + "-р сарын " +
    d.getDate() + ", " + days[d.getDay()] + " гараг";
}

// 2. Баннер дээрх солигддог уриа
const sloganEl = document.getElementById("slogan");
if (sloganEl) {
  const slogans = [
    "Шинэхэн нунтагласан кофе, тайван орчин.",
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

// 3. Бүртгүүлэх
function registerUser() {
  const name = document.getElementById("regName").value.trim();
  const email = document.getElementById("regEmail").value.trim();
  const pass = document.getElementById("regPass").value;
  const msg = document.getElementById("regMsg");

  if (!name || !email || pass.length < 4) {
    msg.innerHTML = '<div class="alert alert-danger">Бүх талбарыг бөглөнө үү (нууц үг 4+ тэмдэгт).</div>';
    return;
  }
  localStorage.setItem("user", JSON.stringify({ name: name, email: email, pass: pass }));
  msg.innerHTML = '<div class="alert alert-success">Амжилттай бүртгэгдлээ! Одоо нэвтэрнэ үү.</div>';
  setTimeout(function () { window.location.href = "login.html"; }, 1200);
}

// 4. Нэвтрэх
function loginUser() {
  const email = document.getElementById("loginEmail").value.trim();
  const pass = document.getElementById("loginPass").value;
  const msg = document.getElementById("loginMsg");
  const user = JSON.parse(localStorage.getItem("user"));

  if (user && user.email === email && user.pass === pass) {
    msg.innerHTML = '<div class="alert alert-success">Тавтай морил, ' + user.name + '!</div>';
  } else {
    msg.innerHTML = '<div class="alert alert-danger">Имэйл эсвэл нууц үг буруу байна.</div>';
  }
}

// 5. Захиалга
function sendBooking() {
  const name = document.getElementById("bkName").value.trim();
  const phone = document.getElementById("bkPhone").value.trim();
  const date = document.getElementById("bkDate").value;
  const msg = document.getElementById("bookMsg");

  if (!name || !phone || !date) {
    msg.innerHTML = '<div class="alert alert-danger">Нэр, утас, огноогоо бөглөнө үү.</div>';
    return;
  }
  msg.innerHTML = '<div class="alert alert-success">Баярлалаа, ' + name + '! Захиалгыг хүлээн авлаа. Бид тантай холбогдоно.</div>';
}

// 6. Санал хүсэлт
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
