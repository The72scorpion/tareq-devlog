// Motion for the project page. The page is complete without this file.
// Like the rest of the site it only changes transform and opacity,
// and it does nothing when the device asks for less motion.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var canWatch = "IntersectionObserver" in window;

  // 1. Big numbers count up the first time they come into view.
  var groups = document.querySelectorAll("[data-count-group]");
  function countUp(group) {
    var nums = group.querySelectorAll("[data-count]");
    var start = null;
    function step(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / 1200);
      var eased = 1 - Math.pow(1 - t, 3);
      nums.forEach(function (n) { n.textContent = Math.round(eased * Number(n.getAttribute("data-count"))); });
      if (t < 1) requestAnimationFrame(step);
    }
    nums.forEach(function (n) { n.textContent = "0"; });
    requestAnimationFrame(step);
  }
  if (canWatch && groups.length) {
    var once = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        once.unobserve(e.target);
        countUp(e.target);
      });
    }, { threshold: 0.6 });
    groups.forEach(function (g) { once.observe(g); });
  }

  // 2. The motion signal draws itself and the moments light up as the line reaches them.
  var box = document.querySelector("[data-signal]");
  if (!box) return;
  var cover = box.querySelector(".sig-cover");
  var head = box.querySelector(".sig-head");
  var chips = Array.prototype.slice.call(box.querySelectorAll("[data-at]"));
  var WIDTH = 640, DRAW = 9500, HOLD = 2600, FADE = 450;   // drawing width and timings in ms
  var CYCLE = DRAW + HOLD + FADE;
  box.classList.add("js-signal");

  var running = false, clock = 0, last = null;
  function frame(now) {
    if (!running) { last = null; return; }
    if (last !== null) clock = (clock + (now - last)) % CYCLE;
    last = now;
    var p = Math.min(1, clock / DRAW);
    var x = p * WIDTH;
    cover.style.transform = "translateX(" + x + "px)";
    head.style.transform = "translateX(" + x + "px)";
    head.style.opacity = clock < DRAW ? 0.55 : 0;
    var fading = clock > DRAW + HOLD;
    box.classList.toggle("fade", fading);
    chips.forEach(function (c) { c.classList.toggle("on", !fading && p >= Number(c.getAttribute("data-at"))); });
    requestAnimationFrame(frame);
  }
  function play(on) {
    if (on === running) return;
    running = on;
    if (on) requestAnimationFrame(frame);
  }
  if (canWatch) {
    new IntersectionObserver(function (entries) {
      play(entries[0].isIntersecting);
    }, { threshold: 0.35 }).observe(box);
  } else {
    play(true);
  }
})();
