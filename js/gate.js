// The lock screen. Every page loads this in its <head>, before anything is drawn.
// Teddy covers his eyes while you type the password. Then he peeks.
//
// To change the password, run this in the project folder:  node tools/set-password.js newpassword
// Only a fingerprint of the password is stored here, never the password itself.
//
// Good to know: this is a curtain, not a safe. The pages are still normal files on a public site,
// so someone who knows how websites work can get around it. Don't put real secrets in them.

(function () {
  var LOCK = { salt: "6128bd1d42b42555d6e560fb6dc9e0cd", rounds: 200000, hash: "54eb9efd78ccb3e8d32e5bc5e00fbc9a7370a2da9f84d722783c16177a03cfc1" };
  var KEY = "teddy-let-me-in";

  // He remembers you until you close the tab.
  try { if (sessionStorage.getItem(KEY) === LOCK.hash.slice(0, 16)) return; } catch (e) {}

  var root = document.documentElement;
  root.classList.add("locked");
  var calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // What he says
  var LINES = {
    hello: "Hi, I'm Teddy.\nWhat's the password?",
    cover: "I'll cover my eyes. I promise.",
    peek: "I'm not looking.",
    waiting: "I can see you're still there.",
    wrong: ["That's not it.\nI saw every letter.", "Still not it.\nTake your time, I'm always here.", "You're not Emma, are you?"],
    right: "There you are."
  };

  var FACE =
    '<circle class="ink" cx="93" cy="93" r="53"/><circle class="ink" cx="307" cy="93" r="53"/>' +
    '<circle class="ink" cx="93" cy="93" r="20"/><circle class="ink" cx="307" cy="93" r="20"/>' +
    '<ellipse class="ink" cx="200" cy="193" rx="143" ry="127"/>' +
    '<ellipse class="ink" cx="200" cy="238" rx="60" ry="46"/>' +
    '<ellipse class="solid" cx="200" cy="214" rx="18" ry="12.5"/>' +
    '<path class="ink open smile" d="M177 247 Q200 267 223 247"/>' +
    '<path class="ink open grin" d="M157 240 Q200 286 243 240"/>';
  function arm(side) {
    return '<g class="arm ' + side + '"><rect class="ink" x="-44" y="0" width="88" height="420" rx="44"/>' +
      '<path class="ink open" d="M-15 7 V24 M15 7 V24"/></g>';
  }
  var HTML =
    '<p class="gate-mark">Tareq Fanari <span>dev log</span></p>' +
    '<div class="gate-stage"><svg class="gate-bear" viewBox="0 0 400 330" preserveAspectRatio="xMidYMax meet" role="img" ' +
      'aria-label="A line drawing of Teddy, the bear, looking over the edge of a table. One of his eyes is a glowing red camera.">' +
      '<defs>' +
        '<radialGradient id="gate-glow">' + [[0, .72], [.1, .55], [.2, .38], [.32, .23], [.45, .125], [.6, .055], [.75, .02], [.88, .005], [1, 0]].map(function (s) {
          return '<stop offset="' + s[0] + '" stop-color="#ff2d20" stop-opacity="' + s[1] + '"/>';
        }).join("") + '</radialGradient>' +
        '<radialGradient id="gate-iris"><stop offset="0" stop-color="#ffd9cf"/><stop offset=".26" stop-color="#ff6a55"/><stop offset=".6" stop-color="#ff2d20"/><stop offset="1" stop-color="#8a0a04"/></radialGradient>' +
        '<radialGradient id="gate-near" gradientUnits="userSpaceOnUse" cx="260" cy="163" r="205"><stop offset="0" stop-color="#ff2d20"/><stop offset=".3" stop-color="#ff4a3c"/><stop offset=".65" stop-color="#f9a89c"/><stop offset="1" stop-color="#f4f1ec"/></radialGradient>' +
        '<clipPath id="gate-table"><rect x="-400" y="-400" width="1200" height="729"/></clipPath>' +
      '</defs>' +
      '<g class="head">' +
        '<g class="face">' + FACE + '</g>' +
        '<g class="light"><g class="lit face">' + FACE + '</g>' +
          '<circle class="halo" cx="260" cy="163" r="190" fill="url(#gate-glow)"/></g>' +
        '<g class="face"><g class="lid l"><g class="look" data-reach="7"><circle class="solid" cx="140" cy="163" r="14.5"/></g></g></g>' +
        '<g class="lid r"><circle cx="260" cy="163" r="33" fill="#070403" stroke="#ff2d20" stroke-opacity=".55" stroke-width="3"/>' +
          '<circle class="ticks" cx="260" cy="163" r="26.5"/>' +
          '<g class="look" data-reach="8"><g class="iris"><circle id="gate-eye" cx="260" cy="163" r="17" fill="url(#gate-iris)"/><circle cx="254" cy="156.5" r="2.8" fill="#fff" opacity=".9"/></g></g></g>' +
      '</g>' +
      '<g clip-path="url(#gate-table)">' + arm("l") + arm("r") + '</g>' +
    '</svg></div>' +
    '<form class="gate-form" novalidate>' +
      '<p class="gate-say" aria-live="polite"></p>' +
      '<div class="gate-field"><label for="gate-pass">Password</label>' +
      '<input id="gate-pass" type="password" placeholder="Password" autocomplete="current-password" autocapitalize="none" spellcheck="false" enterkeyhint="go">' +
      '<button type="submit">Let me in</button></div>' +
    '</form>' +
    '<div class="gate-burn"></div>';

  // The same steps as tools/set-password.js. Capitals and spaces around the password don't matter.
  function fingerprint(text) {
    var enc = new TextEncoder();
    var salt = new Uint8Array(LOCK.salt.match(/../g).map(function (h) { return parseInt(h, 16); }));
    return crypto.subtle.importKey("raw", enc.encode(text.trim().toLowerCase()), "PBKDF2", false, ["deriveBits"])
      .then(function (key) { return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: salt, iterations: LOCK.rounds }, key, 256); })
      .then(function (bits) { return Array.prototype.map.call(new Uint8Array(bits), function (b) { return ("0" + b.toString(16)).slice(-2); }).join(""); });
  }

  function build() {
    var gate = document.createElement("div");
    gate.className = "gate";
    gate.setAttribute("role", "dialog");
    gate.setAttribute("aria-modal", "true");
    gate.setAttribute("aria-label", "Password needed");
    gate.innerHTML = HTML;
    document.body.appendChild(gate);

    var say = gate.querySelector(".gate-say"), form = gate.querySelector("form"), input = gate.querySelector("input");
    var eye = gate.querySelector("#gate-eye"), svg = gate.querySelector("svg");
    var tries = 0, busy = false, done = false;
    function tell(line) { if (say.textContent !== line) say.textContent = line; }
    function mood(name, on) { gate.classList.toggle(name, on); }

    tell(LINES.hello);
    setTimeout(function () { mood("seen", true); }, calm ? 0 : 1100);     // first only the eye, then the rest
    var idle = setTimeout(function () { if (!done && document.activeElement !== input && !tries) tell(LINES.waiting); }, 16000);

    // 1. Where he looks: at the cursor, at the letter you are typing, or around the room.
    var looks = Array.prototype.map.call(gate.querySelectorAll(".look"), function (g) {
      var c = g.querySelector("circle");
      return { g: g, cx: +c.getAttribute("cx"), cy: +c.getAttribute("cy"), reach: +g.getAttribute("data-reach"), x: 0, y: 0 };
    });
    var mouse = null, mouseAt = -1e9, frame = 0;
    gate.addEventListener("pointermove", function (e) { mouse = { x: e.clientX, y: e.clientY }; mouseAt = performance.now(); });
    gate.addEventListener("pointerdown", function (e) { mouse = { x: e.clientX, y: e.clientY }; mouseAt = performance.now(); });
    function target(now) {
      if (document.activeElement === input && input.value) {
        var r = input.getBoundingClientRect();
        return { x: r.left + Math.min(18 + input.value.length * 9, r.width - 8), y: r.top + r.height / 2 };
      }
      if (mouse && now - mouseAt < 4000) return mouse;
      var t = now / 1000, w = window.innerWidth, h = window.innerHeight;
      return { x: w / 2 + Math.sin(t * 0.55) * Math.sin(t * 0.21 + 1) * w * 0.6, y: h * 0.62 + Math.sin(t * 0.37) * h * 0.3 };
    }
    function look(now) {
      var m = svg.getScreenCTM(), to = target(now);
      if (m) looks.forEach(function (l) {
        var dx = to.x - (m.a * l.cx + m.e), dy = to.y - (m.d * l.cy + m.f);
        var far = Math.sqrt(dx * dx + dy * dy) || 1, pull = Math.min(1, far / 220) * l.reach;
        l.x += (dx / far * pull - l.x) * 0.14;
        l.y += (dy / far * pull - l.y) * 0.14;
        l.g.setAttribute("transform", "translate(" + l.x.toFixed(2) + " " + l.y.toFixed(2) + ")");
      });
      frame = requestAnimationFrame(look);
    }
    if (!calm) frame = requestAnimationFrame(look);

    // 2. The paws. He covers his eyes when you click the field, and peeks from the third letter.
    function paws() {
      if (done) return;
      var typing = document.activeElement === input;
      var n = input.value.length;
      mood("caught", false);
      mood("cover", typing);
      mood("peek", typing && n > 2);
      if (typing) tell(n > 2 ? LINES.peek : LINES.cover);
      else if (!tries) tell(LINES.hello);
    }
    input.addEventListener("focus", paws);
    input.addEventListener("input", paws);
    input.addEventListener("blur", function () { if (!busy && !gate.classList.contains("caught")) paws(); });
    // typing anywhere goes to the field
    function anywhere(e) {
      if (document.activeElement !== input && e.key.length === 1 && e.key !== " " && !e.ctrlKey && !e.metaKey && !e.altKey) input.focus();
      e.stopPropagation();                                  // the page behind has its own keys
    }
    window.addEventListener("keydown", anywhere, true);

    // 3. Phones: stay inside the part of the screen the keyboard leaves free.
    var view = window.visualViewport;
    function fit() {
      gate.style.height = view.height + "px";
      gate.style.transform = view.offsetTop ? "translateY(" + view.offsetTop + "px)" : "";
      mood("tight", view.height < 430);
    }
    if (view) { view.addEventListener("resize", fit); view.addEventListener("scroll", fit); fit(); }

    // 4. The answer
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy || done) return;
      if (!input.value.trim()) { input.focus(); return; }
      busy = true;
      fingerprint(input.value).then(function (f) {
        busy = false;
        if (f === LOCK.hash) welcome(); else no();
      }, function () { busy = false; tell("This browser can't check the password. Try another one."); });
    });

    function no() {
      tell(LINES.wrong[Math.min(tries, LINES.wrong.length - 1)]);
      tries++;
      mood("cover", false); mood("peek", false);
      mood("caught", true); mood("no", true);
      setTimeout(function () { mood("no", false); }, 620);
      input.select();
    }

    function welcome() {
      done = true;
      clearTimeout(idle);
      try { sessionStorage.setItem(KEY, LOCK.hash.slice(0, 16)); } catch (e) {}
      tell(LINES.right);
      input.blur();
      ["cover", "peek", "caught", "no"].forEach(function (c) { mood(c, false); });
      mood("yes", true);
      if (calm) { setTimeout(leave, 500); return; }
      setTimeout(open, 850);
    }

    // The page opens through his eye.
    function open() {
      var r = eye.getBoundingClientRect(), g = gate.getBoundingClientRect();
      var x = r.left + r.width / 2 - g.left, y = r.top + r.height / 2 - g.top;
      var far = Math.sqrt(Math.pow(Math.max(x, g.width - x), 2) + Math.pow(Math.max(y, g.height - y), 2)) + 130;
      var from = r.width / 2, start = 0, TIME = 1150;
      gate.style.setProperty("--x", x + "px");
      gate.style.setProperty("--y", y + "px");
      gate.style.setProperty("--r", "0px");
      gate.style.width = g.width + "px";                    // the scrollbar comes back now; keep the bear where he is
      gate.classList.add("in");
      unlock();
      cancelAnimationFrame(frame);
      requestAnimationFrame(function step(now) {
        start = start || now;
        var t = Math.min(1, (now - start) / TIME);
        var k = t < 0.22 ? from * (t / 0.22) : from + (far - from) * Math.pow((t - 0.22) / 0.78, 2.6);   // a small hole first, then fast
        gate.style.setProperty("--r", k.toFixed(1) + "px");
        if (t < 1) requestAnimationFrame(step); else leave();
      });
    }

    // Show the page. It gets its scrollbar back, so it measures itself again and finds its #place again.
    function unlock() {
      if (!root.classList.contains("locked")) return;
      root.classList.remove("locked");
      window.dispatchEvent(new Event("resize"));
      var place = location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (place) place.scrollIntoView({ behavior: "instant" });
    }

    function leave() {
      unlock();
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", anywhere, true);
      if (view) { view.removeEventListener("resize", fit); view.removeEventListener("scroll", fit); }
      gate.remove();
      var main = document.getElementById("main");
      if (main) { main.setAttribute("tabindex", "-1"); main.style.outline = "none"; main.focus({ preventScroll: true }); }
    }
  }

  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();
