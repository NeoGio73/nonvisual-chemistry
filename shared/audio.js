/*
 * audio.js — sound engine for Non-Visual Chemistry. MIT License.
 *
 * One voice under the cursor (a single tone), a faint noise floor that means "nothing here",
 * clicks that mirror the controller's taps, and short earcons. Nothing plays until the user
 * has clicked or pressed a key (browsers require this, and the handoff forbids autoplay).
 *
 * Exposes window.Sound. Classic script.
 */
(function () {
  'use strict';

  let ctx = null, master = null, osc = null, toneGain = null, noiseSrc = null, noiseGain = null, noiseBuf = null;
  let fx = null; // bus for clicks, earcons and sweeps; replaced (and the old one muted) by cancelFx()
  const settings = { volume: 0.6 };   // 0–1, applied to everything
  const TONE_PEAK = 0.22;             // tone level at full loudness, before the volume setting
  const FLOOR = 0.012;                // noise floor level off-signal

  function unlock() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = settings.volume;
    master.connect(ctx.destination);

    // The cursor voice: a triangle wave (clearer than a sine on laptop speakers)
    osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = 440;
    toneGain = ctx.createGain();
    toneGain.gain.value = 0;
    osc.connect(toneGain).connect(master);
    osc.start();

    // Noise floor: soft, low-passed noise
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    noiseSrc = ctx.createBufferSource();
    noiseSrc.buffer = noiseBuf;
    noiseSrc.loop = true;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass'; lp.frequency.value = 900;
    noiseGain = ctx.createGain();
    noiseGain.gain.value = 0;
    noiseSrc.connect(lp).connect(noiseGain).connect(master);
    noiseSrc.start();
    newFxBus();
    return true;
  }

  function newFxBus() {
    fx = ctx.createGain();
    fx.gain.value = 1;
    fx.connect(master);
  }
  // Silence every click, earcon and sweep already scheduled, so a new action starts clean
  function cancelFx() {
    if (!ctx || !fx) return;
    const old = fx;
    old.gain.setTargetAtTime(0, ctx.currentTime, 0.005);
    setTimeout(() => { try { old.disconnect(); } catch (e) { /* ignore */ } }, 200);
    newFxBus();
  }

  const T = 0.015; // smoothing time constant in seconds, avoids clicks when levels change

  // Set the cursor voice. level 0–1 (0 = no signal: noise floor instead). hz = pitch.
  function voice(hz, level) {
    if (!ctx) return;
    const now = ctx.currentTime;
    if (hz) osc.frequency.setTargetAtTime(hz, now, T);
    toneGain.gain.setTargetAtTime(level > 0 ? TONE_PEAK * level : 0, now, T);
    noiseGain.gain.setTargetAtTime(level > 0 ? 0 : FLOOR, now, T * 2);
  }
  function silence() {
    if (!ctx) return;
    const now = ctx.currentTime;
    toneGain.gain.setTargetAtTime(0, now, T);
    noiseGain.gain.setTargetAtTime(0, now, T);
  }

  // Short percussive clicks at the given offsets (ms from now): the audio form of taps
  function clicks(offsetsMs) {
    if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    offsetsMs.forEach(ms => {
      const when = t0 + ms / 1000;
      const src = ctx.createBufferSource(); src.buffer = noiseBuf;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2200; bp.Q.value = 1.3;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, when);
      g.gain.exponentialRampToValueAtTime(0.7, when + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, when + 0.025);
      src.connect(bp).connect(g).connect(fx);
      src.start(when, Math.random()); src.stop(when + 0.03);
    });
    return offsetsMs.length ? Math.max.apply(null, offsetsMs) + 40 : 0; // ms until the last click has died away
  }

  // A brief tone at a time offset: used for earcons and for the overview sweep
  function blip(hz, startMs, durMs, level, type) {
    if (!ctx) return;
    const when = ctx.currentTime + 0.01 + startMs / 1000;
    const o = ctx.createOscillator(); o.type = type || 'triangle'; o.frequency.value = hz;
    const g = ctx.createGain();
    const peak = TONE_PEAK * (level === undefined ? 1 : level);
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + 0.01);
    g.gain.setValueAtTime(Math.max(0.0002, peak), when + Math.max(0.011, durMs / 1000 - 0.03));
    g.gain.exponentialRampToValueAtTime(0.0001, when + durMs / 1000);
    o.connect(g).connect(fx);
    o.start(when); o.stop(when + durMs / 1000 + 0.02);
  }

  // Earcons. Each returns its length in ms, so speech can wait for it.
  // edge: a low double thud at the end of the axis.
  function earcon(name) {
    if (!ctx) return 0;
    if (name === 'edge') { blip(130, 0, 70, 0.9, 'sine'); blip(110, 90, 90, 0.9, 'sine'); return 200; }
    if (name === 'enter') { blip(660, 0, 60, 0.5); blip(990, 70, 80, 0.5); return 170; }
    if (name === 'leave') { blip(990, 0, 60, 0.5); blip(660, 70, 80, 0.5); return 170; }
    return 0;
  }

  function setVolume(v) {
    settings.volume = Math.max(0, Math.min(1, v));
    if (master) master.gain.setTargetAtTime(settings.volume, ctx.currentTime, 0.02);
  }

  window.Sound = {
    settings,
    unlock, voice, silence, clicks, blip, earcon, cancelFx, setVolume,
    get ready() { return !!ctx; }
  };
})();
