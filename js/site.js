// Small helpers for the dev log. The site works without this file.

// 1. Click a photo or storyboard panel to see it large.
(function () {
  var buttons = document.querySelectorAll("button[data-zoom]");
  if (!buttons.length || !window.HTMLDialogElement) return;

  var box = document.createElement("dialog");
  box.className = "lb";
  box.setAttribute("aria-label", "Enlarged image");
  box.innerHTML = '<button type="button">Close</button><img alt=""><p></p>';
  document.body.appendChild(box);

  var big = box.querySelector("img");
  var cap = box.querySelector("p");

  buttons.forEach(function (b) {
    b.addEventListener("click", function () {
      var img = b.querySelector("img");
      big.src = img.currentSrc || img.src;
      big.alt = img.alt;
      cap.textContent = b.getAttribute("data-zoom");
      box.showModal();
    });
  });
  box.querySelector("button").addEventListener("click", function () { box.close(); });
  box.addEventListener("click", function (e) { if (e.target === box) box.close(); });
})();

// 2. Highlight the current section in the sprint navigation.
(function () {
  var links = document.querySelectorAll(".subnav a[href^='#']");
  if (!links.length || !("IntersectionObserver" in window)) return;

  var byId = {};
  links.forEach(function (a) { byId[a.getAttribute("href").slice(1)] = a; });

  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.remove("on"); });
      var a = byId[e.target.id];
      a.classList.add("on");
      var list = a.closest("ul");
      if (list.scrollWidth > list.clientWidth) {
        list.scrollLeft = a.offsetLeft - list.clientWidth / 2 + a.offsetWidth / 2;
      }
    });
  }, { rootMargin: "-30% 0px -65% 0px" });

  Object.keys(byId).forEach(function (id) {
    var el = document.getElementById(id);
    if (el) seen.observe(el);
  });
})();

// 3. Motion that every page shares. Skipped when the device asks for less motion.
(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  // a) The reading line at the top. Its width is how far down the page you are.
  var bar = document.createElement("div");
  bar.className = "progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  function fill() {
    var room = document.documentElement.scrollHeight - window.innerHeight;
    bar.style.transform = "scaleX(" + (room > 0 ? Math.min(1, window.scrollY / room) : 0) + ")";
  }
  window.addEventListener("scroll", fill, { passive: true });
  window.addEventListener("resize", fill);
  fill();

  // b) Photos lean toward the cursor when it comes near. Only on devices with a real cursor.
  var photos = Array.prototype.slice.call(document.querySelectorAll(".drift figure, .shots figure"));
  if (!photos.length || !window.matchMedia("(hover: hover)").matches) return;
  photos.forEach(function (f) { f.classList.add("tilt"); });
  document.documentElement.classList.add("js-tilt");   // lets the drift captions hide until the cursor is near
  var REACH = 140;                       // how many pixels away a photo starts to react
  var mx = -9999, my = -9999, waiting = false;
  function lean() {
    waiting = false;
    photos.forEach(function (f) {
      var r = f.getBoundingClientRect();
      if (r.bottom < -REACH || r.top > window.innerHeight + REACH) return;
      // distance from the cursor to the edge of the photo (0 when the cursor is on it)
      var gapX = Math.max(r.left - mx, 0, mx - r.right);
      var gapY = Math.max(r.top - my, 0, my - r.bottom);
      var near = Math.max(0, 1 - Math.sqrt(gapX * gapX + gapY * gapY) / REACH);
      if (!near) { f.style.transform = ""; f.classList.remove("near"); return; }
      // where the cursor is compared to the middle of the photo, from -1 to 1
      var dx = Math.max(-1, Math.min(1, (mx - (r.left + r.width / 2)) / (r.width / 2 + REACH)));
      var dy = Math.max(-1, Math.min(1, (my - (r.top + r.height / 2)) / (r.height / 2 + REACH)));
      f.style.transform = "perspective(900px) rotateX(" + (-dy * 5 * near) + "deg) rotateY(" + (dx * 5 * near) +
        "deg) scale(" + (1 + 0.03 * near) + ")";
      f.classList.toggle("near", near > 0.2);
    });
  }
  function ask() { if (!waiting) { waiting = true; requestAnimationFrame(lean); } }
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    mx = e.clientX; my = e.clientY; ask();
  }, { passive: true });
  window.addEventListener("scroll", ask, { passive: true });
  document.addEventListener("pointerleave", function () { mx = my = -9999; ask(); });
})();

// 4. Teddy's voice. Only one clip plays at a time.
//    Dev log, Sprint 3: each clip in [data-listen] becomes a row with a Play button that turns into Stop.
//    The line under a row fills while it plays and stays full once you've heard it.
//    Without this file the browser's own player shows.
//    A video in .clip keeps the browser's own player, and stops the clips when it plays (and the other way round).
//    Home page: a [data-voice] button plays one clip. The Sprint 3 scene (js/landing.js) sends it
//    "voice:auto" when the bubble turns into the new voice, so it plays once by itself. Browsers only
//    allow that after a click, tap or key press on the page; if it isn't allowed yet, it tries again
//    the next time the new voice appears, and the button always works.
(function () {
  var playing = null;
  var videos = document.querySelectorAll(".clip video");

  function stop(c) {
    cancelAnimationFrame(c.raf);
    c.audio.pause();
    c.audio.currentTime = 0;
    c.off();
    if (playing === c) playing = null;
  }
  function show(c) {
    if (playing && playing !== c) stop(playing);
    playing = c;
    videos.forEach(function (v) { v.pause(); });
    c.on();
  }
  function start(c) {
    show(c);
    var p = c.audio.play();
    if (p && p.catch) p.catch(function () { stop(c); });
  }
  function wire(c, btn) {
    c.raf = 0;
    c.heard = false;
    c.audio.addEventListener("ended", function () { c.heard = true; stop(c); });
    c.audio.addEventListener("error", function () { if (playing === c) stop(c); });
    btn.addEventListener("click", function () { c.auto = true; if (playing === c) stop(c); else start(c); });
  }

  videos.forEach(function (v) {
    v.addEventListener("play", function () { if (playing) stop(playing); });
  });

  // the rows in the dev log
  document.querySelectorAll("[data-listen] li").forEach(function (li) {
    var audio = li.querySelector("audio");
    var name = li.querySelector(".listen-name");
    var len = li.querySelector(".listen-len");
    if (!audio || !name) return;
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "listen-btn";
    var state = document.createElement("span");
    state.className = "listen-state";
    state.textContent = "Play";
    var bar = document.createElement("span");
    bar.className = "listen-bar";
    btn.appendChild(state);
    btn.appendChild(document.createTextNode(" "));
    btn.appendChild(name);
    if (len) { btn.appendChild(document.createTextNode(" ")); btn.appendChild(len); }
    btn.appendChild(bar);
    audio.controls = false;
    li.textContent = "";
    li.appendChild(btn);
    li.appendChild(audio);
    li.classList.add("js");

    var c = { audio: audio };
    function fill(f) { bar.style.transform = "scaleX(" + f + ")"; }
    function tick() {
      if (audio.duration) fill(Math.min(1, audio.currentTime / audio.duration));
      c.raf = requestAnimationFrame(tick);
    }
    c.on = function () { state.textContent = "Stop"; btn.classList.add("on"); fill(0); cancelAnimationFrame(c.raf); tick(); };
    c.off = function () { state.textContent = "Play"; btn.classList.remove("on"); fill(c.heard ? 1 : 0); };
    wire(c, btn);
  });

  // the button on the home page
  document.querySelectorAll("button[data-voice]").forEach(function (btn) {
    var label = btn.textContent;
    var audio = new Audio();
    audio.preload = "none";
    audio.src = btn.getAttribute("data-voice");
    var c = { audio: audio, auto: false };
    c.on = function () { btn.style.minWidth = btn.getBoundingClientRect().width + "px"; btn.textContent = "Stop"; btn.classList.add("on"); };
    c.off = function () { btn.textContent = label; btn.classList.remove("on"); };
    wire(c, btn);
    btn.addEventListener("voice:auto", function () {
      if (c.auto || playing) return;
      c.auto = true;
      var p = audio.play();
      if (!p || !p.then) { show(c); return; }
      p.then(function () { show(c); }, function () { c.auto = false; });
    });
  });
})();
