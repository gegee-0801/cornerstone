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