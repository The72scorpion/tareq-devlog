// Motion for the project page. The page is complete without this file.
// It only changes transform, opacity and clip-path (plus a class or a number),
// and it does nothing when the device asks for less motion.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var canWatch = "IntersectionObserver" in window;

  // 1. Big numbers count up the first time they come into view.
  //    data-from sets where a number starts (0 if left out), data-decimals how many decimals it shows.
  var groups = document.querySelectorAll("[data-count-group]");
  function countUp(group) {
    var nums = group.querySelectorAll("[data-count]");
    var start = null;
    function show(n, eased) {
      var to = Number(n.getAttribute("data-count"));
      var from = Number(n.getAttribute("data-from") || 0);
      n.textContent = (from + (to - from) * eased).toFixed(Number(n.getAttribute("data-decimals") || 0));
    }
    function step(now) {
      if (start === null) start = now;
      var t = Math.min(1, (now - start) / 1200);
      var eased = 1 - Math.pow(1 - t, 3);
      nums.forEach(function (n) { show(n, eased); });
      if (t < 1) requestAnimationFrame(step);
    }
    nums.forEach(function (n) { show(n, 0); });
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

// Sprint 4. Each part plays once, the first time it is seen, and only means one thing:
// the thread is how far you have read, the strip is hand test 2,
// and the path shows which part of the setup changes.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (!("IntersectionObserver" in window)) return;

  function onceSeen(el, ratio, run) {
    var io = new IntersectionObserver(function (entries) {
      if (!entries[0].isIntersecting) return;
      io.disconnect();
      run();
    }, { threshold: ratio });
    io.observe(el);
  }

  // 1. The timeline thread draws itself as you scroll. Each time ticks in when the thread reaches it.
  var list = document.querySelector("[data-thread]");
  if (list) {
    var items = Array.prototype.slice.call(list.children);
    var best = 0, waiting = false;
    var line = document.createElement("li");        // the drawn line: an empty, hidden list item
    line.className = "thread";
    line.setAttribute("aria-hidden", "true");
    list.insertBefore(line, list.firstChild);
    list.classList.add("js-thread");
    function draw() {
      waiting = false;
      var r = list.getBoundingClientRect();
      var pen = window.innerHeight * 0.62 - r.top;   // the pen sits a little below the middle of the screen
      best = Math.max(best, Math.min(r.height, pen));  // it never goes back up
      line.style.transform = "scaleY(" + (r.height ? best / r.height : 1).toFixed(4) + ")";
      items.forEach(function (li) {
        if (!li.classList.contains("on") && best >= li.offsetTop + 12) li.classList.add("on");
      });
      if (best >= r.height) {
        window.removeEventListener("scroll", ask);
        window.removeEventListener("resize", ask);
      }
    }
    function ask() { if (!waiting) { waiting = true; requestAnimationFrame(draw); } }
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    ask();
  }

  // 2. Hand test 2: each moment lights up once for every time it was detected, then stays on.
  var strip = document.querySelector("[data-strip]");
  if (strip) {
    var moments = Array.prototype.slice.call(strip.querySelectorAll("li"));
    strip.classList.add("js-strip");
    onceSeen(strip, 0.8, function () {
      var at = 150;
      function later(ms, fn) { setTimeout(fn, ms); }
      moments.forEach(function (li) {
        var times = Number(li.getAttribute("data-n") || 0);
        var count = li.querySelector("i");
        for (var k = 1; k <= times; k++) {
          (function (k, start) {
            later(start, function () { li.classList.add("lit"); count.textContent = k; });
            later(start + 180, function () { li.classList.remove("lit"); });
          })(k, at);
          at += 290;
        }
        later(at - 60, function () { li.classList.add("done"); });
        at += 140;
      });
    });
  }

  // 3. The change of direction: the USB and laptop part fades, then the new path draws itself.
  var route = document.querySelector("[data-route]");
  if (route) {
    route.classList.add("js-route");
    onceSeen(route, 0.6, function () { route.classList.add("play"); });
  }
})();
