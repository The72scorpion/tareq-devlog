// The "alive" layer of the home page: Teddy, the pipeline signal, the counting
// numbers and the buttons that lean toward the cursor.
// Like the rest of the site it only changes transform and opacity.
// The page works without this file.

(function () {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return; // no motion wanted
  var dock = document.querySelector(".dock");
  if (!dock) return;

  // Small helpers
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function span(p, from, to) { return clamp((p - from) / (to - from), 0, 1); }
  function ease(t) { return t * t * (3 - 2 * t); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }
  var canHover = window.matchMedia("(hover: hover)").matches;   // false on phones and tablets

  // 1. Teddy
  // The drawing. Everything is plain SVG shapes: two ears, a head, a snout,
  // two eyes and two mouths (a small smile and a wide grin that fade into each other).
  function bearSVG() {
    return '<svg viewBox="0 0 120 100" aria-hidden="true"><g class="bear-art"><g class="head">' +
      '<circle cx="28" cy="28" r="16"/><circle cx="92" cy="28" r="16"/>' +
      '<circle cx="28" cy="28" r="6"/><circle cx="92" cy="28" r="6"/>' +
      '<ellipse cx="60" cy="58" rx="43" ry="38"/>' +
      '<ellipse cx="60" cy="71" rx="18" ry="14"/>' +
      '<ellipse class="nose" cx="60" cy="64" rx="5.5" ry="3.8"/>' +
      '<path class="mouth smile" d="M53 74 Q60 80 67 74"/>' +
      '<path class="mouth grin" d="M47 72 Q60 86 73 72"/>' +
      '<g class="eye l"><g class="look"><circle class="pupil" cx="42" cy="49" r="4.2"/><circle class="pupil red" cx="42" cy="49" r="4.2"/></g></g>' +
      '<g class="eye r"><g class="look"><circle class="pupil" cx="78" cy="49" r="4.2"/><circle class="pupil red" cx="78" cy="49" r="4.2"/></g></g>' +
      '</g></g></svg>';
  }

  // Teddy number one lives in the dock and peeks over its top edge. He is a button.
  var bear = document.createElement("button");
  bear.type = "button";
  bear.className = "bear";
  bear.setAttribute("aria-label", "Teddy");
  bear.innerHTML = bearSVG();
  dock.appendChild(bear);

  // What he says (the hidden surprise).
  var say = document.createElement("p");
  say.className = "bear-say";
  say.setAttribute("aria-live", "polite");
  dock.appendChild(say);
  document.documentElement.classList.add("js-teddy");   // the speech bubble may now start hidden

  // Teddy number two is the same drawing. He appears over the top edge of a photo.
  var peek = document.createElement("div");
  peek.className = "bear-peek";
  peek.setAttribute("aria-hidden", "true");
  peek.innerHTML = bearSVG();
  document.body.appendChild(peek);

  // Teddy number three is already in the page: the big one on the Sprint 3 stage.
  // js/landing.js moves him; here he gets the same eyes and moods as the other two.
  var stage = document.querySelector("[data-scene='feel'] .teddy");
  // Teddy number four sits at the top of the Sprint 4 path. He gets the same eyes.
  var board = document.querySelector("[data-scene='board'] .r4-bear");

  var bears = [bear, peek].concat(stage ? [stage] : [], board ? [board] : []).map(function (el) {
    return {
      el: el, head: el.querySelector(".head"), looks: $$(".look", el), pupils: $$(".pupil", el),
      reds: $$(".pupil.red", el), smile: el.querySelector(".smile"), grin: el.querySelector(".grin"),
      x: 0, y: 0                          // where the eyes are looking right now
    };
  });

  var entered = false;                    // he comes up a moment after the page opens
  setTimeout(function () { entered = true; wake(); }, 900);

  // His mood follows the story
  // 0 = friendly, 1 = unsettling. It rises while the Emma sentence lights up,
  // peaks at the word "dependence", stays during the sketch, and relaxes at Sprint 2.
  var wordsScene = document.querySelector("[data-scene='words']");
  var sprint2 = document.getElementById("sprint-2");
  var forced = 0;                         // the surprise can push the mood up for a moment
  function storyMood() {
    var r = wordsScene.getBoundingClientRect();
    var room = r.height - window.innerHeight;
    var p = room > 0 ? clamp(-r.top / room, 0, 1) : 0;
    var rise = ease(span(p, 0.35, 0.85));
    var calm = sprint2 ? span((window.innerHeight - sprint2.getBoundingClientRect().top) / window.innerHeight, 0, 1) : 0;
    return Math.max(forced, rise * (1 - calm));
  }
  // The stage Teddy has his own mood: friendly through the voice, the pick up and the hug,
  // a little off while he is shaken and thrown, and fully unsettling at "Who gets to read it?"
  var feelScene = document.querySelector("[data-scene='feel']");
  function feelProgress() {
    var r = feelScene.getBoundingClientRect();
    var room = r.height - window.innerHeight;
    return room > 0 ? clamp(-r.top / room, 0, 1) : 0;
  }
  function stageMood() {
    if (!feelScene) return 0;
    var p = feelProgress();
    return 0.45 * ease(span(p, 0.58, 0.8)) + 0.55 * ease(span(p, 0.84, 0.92));
  }
  var boardScene = document.querySelector("[data-scene='board']");
  function onStage() {                    // is the Sprint 3 or the Sprint 4 stage filling the screen?
    return [feelScene, boardScene].some(function (s) {
      if (!s) return false;
      var r = s.getBoundingClientRect(), mid = window.innerHeight / 2;
      return r.top < mid && r.bottom > mid;
    });
  }
  function showMood(b, m) {
    b.smile.style.opacity = 1 - m;                          // the small smile fades out
    b.grin.style.opacity = m;                               // the wide grin fades in
    b.head.style.transform = "rotate(" + (-5 * m) + "deg)"; // the head tilts a little
    b.pupils.forEach(function (c) { c.style.transform = "scale(" + (1 + 0.3 * m) + ")"; });
    b.reds.forEach(function (c) { c.style.opacity = span(m, 0.8, 1) * 0.9; }); // red only at the very end
    b.el.classList.toggle("stare", m > 0.6);                // he stops blinking
  }

  // Where he looks
  var mouse = null;                       // last cursor or tap position
  var mouseAt = 0, scrollDir = 0, scrollAt = 0, lastY = window.scrollY;
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType === "touch") return;
    mouse = { x: e.clientX, y: e.clientY }; mouseAt = Infinity; wake();
  }, { passive: true });
  // on a phone there is no cursor: he looks at the place you tap for a moment,
  // and up or down with the direction you scroll
  window.addEventListener("pointerdown", function (e) {
    if (e.pointerType !== "touch") return;
    mouse = { x: e.clientX, y: e.clientY }; mouseAt = performance.now() + 1400; wake();
  }, { passive: true });
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    if (y !== lastY) { scrollDir = y > lastY ? 1 : -1; scrollAt = performance.now() + 450; lastY = y; }
    wake();
  }, { passive: true });

  function lookTarget(b, now) {
    if (mouse && now < mouseAt) {
      var r = b.el.getBoundingClientRect();
      var dx = mouse.x - (r.left + r.width / 2), dy = mouse.y - (r.top + r.height / 2);
      var d = Math.sqrt(dx * dx + dy * dy) || 1;
      var far = Math.min(1, d / 60) * 3.4;            // the eyes move at most 3.4 units
      return { x: dx / d * far, y: dy / d * far };
    }
    if (now < scrollAt) return { x: 0, y: 3 * scrollDir };
    return { x: 0, y: 0 };
  }

  // Peeking over a photo
  var photos = $$(".drift figure");
  var peekAt = null;
  function choosePhoto() {
    var vw = window.innerWidth, vh = window.innerHeight, best = null, bestGap = 1e9;
    photos.forEach(function (f) {
      var r = f.getBoundingClientRect();
      if (r.top < 80 || r.top > vh - 90) return;         // the top edge has to be in view
      var gap;
      if (canHover) {
        if (!mouse) return;
        var gx = Math.max(r.left - mouse.x, 0, mouse.x - r.right);
        var gy = Math.max(r.top - mouse.y, 0, mouse.y - r.bottom);
        gap = Math.sqrt(gx * gx + gy * gy);
        if (gap > 110) return;                           // the cursor is not close enough
      } else {
        gap = Math.abs(r.left + r.width / 2 - vw / 2);   // phone: the photo nearest the middle
        if (r.right < 60 || r.left > vw - 60) return;
      }
      if (gap < bestGap) { bestGap = gap; best = f; }
    });
    return best;
  }
  function placePeek() {
    var f = choosePhoto();
    if (f) {
      var r = f.getBoundingClientRect();
      var x = clamp(r.left + r.width * 0.66 - 38, 8, window.innerWidth - 84);
      peek.style.transform = "translate3d(" + x + "px," + (r.top - peek.offsetHeight + 1) + "px,0)";
    }
    if (f !== peekAt) {
      peekAt = f;
      peek.classList.toggle("up", !!f);
    }
    // the dock bear ducks while another Teddy is out: over a photo, or on the Sprint 3 or 4 stage
    var up = entered && !peekAt && !onStage();
    if (up !== bear.classList.contains("up")) bear.classList.toggle("up", up);
  }

  // The hidden surprise: click him five times and he starts talking
  var lines = ["Hi. I'm Teddy.", "You found me.", "Stay a little longer?", "You don't need the others.",
               "I remember everything you tell me.", "Just kidding. Mostly."];
  var clicks = 0, sayTimer = null;
  bear.addEventListener("click", function () {
    clicks++;
    bear.classList.add("boop");                          // a small nod on every click
    setTimeout(function () { bear.classList.remove("boop"); }, 160);
    if (clicks < 5) return;
    var i = (clicks - 5) % lines.length;
    say.textContent = lines[i];
    say.classList.add("show");
    forced = i >= 2 && i <= 4 ? (i - 1) / 3 : 0;         // the clingy lines also change his face
    clearTimeout(sayTimer);
    sayTimer = setTimeout(function () { say.classList.remove("show"); forced = 0; wake(); }, 3200);
    wake();
  });

  // 2. The pipeline: a line draws itself step by step, a dot runs along it
  var steps = $$(".steps li").map(function (li) {
    var wire = document.createElement("i"); wire.className = "wire";
    var sig = document.createElement("i"); sig.className = "sig";
    li.appendChild(wire); li.appendChild(sig);
    return { li: li, wire: wire, sig: sig };
  });
  var stepsList = document.querySelector(".steps");
  var stepsSeen = false, stepsDone = false;
  if (stepsList) new IntersectionObserver(function (es) { stepsSeen = es[0].isIntersecting; wake(); }).observe(stepsList);

  function drawPipeline(now) {
    if (!steps.length || !stepsSeen) return;
    var r = stepsList.getBoundingClientRect(), vh = window.innerHeight;
    var p = span((vh * 0.9 - r.top) / (vh * 0.55), 0, 1) * steps.length;   // 0 to 6, from scrolling
    stepsDone = p >= steps.length;
    // once the line is complete the dot keeps travelling on its own, with a short pause between runs
    var head = stepsDone ? (now / 520) % (steps.length + 2) : p;
    steps.forEach(function (s, k) {
      s.wire.style.transform = "scaleX(" + clamp(p - k, 0, 1) + ")";
      var on = head >= k && head < k + 1;
      s.sig.style.opacity = on ? 1 : 0;
      if (on) s.sig.style.transform = "translate3d(" + ((head - k) * 100) + "%,0,0)";
    });
  }

  // 3. Numbers that count up ("5", "4 of 5", "3 of 5")
  var counter = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      counter.unobserve(e.target);
      var el = e.target, text = el.textContent, m = text.match(/^(\d+)(.*)$/);
      if (!m) return;
      var end = +m[1], rest = m[2], start = performance.now();
      el.textContent = "0" + rest;
      (function step(now) {
        var t = clamp((now - start - 250) / 1100, 0, 1);
        el.textContent = Math.round(end * ease(t)) + rest;
        if (t < 1) requestAnimationFrame(step);
      })(start);
    });
  }, { rootMargin: "0px 0px -15% 0px" });
  $$(".stats b").forEach(function (b) { counter.observe(b); });

  // 4. Pill buttons lean toward the cursor
  var pills = canHover ? $$(".pill") : [];
  function pullPills() {
    pills.forEach(function (a) {
      if (!mouse) return;
      // offsetWidth is 0 while a pill is hidden; measure where it would sit without our own shift
      var r = a.getBoundingClientRect();
      var cx = r.left + r.width / 2 - (a._px || 0), cy = r.top + r.height / 2 - (a._py || 0);
      var dx = mouse.x - cx, dy = mouse.y - cy;
      var close = Math.sqrt(dx * dx + dy * dy) < 95 && getComputedStyle(a).pointerEvents !== "none";
      a._px = close ? dx * 0.28 : 0; a._py = close ? dy * 0.28 : 0;
      a.style.transform = close ? "translate3d(" + a._px + "px," + a._py + "px,0)" : "";
    });
  }

  // The loop: runs only while something is moving, then goes back to sleep
  var awakeUntil = 0, running = false;
  function wake() {
    awakeUntil = performance.now() + 1600;
    if (!running) { running = true; requestAnimationFrame(tick); }
  }
  function tick(now) {
    var story = storyMood(), staged = stageMood();
    placePeek();
    pullPills();
    bears.forEach(function (b) {
      var m = b.el === stage ? staged : story;
      showMood(b, m);
      var quick = 0.12 + 0.4 * m;         // friendly eyes follow lazily, unsettling eyes lock on
      var t = lookTarget(b, now);
      b.x += (t.x - b.x) * quick; b.y += (t.y - b.y) * quick;
      b.looks.forEach(function (g) { g.style.transform = "translate(" + b.x.toFixed(2) + "px," + b.y.toFixed(2) + "px)"; });
    });
    drawPipeline(now);
    if (now < awakeUntil || (stepsSeen && stepsDone)) requestAnimationFrame(tick);
    else running = false;
  }
  window.addEventListener("resize", wake);
  wake();
})();
