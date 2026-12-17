// Scroll animations for the home page.
// Everything here only changes transform and opacity (plus one clip-path in Sprint 4), so it stays smooth.

(function () {
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (calm) return; // the page stays a normal, fully visible page

  var root = document.documentElement;
  root.classList.add("motion");

  // Small helpers
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function ease(t) { return t * t * (3 - 2 * t); }               // soft start and stop
  function span(p, from, to) { return clamp((p - from) / (to - from), 0, 1); }
  function $(sel, el) { return (el || document).querySelector(sel); }
  function $$(sel, el) { return Array.prototype.slice.call((el || document).querySelectorAll(sel)); }

  // 1. Hero
  var hero = {
    el: $("[data-scene='hero']"),
    title: $(".hero-title"), media: $(".hero-media"), shade: $(".hero-shade"),
    over: $(".hero-over"), hint: $(".scroll-hint"),
    draw: function (p) {
      // the name drifts up, shrinks and fades
      var a = ease(span(p, 0, 0.3));
      this.title.style.opacity = 1 - a;
      this.title.style.transform = "translate3d(0," + (-12 * a) + "vh,0) scale(" + lerp(1, 0.82, a) + ")";
      this.hint.style.opacity = 1 - span(p, 0, 0.08);

      // the photo starts as a small card low on the screen and grows to fill it
      var g = ease(span(p, 0.02, 0.5));
      var portrait = window.innerHeight > window.innerWidth;
      var s = lerp(portrait ? 0.46 : 0.26, 1, g);
      this.media.style.transform = "translate3d(0," + lerp(portrait ? 24 : 27, 0, g) + "vh,0) scale(" + s + ")";
      this.media.style.borderRadius = (lerp(28, 0, g) / s) + "px";

      // then it dims and the project title arrives
      var t = ease(span(p, 0.55, 0.78));
      this.shade.style.opacity = 0.55 * t;
      this.over.style.opacity = t;
      this.over.style.transform = "translate3d(0," + lerp(5, 0, t) + "vh,0)";
      this.over.style.pointerEvents = t > 0.5 ? "auto" : "none";
    }
  };

  // 2. Words that light up
  var wordsEl = $("[data-words]");
  // Words that change colour at the moment they light up. Before that they are white like the rest.
  // To change one, edit this list: the word (lowercase) and a tone.
  // The tones are styled in css/landing.css (.tone-...).
  var tones = { friendly: "friendly", patient: "patient", dependence: "dependence" };
  wordsEl.innerHTML = wordsEl.textContent.trim().split(/\s+/).map(function (w) {
    var tone = tones[w.toLowerCase().replace(/[^a-z]/g, "")];
    return "<span" + (tone ? ' class="tone-' + tone + '"' : "") + ">" + w + "</span>";
  }).join(" ");
  var words = {
    el: $("[data-scene='words']"), spans: $$("span", wordsEl), last: -1,
    draw: function (p) {
      var n = Math.round(span(p, 0.08, 0.85) * this.spans.length);
      if (n === this.last) return;
      this.last = n;
      this.spans.forEach(function (s, i) { s.classList.toggle("lit", i < n); });
    }
  };

  // 3. The sketch: the camera moves from panel to panel
  // Each stop is the middle of a panel (x, y from 0 to 1) and how wide and tall it is.
  var panels = [
    { x: 0.5,   y: 0.5,   w: 1,     h: 1 },      // the whole page
    { x: 0.184, y: 0.26,  w: 0.338, h: 0.49 },   // panel 1
    { x: 0.524, y: 0.26,  w: 0.33,  h: 0.49 },   // panel 2
    { x: 0.841, y: 0.26,  w: 0.297, h: 0.49 },   // panel 3
    { x: 0.257, y: 0.758, w: 0.478, h: 0.466 },  // panel 4
    { x: 0.753, y: 0.758, w: 0.473, h: 0.466 },  // panel 5
    { x: 0.5,   y: 0.5,   w: 1,     h: 1 }       // back out
  ];
  var sketch = {
    el: $("[data-scene='sketch']"), frame: $(".sketch-frame"), img: $(".sketch-frame img"), caps: $$(".cap"),
    stops: [],
    // Work out, for the current frame size, where the picture has to sit for each stop.
    measure: function () {
      var fw = this.frame.clientWidth, fh = this.frame.clientHeight;
      var ih = fw * 815 / 1225;                  // the picture is as wide as the frame
      this.stops = panels.map(function (s) {
        var z = Math.min(fw / (s.w * fw), fh / (s.h * ih)) * (s.w === 1 ? 1 : 0.97);
        function fit(center, pic, box) {         // keep the paper edge out of view when possible
          var t = box / 2 - center * pic * z;
          return pic * z <= box ? (box - pic * z) / 2 : clamp(t, box - pic * z, 0);
        }
        return { z: z, tx: fit(s.x, fw, fw), ty: fit(s.y, ih, fh) };
      });
    },
    draw: function (p) {
      var stops = this.stops;
      var f = span(p, 0.04, 0.96) * (stops.length - 1);
      var i = Math.min(Math.floor(f), stops.length - 2);
      var t = ease(span(f - i, 0.3, 0.7));      // hold on each panel, then glide
      var a = stops[i], b = stops[i + 1];
      this.img.style.transform =
        "translate3d(" + lerp(a.tx, b.tx, t) + "px," + lerp(a.ty, b.ty, t) + "px,0) scale(" + lerp(a.z, b.z, t) + ")";
      var at = i + t;                            // which caption is in front
      this.caps.forEach(function (c, k) {
        c.style.opacity = clamp(1 - Math.abs(at - k) * 2.4, 0, 1);
        c.style.transform = "translate3d(0," + ((at - k) * -18) + "px,0)";
      });
    }
  };
  sketch.measure();

  // 4. Photos that drift sideways
  var drift = {
    el: $("[data-drift]"),
    progress: function () {
      var r = this.el.getBoundingClientRect();
      var vh = window.innerHeight;
      return clamp((vh - r.top) / (vh + r.height), 0, 1);
    },
    draw: function (p) {
      var extra = Math.max(0, this.el.scrollWidth - window.innerWidth);
      this.el.style.transform = "translate3d(" + (-extra * p) + "px,0,0)";
    }
  };

  // 5. The featured side project: the clock with no lock
  // Three things happen as you scroll through this scene:
  //   1. the address types itself out, one character at a time
  //   2. "no password asked" appears and the cube grows in
  //   3. the cube's screen flips from the clock to "You've got mail"
  var rpm = {
    el: $("[data-scene='rpm']"),
    gm: $("[data-gm]"), clock: $("[data-gm] .gm-clock"), mail: $("[data-gm] .gm-mail"),
    note: $("[data-note]"), chars: [],
    setup: function () {
      var t = $("[data-type]");
      if (!t) return;
      // wrap every character in its own element so each can light up by itself
      t.innerHTML = t.textContent.split("").map(function (ch) { return "<i>" + ch + "</i>"; }).join("");
      this.chars = Array.prototype.slice.call(t.children);
    },
    draw: function (p) {
      if (!this.gm) return;
      var typed = span(p, 0.04, 0.34) * this.chars.length;
      this.chars.forEach(function (c, i) { c.style.opacity = i < typed ? 1 : 0.12; });
      if (this.note) this.note.style.opacity = span(p, 0.34, 0.42);
      var grow = ease(span(p, 0, 0.3));
      this.gm.style.transform = "scale(" + lerp(0.86, 1, grow) + ")";
      this.gm.style.opacity = lerp(0.35, 1, grow);
      var flip = ease(span(p, 0.46, 0.62));
      this.clock.style.opacity = 1 - flip;
      this.clock.style.transform = "translateY(" + (-8 * flip) + "px)";
      this.mail.style.opacity = flip;
      this.mail.style.transform = "translateY(" + (8 * (1 - flip)) + "px)";
    }
  };
  rpm.setup();

  // 6. Sprint 3: the new voice, then the diary
  // As you scroll: the robot voice turns warm, Teddy is picked up, hugged, shaken
  // and thrown, and each moment is written into his diary. Then he lands, says
  // "I felt that." and the question arrives. His face (the grin, the red eyes)
  // is done by js/alive.js, like the other Teddies.
  var feel = {
    el: $("[data-scene='feel']"),
    at: [0.31, 0.45, 0.6, 0.71],                 // when each diary line is written (scroll, 0 to 1)
    setup: function () {
      var el = this.el;
      if (!el) return;
      this.caps = $$(".feel-cap", el); this.lines = $$(".diary li", el);
      this.diary = $(".diary", el); this.note = $(".diary-note", el);
      this.bubble = $(".bubble", el); this.robot = $(".say-robot", el);
      this.warm = $(".say-warm", el); this.felt = $(".say-felt", el);
      this.waveRobot = $(".wave-robot", el); this.waveWarm = $(".wave-warm", el);
      this.teddy = $(".teddy", el); this.body = $(".teddy svg", el); this.floor = $(".floor", el);
      this.arms = $$(".hug-arm", el); this.shakes = $(".shake-lines", el);
      this.voice = $("[data-voice]", el); this.talking = false;
    },
    draw: function (p) {
      if (!this.el) return;
      var vh = window.innerHeight, r = this.el.getBoundingClientRect();
      this.bubble.classList.toggle("quiet", r.bottom < 0 || r.top > vh);   // the waves rest off screen

      // the three captions take turns: the voice, the diary, the question
      var at = span(p, 0.21, 0.27) + span(p, 0.84, 0.9);
      this.caps.forEach(function (c, k) {
        var o = clamp(1 - Math.abs(at - k) * 2, 0, 1);
        c.style.opacity = o;
        c.style.transform = "translate3d(0," + ((at - k) * -24) + "px,0)";
        c.style.visibility = o > 0 ? "visible" : "hidden";   // no clicking a hidden button
      });

      // the bubble: the robot voice turns warm, then goes; after the throw, "I felt that."
      var early = p < 0.5;
      var warm = ease(span(p, 0.08, 0.14)), felt = ease(span(p, 0.85, 0.89));
      var bubble = early ? 1 - span(p, 0.2, 0.24) : felt;
      this.bubble.style.opacity = bubble;
      this.bubble.style.transform = "scale(" + lerp(0.9, 1, bubble) + ")";
      this.robot.style.opacity = this.waveRobot.style.opacity = early ? 1 - warm : 0;
      this.warm.style.opacity = early ? warm : 0;
      this.felt.style.opacity = early ? 0 : felt;
      this.waveWarm.style.opacity = early ? warm : 1;

      // once the new voice is in the bubble, the real recording plays (js/site.js plays it once)
      var talking = p >= 0.14 && p < 0.22;
      if (talking && !this.talking && this.voice) this.voice.dispatchEvent(new Event("voice:auto"));
      this.talking = talking;

      // the diary comes in with the second caption, and each line the moment Teddy feels it
      var d = ease(span(p, 0.24, 0.3));
      this.diary.style.opacity = this.note.style.opacity = d;
      this.diary.style.transform = "translate3d(0," + lerp(16, 0, d) + "px,0)";
      var marks = this.at;
      this.lines.forEach(function (li, k) { li.classList.toggle("on", p >= marks[k]); });

      // Teddy: picked up, hugged (he rocks and gets squeezed), shaken, then thrown
      var held = -vh * 0.07 * ease(span(p, 0.28, 0.34));
      var hug = ease(span(p, 0.38, 0.42)) * (1 - ease(span(p, 0.5, 0.54)));
      var rock = Math.sin(span(p, 0.38, 0.54) * Math.PI * 4) * 3 * hug;
      var s = span(p, 0.56, 0.66), shake = Math.sin(s * Math.PI), jolt = Math.sin(s * Math.PI * 18);
      var t = span(p, 0.68, 0.82), arc = 4 * t * (1 - t);      // up, one full turn, down to the floor
      var land = span(p, 0.82, 0.87), bounce = Math.sin(land * Math.PI) * (1 - land);
      var x = jolt * 12 * shake + vh * 0.04 * arc;
      var y = lerp(held, 0, t) - vh * 0.45 * arc;
      var turn = rock + jolt * 15 * shake + 360 * ease(t);
      this.teddy.style.transform = "translate3d(" + x + "px," + y + "px,0) rotate(" + turn + "deg)";
      this.body.style.transform = "scale(" + (1 - 0.06 * hug + 0.08 * bounce) + "," + (1 + 0.03 * hug - 0.12 * bounce) + ")";
      var high = clamp(-y / (vh * 0.45), 0, 1);               // his shadow shrinks as he goes up
      this.floor.style.transform = "scaleX(" + (1 - 0.6 * high) + ")";
      this.floor.style.opacity = 1 - 0.7 * high;
      this.arms[0].style.transform = "translateX(" + (-26 * (1 - hug)) + "px)";
      this.arms[1].style.transform = "translateX(" + (26 * (1 - hug)) + "px)";
      this.arms[0].style.opacity = this.arms[1].style.opacity = hug;
      this.shakes.style.opacity = shake > 0.1 ? shake : 0;
    }
  };
  feel.setup();

  // 7. Sprint 4: the path from the bear to the dashboard
  // As you scroll: the path draws itself and each stop lights up when the line reaches
  // it, the 11 real events from the USB test run down it while the dashboard counts
  // them, then the USB and laptop part fades and the new approach draws around it.
  var board = {
    el: $("[data-scene='board']"),
    events: 11,                                  // real events over USB on 1 December
    setup: function () {
      var el = this.el;
      if (!el) return;
      this.caps = $$(".feel-cap", el); this.path = $(".r4", el);
      this.bear = $(".r4-bear", el); this.wires = $$(".r4-wire", el); this.nodes = $$(".r4-node", el);
      this.dash = $(".r4-dash", el); this.count = $(".r4-count", el); this.tally = $(".r4-tally", el);
      this.segs = $$(".r4-new i", el); this.label = $(".r4-new b", el);
      this.dots = [];                            // one dot for each event
      for (var k = 0; k < this.events; k++) {
        var dot = document.createElement("i");
        dot.className = "r4-dot";
        this.path.appendChild(dot);
        this.dots.push(dot);
      }
      this.arrived = -1;
      this.measure();
    },
    // where a dot leaves the bear, and where it reaches the dashboard
    measure: function () {
      if (!this.el) return;
      this.from = this.bear.offsetTop + this.bear.offsetHeight;
      this.to = this.dash.offsetTop;
    },
    draw: function (p) {
      if (!this.el) return;
      // the three captions take turns: the board, the events, the change of direction
      var at = span(p, 0.27, 0.33) + span(p, 0.63, 0.69);
      this.caps.forEach(function (c, k) {
        var o = clamp(1 - Math.abs(at - k) * 2, 0, 1);
        c.style.opacity = o;
        c.style.transform = "translate3d(0," + ((at - k) * -24) + "px,0)";
        c.style.visibility = o > 0 ? "visible" : "hidden";   // no clicking a hidden button
      });

      // the path draws itself from the bear down, and each stop lights up when the line gets there
      var line = span(p, 0.04, 0.24) * 3;                     // 0 to 3, one for each piece of wire
      var dim = lerp(1, 0.22, ease(span(p, 0.7, 0.77)));      // later the USB and laptop part fades
      this.wires.forEach(function (w, k) {
        w.style.transform = "scaleY(" + clamp(line - k, 0, 1) + ")";
        w.style.opacity = dim;
      });
      this.nodes.forEach(function (n, k) {
        var o = ease(span(line, k + 0.8, k + 1));
        n.style.opacity = o * dim;
        n.style.transform = "scale(" + lerp(0.9, 1, o) + ")";
      });
      var d = ease(span(line, 2.8, 3));
      this.dash.style.opacity = d;
      this.dash.style.transform = "scale(" + lerp(0.94, 1, d) + ")";

      // the events run down the path one after another; the dashboard counts each one that arrives
      var run = span(p, 0.32, 0.6), from = this.from, to = this.to, n = this.dots.length, arrived = 0;
      this.dots.forEach(function (dot, k) {
        var leave = k / n * 0.82, f = span(run, leave, leave + 0.18);
        if (f >= 1) arrived++;
        var on = f > 0 && f < 1;
        dot.style.opacity = on ? 1 : 0;
        if (on) dot.style.transform = "translate3d(0," + lerp(from, to, f).toFixed(1) + "px,0)";
      });
      if (arrived !== this.arrived) { this.arrived = arrived; this.count.textContent = arrived; }
      this.tally.classList.toggle("on", arrived === n);

      // the new approach: across from the bear, down past the USB and laptop part, back to the dashboard
      this.segs[0].style.transform = "scaleX(" + ease(span(p, 0.75, 0.8)) + ")";
      this.segs[1].style.clipPath = "inset(0 0 " + (100 - 100 * span(p, 0.8, 0.87)).toFixed(2) + "% 0)";
      this.segs[2].style.transform = "scaleX(" + ease(span(p, 0.87, 0.91)) + ")";
      var l = ease(span(p, 0.88, 0.94));
      this.label.style.opacity = l;
      this.label.style.transform = "translate3d(" + lerp(-8, 0, l) + "px,0,0)";
    }
  };
  board.setup();

  // The loop
  // Every scene follows the scroll with a short, smooth catch up. One notch of the
  // mouse wheel jumps about 100 pixels; this turns that jump into fluid motion.
  var SMOOTH = 0.1;                              // seconds; 0 follows the scroll exactly
  function progress(el) {
    var r = el.getBoundingClientRect();
    var room = r.height - window.innerHeight;
    return room > 0 ? clamp(-r.top / room, 0, 1) : 0;
  }
  var scenes = [hero, words, sketch, feel, board, rpm].filter(function (s) { return s.el; }).map(function (s) {
    s.goal = function () { return progress(s.el); };
    return s;
  });
  if (drift.el) { drift.goal = function () { return drift.progress(); }; scenes.push(drift); }
  var queued = false, last = null, snap = true;
  function frame(now) {
    queued = false;
    var dt = last === null ? 1 / 60 : Math.min(0.1, (now - last) / 1000);
    var k = snap ? 1 : 1 - Math.exp(-dt / SMOOTH);
    var moving = false;
    scenes.forEach(function (s) {
      var goal = s.goal(), d = goal - (s.shown === undefined ? goal : s.shown);
      if (Math.abs(d) < 0.0003 || k === 1) s.shown = goal;
      else { s.shown += d * k; moving = true; }
      s.draw(s.shown);
    });
    snap = false;
    last = moving ? now : null;
    if (moving) { queued = true; requestAnimationFrame(frame); }
  }
  function ask() { if (!queued) { queued = true; requestAnimationFrame(frame); } }
  function jump() { snap = true; sketch.measure(); board.measure(); ask(); }   // a new layout: no catching up
  window.addEventListener("scroll", ask, { passive: true });
  window.addEventListener("resize", jump);
  window.addEventListener("load", jump);
  frame(performance.now());

  // Gliding: a smooth, timed scroll that plays the animations like a film
  var glide = null;
  function stopGlide() { if (glide) { cancelAnimationFrame(glide); glide = null; } }
  function glideTo(y) {
    stopGlide();
    var from = window.scrollY;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    var to = clamp(Math.round(y), 0, max);
    var dist = Math.abs(to - from);
    if (dist < 2) return;
    var time = clamp(dist * 1.1, 1100, 3200);    // longer trips take longer, up to 3.2 seconds
    var start = performance.now();
    function inOut(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
    (function step(now) {
      var t = clamp((now - start) / time, 0, 1);
      window.scrollTo(0, from + (to - from) * inOut(t));
      glide = t < 1 ? requestAnimationFrame(step) : null;
    })(start);
  }
  // the reader always wins: any scroll of their own cancels the glide
  ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (ev) {
    window.addEventListener(ev, function (e) {
      if (e.type === "mousedown" && e.target.closest && e.target.closest(".dock")) return;
      if (e.type === "keydown" && (e.key === "Enter" || e.key === " ") && document.activeElement.closest(".dock")) return;
      if (e.type === "keydown" && (e.key === "ArrowRight" || e.key === "ArrowLeft")) return;
      stopGlide();
    }, { passive: true });
  });

  function topOf(el) { return el.getBoundingClientRect().top + window.scrollY; }
  function inScene(s, p) { return topOf(s.el) + (s.el.offsetHeight - window.innerHeight) * p; }

  // every place "Next" can stop, from top to bottom
  function allStops() {
    var list = [0, inScene(hero, 0.86), inScene(words, 0.92)];
    for (var k = 0; k < panels.length; k++) list.push(inScene(sketch, 0.04 + 0.92 * k / (panels.length - 1)));
    $$("[data-stop]").forEach(function (el) { list.push(topOf(el) - 40); });
    // Sprint 3: the warm voice, picked up, the hug, then the shake and the throw play in one go
    if (feel.el) [0.15, 0.35, 0.48, 0.95].forEach(function (k) { list.push(inScene(feel, k)); });
    // Sprint 4: the path drawn, all 11 events in, the new approach
    if (board.el) [0.27, 0.6, 0.95].forEach(function (k) { list.push(inScene(board, k)); });
    list.push(inScene(rpm, 0.82));
    return list.sort(function (a, b) { return a - b; });
  }
  var target = null;                             // where the current glide is heading
  function goNext() {
    var here = (glide && target !== null ? target : window.scrollY) + 8;
    var next = allStops().filter(function (y) { return y > here; })[0];
    target = next === undefined ? document.documentElement.scrollHeight : next;
    glideTo(target);
  }
  function goBack() {
    var here = (glide && target !== null ? target : window.scrollY) - 8;
    var before = allStops().filter(function (y) { return y < here; });
    target = before.length ? before[before.length - 1] : 0;
    glideTo(target);
  }
  $("[data-next]").addEventListener("click", goNext);
  $("[data-back]").addEventListener("click", goBack);
  // right arrow = next step, left arrow = one step back
  window.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.key === "ArrowRight") { e.preventDefault(); goNext(); }
    if (e.key === "ArrowLeft") { e.preventDefault(); goBack(); }
  });

  // chapter buttons
  var sceneByName = { hero: hero, words: words, sketch: sketch, feel: feel, board: board, rpm: rpm };
  var chapters = $$(".dock [data-go]").map(function (b) {
    var go = b.getAttribute("data-go");
    function where() {
      if (go === "top") return 0;
      if (go.indexOf("scene:") === 0) {
        var name = go.slice(6);
        return inScene(sceneByName[name], name === "rpm" ? 0.82 : 0.04);
      }
      return topOf($(go)) - 40;
    }
    b.addEventListener("click", function () { glideTo(where()); });
    return { b: b, where: where };
  });
  function markChapter() {
    var y = window.scrollY + window.innerHeight * 0.4, on = chapters[0];
    chapters.forEach(function (c) { if (c.where() <= y && c.where() >= on.where()) on = c; });
    chapters.forEach(function (c) { c.b.classList.toggle("on", c === on); });
    var row = on.b.closest("ol");               // keep the lit button in view on small screens
    if (row.scrollWidth > row.clientWidth) row.scrollLeft = on.b.offsetLeft - row.clientWidth / 2 + on.b.offsetWidth / 2;
  }
  window.addEventListener("scroll", markChapter, { passive: true });
  markChapter();

  // Things that fade in once when they enter the screen
  var seen = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (e.isIntersecting) { e.target.classList.add("in"); seen.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  $$(".reveal").forEach(function (el) { seen.observe(el); });
  // Only now may .reveal start hidden (css/landing.css): the observer that shows it again is running.
  root.classList.add("js-reveal");
})();
