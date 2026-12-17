/* HORROR PORTFOLIO SCRIPT
   Flow: gate -> flashlight exploration -> hidden ghost -> jump scare + scream -> blood wipe -> portfolio.
   Sections: 1 helpers  2 sound  3 flashlight  4 scare flow  5 portfolio features */

/* ---------- 1. HELPERS ---------- */
const $ = (s) => document.querySelector(s), $$ = (s) => document.querySelectorAll(s);
const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const intro = $("#intro"), site = $("#site"), ghost = $("#ghost"), live = $("#live");
let phase = "gate", run = 0;            // phase: gate | explore | pre | scare | done
const say = (t) => { live.textContent = t; };

/* ---------- 2. SOUND (made in the browser, no audio files; only after the visitor chooses) ---------- */
let soundOn = false, ctx = null, master = null;
function getCtx() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.3;            // considerate default volume
      const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
    } catch (e) { ctx = null; }
  }
  if (ctx && ctx.state === "suspended") ctx.resume();
  return ctx;
}
function setSound(on) {
  soundOn = on; if (on) getCtx();
  $("#soundBtn").textContent = "Sound: " + (on ? "on" : "off");
  $("#soundBtn").setAttribute("aria-pressed", on);
}
function soundPre() {   // low rising cue right before the scare
  if (!soundOn || !getCtx()) return;
  const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
  o.frequency.setValueAtTime(40, t); o.frequency.exponentialRampToValueAtTime(110, t + 0.3);
  g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.2); g.gain.linearRampToValueAtTime(0, t + 0.32);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35);
}
function soundScream() { // fictional synthesized shriek (about 1.9 s): detuned saws through vocal-like filters + breath noise + thump
  if (!soundOn || !getCtx()) return;
  const t = ctx.currentTime, dur = 1.9, out = ctx.createGain(), src = ctx.createGain(), mix = ctx.createGain();
  out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(0.9, t + 0.03); out.gain.setValueAtTime(0.9, t + 1.5); out.gain.exponentialRampToValueAtTime(0.001, t + dur);
  const vib = ctx.createOscillator(), vg = ctx.createGain(); vib.frequency.value = 7; vg.gain.value = 25; vib.connect(vg); vib.start(t); vib.stop(t + dur);
  [0, 6].forEach((det) => {
    const o = ctx.createOscillator(); o.type = "sawtooth"; o.detune.value = det;
    o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(1150, t + 0.25);
    o.frequency.linearRampToValueAtTime(980, t + 1.5); o.frequency.exponentialRampToValueAtTime(600, t + dur);
    vg.connect(o.frequency); o.connect(src); o.start(t); o.stop(t + dur);
  });
  [[900, 6], [1800, 8], [3100, 10]].forEach(([f, q]) => {   // formants shape the saw into a voice-like scream
    const b = ctx.createBiquadFilter(); b.type = "bandpass"; b.frequency.value = f; b.Q.value = q; src.connect(b); b.connect(mix);
  });
  mix.gain.value = 1.4; mix.connect(out);
  const n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const ns = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), ng = ctx.createGain();
  ns.buffer = buf; hp.type = "highpass"; hp.frequency.value = 2500; ng.gain.value = 0.18; ns.connect(hp); hp.connect(ng); ng.connect(out); ns.start(t);
  const th = ctx.createOscillator(), tg = ctx.createGain();
  th.frequency.setValueAtTime(70, t); th.frequency.exponentialRampToValueAtTime(35, t + 0.4);
  tg.gain.setValueAtTime(0.7, t); tg.gain.exponentialRampToValueAtTime(0.001, t + 0.45); th.connect(tg); tg.connect(master); th.start(t); th.stop(t + 0.5);
  out.connect(master);
}

/* ---------- 3. FLASHLIGHT, DUST AND BLOOD DRIPS ---------- */
let tx = innerWidth / 2, ty = innerHeight / 2, fx = tx, fy = ty, tick = 0, looping = false, flicker = 0;
const cv = $("#dust"), cx = cv.getContext("2d"); let dust = [];
function sizeCanvas() {
  cv.width = innerWidth; cv.height = innerHeight;
  dust = Array.from({ length: 50 }, () => ({ x: Math.random() * cv.width, y: Math.random() * cv.height, r: Math.random() * 1.6 + 0.4, vx: (Math.random() - 0.5) * 0.25, vy: -Math.random() * 0.2 - 0.03 }));
}
function drawDust() {
  cx.clearRect(0, 0, cv.width, cv.height); cx.fillStyle = "rgba(232,225,213,.7)";
  dust.forEach((p) => {
    if (!reduce) { p.x += p.vx; p.y += p.vy; if (p.y < 0) p.y = cv.height; if (p.x < 0) p.x = cv.width; if (p.x > cv.width) p.x = 0; }
    cx.beginPath(); cx.arc(p.x, p.y, p.r, 0, 6.283); cx.fill();
  });
}
window.addEventListener("resize", sizeCanvas); sizeCanvas();

function loop() {
  if (phase === "done") { looping = false; return; }
  tick += 0.016;
  const k = reduce ? 1 : 0.18; fx += (tx - fx) * k; fy += (ty - fy) * k;      // smooth follow
  const base = Math.max(140, Math.min(innerWidth, innerHeight) * 0.22);
  const amp = flicker ? 0.12 : 0.025;                                         // subtle flicker, stronger just before the scare
  const r = reduce ? base : base * (1 + amp * Math.sin(tick * (flicker ? 38 : 9)) + 0.015 * Math.sin(tick * 23));
  intro.style.setProperty("--x", fx + "px"); intro.style.setProperty("--y", fy + "px"); intro.style.setProperty("--r", r + "px");
  const g = ghost.getBoundingClientRect();                                    // is the ghost inside the beam?
  ghost.classList.toggle("lit", Math.hypot(fx - (g.left + g.width / 2), fy - (g.top + g.height / 2)) < r * 0.75);
  drawDust();
  requestAnimationFrame(loop);
}
function startLoop() { if (!looping) { looping = true; requestAnimationFrame(loop); } }

// Mouse and touch both use pointer events. Touch lights a spot just above the finger.
function aim(e) { if (phase !== "explore") return; tx = e.clientX; ty = e.clientY - (e.pointerType === "touch" ? 70 : 0); }
intro.addEventListener("pointermove", aim); intro.addEventListener("pointerdown", aim);
window.addEventListener("keydown", (e) => {   // keyboard flashlight
  if (phase !== "explore") return;
  const m = { ArrowLeft: [-50, 0], ArrowRight: [50, 0], ArrowUp: [0, -50], ArrowDown: [0, 50] }[e.key];
  if (m) { e.preventDefault(); tx = Math.max(0, Math.min(innerWidth, tx + m[0])); ty = Math.max(0, Math.min(innerHeight, ty + m[1])); }
});
ghost.addEventListener("focus", () => { const g = ghost.getBoundingClientRect(); tx = g.left + g.width / 2; ty = g.top + g.height / 2; say("The flashlight found something. Press Enter to wake it."); });

// Slow blood drips along the top of the screen
(function drips() {
  const box = $("#drips");
  for (let i = 0; i < 6; i++) {
    const d = document.createElement("span"); d.className = "drip";
    d.style.cssText = `left:${8 + i * 16 + Math.random() * 8}%;--len:${50 + Math.random() * 90}px;--d:${9 + Math.random() * 6}s;--delay:${-Math.random() * 12}s`;
    box.appendChild(d);
  }
})();

/* ---------- 4. SCARE FLOW ---------- */
const spots = [{ l: "10%", t: "58%" }, { l: "82%", t: "26%" }, { l: "46%", t: "72%" }, { l: "72%", t: "62%" }];
function placeGhost() { const s = spots[Math.floor(Math.random() * spots.length)]; ghost.style.left = s.l; ghost.style.top = s.t; }

function startExplore() {
  intro.classList.remove("gate-on"); intro.classList.add("explore"); phase = "explore"; placeGhost();
  say("Lights are out. Move your pointer, or use the arrow keys, to sweep the flashlight. Press Tab to reach the hidden ghost, or use Skip intro.");
  startLoop();
}
$("#withSound").addEventListener("click", () => { setSound(true); startExplore(); });
$("#silent").addEventListener("click", () => { setSound(false); startExplore(); });
$("#soundBtn").addEventListener("click", () => setSound(!soundOn));

ghost.addEventListener("click", (e) => {
  if (phase !== "explore") return;
  if (e.detail !== 0 && !ghost.classList.contains("lit")) return;   // mouse/touch must be lit first; keyboard (detail 0) always allowed
  const id = ++run; phase = "pre";
  intro.classList.add("pre"); flicker = 1; soundPre();                // 0.3 s of tension
  setTimeout(() => {
    if (id !== run) return;
    phase = "scare"; flicker = 0; intro.classList.add("scare"); soundScream();   // face + scream start together
    setTimeout(() => { if (id === run) bloodWipe(id); }, 1900);       // about 2 seconds of scare
  }, 300);
});

function bloodWipe(id) {
  const w = $("#wipe"); w.classList.add("go");
  setTimeout(() => { if (id === run) reveal(); }, reduce ? 500 : 950);   // swap while the screen is covered in red
  setTimeout(() => w.classList.remove("go"), reduce ? 1000 : 2000);
}
function reveal() {
  phase = "done"; intro.className = "intro"; document.body.classList.add("revealed"); site.inert = false;
  window.scrollTo(0, 0); say("Portfolio revealed.");
}
function skipIntro() { run++; reveal(); }
function replay() {
  run++; flicker = 0; $("#wipe").classList.remove("go");
  intro.className = "intro explore"; document.body.classList.remove("revealed"); site.inert = true;
  phase = "explore"; placeGhost(); window.scrollTo(0, 0); say("Intro restarted."); startLoop();
}
$("#skipBtn").addEventListener("click", skipIntro);
$("#replayBtn").addEventListener("click", replay);
site.inert = true;                       // portfolio is inert only while the dark intro is showing
$("#withSound").focus();

/* ---------- 5. PORTFOLIO FEATURES ---------- */
// Typing text in the hero
const words = ["Full Stack AI Development", "Problem Solver", "Always Learning"];
let w = 0, c = 0, del = false;
function type() {
  const t = $("#typed"), word = words[w];
  if (reduce) { t.textContent = word; return; }
  c += del ? -1 : 1; t.textContent = word.slice(0, c);
  let wait = del ? 45 : 90;
  if (!del && c === word.length) { del = true; wait = 1400; } else if (del && c === 0) { del = false; w = (w + 1) % words.length; wait = 300; }
  setTimeout(type, wait);
}
type();

// Fade sections in as they scroll into view
if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("show"); io.unobserve(e.target); } }), { threshold: 0.12 });
  $$(".rv").forEach((el) => io.observe(el));
} else { $$(".rv").forEach((el) => el.classList.add("show")); }

// Contact form: validate, then open the visitor's email app (there is no server)
$("#form").addEventListener("submit", (e) => {
  e.preventDefault();
  const name = $("#fn").value.trim(), mail = $("#fe").value.trim(), msg = $("#fm").value.trim();
  $("#en").textContent = name.length < 2 ? "Enter your name." : "";
  $("#ee").textContent = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail) ? "" : "Enter a valid email address.";
  $("#em").textContent = msg.length < 10 ? "Write at least 10 characters." : "";
  const ok = !$("#en").textContent && !$("#ee").textContent && !$("#em").textContent;
  $("#status").textContent = ok ? "Opening your email app. Nothing is sent until you press send there." : "Please fix the errors above.";
  if (ok) location.href = "mailto:your.email@example.com?subject=" + encodeURIComponent("Portfolio message from " + name) + "&body=" + encodeURIComponent(msg + "\n\nReply to: " + mail);
});
$("#year").textContent = new Date().getFullYear();
