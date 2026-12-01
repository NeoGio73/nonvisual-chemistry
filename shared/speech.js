/*
 * speech.js — spoken output for Non-Visual Chemistry. MIT License.
 *
 * Two routes, chosen by the user:
 *   'voice'  — the page's own voice (Web Speech API). Works with no screen reader running.
 *   'reader' — text goes to a polite live region, so the user's own screen reader speaks it
 *              in its own voice, at its own rate, and never talks over itself.
 *
 * Rules (handoff, section 0A):
 *   - Short status changes always go to the live region (status()).
 *   - Readouts the user asks for go through the chosen route (say()).
 *   - A new readout interrupts the previous one; nothing queues up behind the user.
 *
 * Exposes window.Speech. Classic script, so pages also work when opened from disk.
 */
(function () {
  'use strict';

  const synth = window.speechSynthesis || null;
  const settings = { route: 'voice', rate: 1.0, volume: 1.0 };
  let liveEl = null, statusEl = null, onSpeakingChange = () => {};
  let speaking = false;

  function setSpeaking(v) { if (v !== speaking) { speaking = v; onSpeakingChange(v); } }

  // Write to a live region so screen readers announce it, even when the text repeats
  function announce(el, text) {
    if (!el) return;
    el.textContent = '';
    setTimeout(() => { el.textContent = text; }, 40);
  }

  function pickVoice() {
    if (!synth) return null;
    const voices = synth.getVoices();
    const lang = (document.documentElement.lang || 'en').toLowerCase();
    return voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang) && v.localService) ||
           voices.find(v => v.lang && v.lang.toLowerCase().startsWith(lang)) || null;
  }

  // Make chemistry text speakable: subscripts to digits, dashes to pauses
  const SUB = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' };
  function speakable(text) {
    return text
      .replace(/[₀-₉]/g, c => SUB[c])
      .replace(/\b([A-Z][a-z]?)H(\d)\b/g, '$1 H $2')   // CH3 → C H 3, read letter by letter
      .replace(/\bCH\b/g, 'C H')
      .replace(/\bOH\b/g, 'O H')
      .replace(/[–—]/g, ', ')
      .replace(/¹H/g, 'proton');
  }

  let gen = 0; // bumps on every new readout, so stale callbacks are ignored
  let readerTimer = 0;

  // A readout the user asked for. Interrupts anything still being said.
  function say(text) {
    if (!text) return;
    const my = ++gen;
    if (settings.route === 'reader' || !synth) {
      if (synth) synth.cancel();
      announce(liveEl, text);
      // A screen reader's speech can't be tracked; estimate how long it takes
      setSpeaking(true);
      clearTimeout(readerTimer);
      readerTimer = setTimeout(() => { if (my === gen) setSpeaking(false); }, Math.min(15000, 700 + text.length * 60 / settings.rate));
      return;
    }
    synth.cancel();
    // One sentence per utterance: long single utterances can be cut off in some browsers
    const parts = speakable(text).split(/(?<=[.;:])\s+/).filter(Boolean);
    const v = pickVoice();
    setSpeaking(true);
    // Chrome can drop an utterance's end event if nothing references it; keep them alive
    queued = parts.map((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.rate = settings.rate;
      u.volume = settings.volume;
      if (v) u.voice = v;
      if (i === parts.length - 1) u.onend = () => { if (my === gen) finish(); };
      u.onerror = e => { if (my === gen && e.error !== 'interrupted' && e.error !== 'canceled') finish(); };
      return u;
    });
    queued.forEach(u => synth.speak(u));
    // Safety net: if no end event arrives, stop waiting after a generous estimate
    clearTimeout(safetyTimer);
    safetyTimer = setTimeout(() => { if (my === gen && !synth.speaking) finish(); else if (my === gen) watch(my); }, 1500 + text.length * 90 / settings.rate);
  }
  let queued = [], safetyTimer = 0;
  function finish() { clearTimeout(safetyTimer); queued = []; setSpeaking(false); }
  // Past the estimate but the engine still reports speaking: check again shortly
  function watch(my) { safetyTimer = setTimeout(() => { if (my !== gen) return; if (!synth.speaking) finish(); else watch(my); }, 300); }

  // A short status change (connected, left the spectrum …): live region only.
  function status(text) { announce(statusEl || liveEl, text); }

  function stop() {
    gen++;
    clearTimeout(readerTimer);
    clearTimeout(safetyTimer);
    queued = [];
    if (synth) synth.cancel();
    setSpeaking(false);
  }

  window.Speech = {
    settings,
    available: !!synth,
    // live: element for readouts in 'reader' mode; statusRegion: element for status changes
    init(opts) {
      liveEl = opts.live || null;
      statusEl = opts.status || null;
      if (opts.onSpeakingChange) onSpeakingChange = opts.onSpeakingChange;
      if (synth && synth.onvoiceschanged !== undefined) synth.onvoiceschanged = () => {};
    },
    say, status, stop,
    get speaking() { return speaking; }
  };
})();
