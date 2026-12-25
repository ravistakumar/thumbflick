// Every sound is made here from noise and plain waves. There are no audio files.
let ctx = null, out = null, end = null, noise = null, muted = false;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 1; }
export function wake() {
  if (!ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -10; stop.knee.value = 0; stop.ratio.value = 20; stop.attack.value = 0; stop.release.value = 0.08; end = ctx.createGain(); end.gain.value = 0.85; out.connect(stop).connect(end).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function tape() { // for the video. The hum is far too quiet to hear, but some recorders cut off a silent ending
  wake(); const d = ctx.createMediaStreamDestination(), hum = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0001; hum.connect(g).connect(d); hum.start(); const soft = ctx.createGain(); soft.gain.value = 0.73; end.connect(soft).connect(d);
  return { stream: d.stream, stop: () => { hum.stop(); end.disconnect(soft); } };
}
function puff(t, from, to, q, loud, long, kind = "bandpass") { const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; b.type = kind; b.Q.value = q; b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(loud, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + long); }
function knock(t, from, to, loud, long, type = "sine") { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(loud, t); g.gain.exponentialRampToValueAtTime(0.0001, t + long); o.connect(g).connect(out); o.start(t); o.stop(t + long); }
// One page: it snaps off the thumb, swishes through the air and lands on the others. where is 0 to 1 through the book.
export function flick(quick = true, where = 0.5) {
  if (!ctx) return; const t = ctx.currentTime, a = 0.85 + Math.random() * 0.3, thin = 1 + where * 0.35;
  puff(t, 3400 * a * thin, 1500 * a, 1.1, quick ? 0.62 : 0.4, 0.028); puff(t + 0.004, 1100 * a, 2600 * a, 0.7, quick ? 0.2 : 0.26, quick ? 0.075 : 0.2); knock(t, 420 * a * thin, 170, quick ? 0.26 : 0.14, 0.035, "triangle");
}
export function slap() { if (!ctx) return; const t = ctx.currentTime; puff(t, 900, 300, 0.5, 0.5, 0.08); knock(t, 190, 70, 0.4, 0.12); }
export function ting() { if (!ctx) return; const t = ctx.currentTime; for (const [f, w] of [[1319, 0], [1760, 0.08]]) knock(t + w, f, f * 0.995, 0.12, 0.5); }
// A small silent film piano, for the video.
function key(f, wait, loud, long) { const t = ctx.currentTime + wait; for (const [k, l, s] of [[1, 1, 1], [2.003, 0.35, 0.6], [3.01, 0.16, 0.35], [5.03, 0.05, 0.15]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = k === 1 ? "triangle" : "sine"; o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * l, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + long * s); o.connect(g).connect(out); o.start(t); o.stop(t + long * s); } }
const N = { c: 523, d: 587, f: 622, e: 659, g: 784, a: 880, b: 988, C: 1047, D: 1175, E: 1319, G: 1568 }, TUNE = "feCegeCefeCegaCaCaEagDaDbgdbDbg.feCegeCefeCegaCaEDCabgaCgeCg.C.", BASS = [131, 131, 175, 196, 131, 131, 196, 131]; let next = 0, beat = 0;
export function tune(on, loud = 1) {
  if (!ctx || !on) { next = 0; return; } const t = ctx.currentTime; if (!next || next < t - 0.5) { next = t + 0.03; beat = 0; }
  while (next < t + 0.15) { const f = N[TUNE[beat % TUNE.length]], w = next - t, b = BASS[Math.floor(beat / 8) % 8]; if (f) key(f, w, 0.2 * loud, 0.4); if (beat % 4 === 0) key(beat % 8 ? b * 0.75 : b, w, 0.34 * loud, 0.4); else if (beat % 4 === 2) for (const k of [2, 2.52, 3]) key(b * k, w, 0.1 * loud, 0.2); beat++; next += 0.118; }
}
