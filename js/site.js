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
