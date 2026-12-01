/*
 * nmr-model.js — ¹H NMR peak lists → lines, signal regions, sound mapping, spoken text.
 * MIT License. Every mapping number here is listed in docs/mappings.md.
 *
 * A compound is { name, signals: [ { shift, mult, J, nH, assign, range } ] }:
 *   shift  centre in ppm
 *   mult   's', 'd', 't', 'q', 'quint', 'sext', 'sept', 'dd', 'm', 'br s'
 *   J      coupling constants in Hz (array; empty for s, m, br s)
 *   nH     integration, number of hydrogens
 *   range  [low, high] in ppm, for a multiplet ('m') reported as a range
 *
 * Exposes window.NMR. Classic script.
 */
(function () {
  'use strict';

  const AXIS = { min: 0, max: 10 };            // ppm
  const PITCH = { lowHz: 220, highHz: 880 };    // 0 ppm → 220 Hz, 10 ppm → 880 Hz, exponential
  const LOUD = { min: 0.35, max: 1.0 };         // tone level for the smallest … largest signal
  const GAP = { minMs: 80, maxMs: 250, minJ: 1, maxJ: 16 }; // tap gap vs. J (Hz), at fast speed
  // Tap speeds. Slow is the default: first eyes-closed trial (2026-11-30) found the fast
  // (handoff) timing easy to miss for a new user. Gap still widens with J within each range.
  const TAP_SPEEDS = {
    slow:   { onMs: 110, minMs: 250, maxMs: 450, strong: 220 },
    medium: { onMs: 90,  minMs: 160, maxMs: 340, strong: 210 },
    fast:   { onMs: 70,  minMs: GAP.minMs, maxMs: GAP.maxMs, strong: 200 }
  };
  const PAD_PPM = 0.02;                         // margin around a signal's outer lines
  // When the source gives no J, lines are drawn (and the signal's width set) with this nominal
  // spacing. It is never spoken: readouts include J only when the source gives it.
  const NOMINAL_J = 7;                          // Hz

  const MULT = {
    's':     { word: 'singlet', lines: 1, taps: 1 },
    'br s':  { word: 'broad singlet', lines: 1, taps: 1, broad: true },
    'd':     { word: 'doublet', lines: 2, taps: 2 },
    't':     { word: 'triplet', lines: 3, taps: 3 },
    'q':     { word: 'quartet', lines: 4, taps: 4 },
    'quint': { word: 'quintet', lines: 5, taps: 'complex' },
    'sext':  { word: 'sextet', lines: 6, taps: 'complex' },
    'sept':  { word: 'septet', lines: 7, taps: 'complex' },
    'dd':    { word: 'doublet of doublets', lines: 4, taps: 'complex' },
    'm':     { word: 'multiplet', lines: null, taps: 'complex' }
  };

  function binomial(n) {
    const row = [1];
    for (let k = 1; k <= n; k++) row.push(row[k - 1] * (n - k + 1) / k);
    return row;
  }

  // First-order lines for one signal at a given spectrometer frequency (MHz).
  // Returns [{ ppm, h, widthHz }] with h summing to nH.
  function lines(sig, mhz) {
    const m = MULT[sig.mult] || MULT.m;
    let J = sig.J && sig.J.length ? sig.J : [];
    if (!J.length && m.lines && m.lines > 1) J = sig.mult === 'dd' ? [NOMINAL_J * 1.5, NOMINAL_J / 2] : [NOMINAL_J];
    let out = [];
    if (sig.mult === 'dd' && J.length >= 2) {
      [-1, 1].forEach(a => [-1, 1].forEach(b => out.push({ ppm: sig.shift + (a * J[0] / 2 + b * J[1] / 2) / mhz, h: 1 })));
    } else if (m.lines && m.lines > 1 && J.length) {
      const coef = binomial(m.lines - 1);
      coef.forEach((c, i) => out.push({ ppm: sig.shift + (i - (m.lines - 1) / 2) * J[0] / mhz, h: c }));
    } else if (sig.mult === 'm' && sig.range) {
      // Reported as a range: draw an envelope of closely spaced lines across it
      const n = 9, lo = sig.range[0], hi = sig.range[1];
      for (let i = 0; i < n; i++) {
        const x = i / (n - 1);
        out.push({ ppm: lo + x * (hi - lo), h: 0.4 + Math.sin(Math.PI * x) });
      }
    } else {
      out.push({ ppm: sig.shift, h: 1 });
    }
    const total = out.reduce((t, l) => t + l.h, 0);
    const width = m.broad ? 6 : 1.2;
    return out.map(l => ({ ppm: l.ppm, h: l.h * sig.nH / total, widthHz: width }));
  }

  // The stretch of the axis that belongs to a signal: its outer lines plus a margin.
  function extent(sig, mhz) {
    const ls = lines(sig, mhz);
    let lo = Math.min.apply(null, ls.map(l => l.ppm)), hi = Math.max.apply(null, ls.map(l => l.ppm));
    const pad = PAD_PPM + (MULT[sig.mult] && MULT[sig.mult].broad ? 0.04 : 0);
    return [lo - pad, hi + pad];
  }

  // Signals sorted from high to low shift, each with its region and line list
  function prepare(compound, mhz) {
    const sigs = compound.signals.map(s => Object.assign({}, s, { lines: lines(s, mhz), region: extent(s, mhz) }));
    sigs.sort((a, b) => b.shift - a.shift);
    const maxH = Math.max.apply(null, sigs.map(s => s.nH));
    sigs.forEach((s, i) => { s.index = i; s.loudness = LOUD.min + (LOUD.max - LOUD.min) * s.nH / maxH; });
    return sigs;
  }

  // The signal under the cursor. Regions can overlap at 60 MHz; then the nearer centre wins,
  // so the tap pattern always belongs to one whole signal, never to a neighbour's lines.
  function signalAt(sigs, ppm) {
    let best = null, bestD = Infinity;
    sigs.forEach(s => {
      if (ppm >= s.region[0] && ppm <= s.region[1]) {
        const d = Math.abs(ppm - s.shift);
        if (d < bestD) { best = s; bestD = d; }
      }
    });
    return best;
  }

  function pitch(ppm) {
    const x = Math.max(0, Math.min(1, (ppm - AXIS.min) / (AXIS.max - AXIS.min)));
    return PITCH.lowHz * Math.pow(PITCH.highHz / PITCH.lowHz, x);
  }

  function tapPattern(sig, speed) {
    const m = MULT[sig.mult] || MULT.m;
    if (m.taps === 'complex') return { complex: true };
    const sp = TAP_SPEEDS[speed] || TAP_SPEEDS.slow;
    const J = sig.J && sig.J.length ? sig.J[0] : NOMINAL_J;
    const x = Math.max(0, Math.min(1, (J - GAP.minJ) / (GAP.maxJ - GAP.minJ)));
    return { count: m.taps, onMs: sp.onMs, strong: sp.strong, gapMs: Math.round(sp.minMs + x * (sp.maxMs - sp.minMs)) };
  }

  // Spoken text --------------------------------------------------------------
  const f2 = v => v.toFixed(2);
  const hyd = n => n + (n === 1 ? ' hydrogen' : ' hydrogens');
  function where(sig) {
    return sig.mult === 'm' && sig.range ? f2(sig.range[1]) + ' to ' + f2(sig.range[0]) + ' ppm' : f2(sig.shift) + ' ppm';
  }
  function describe(sig) {
    const m = MULT[sig.mult] || MULT.m;
    let t = where(sig) + ', ' + m.word + ', ' + hyd(sig.nH);
    if (sig.J && sig.J.length) t += ', J ' + sig.J.map(j => j.toFixed(1)).join(' and ') + ' hertz';
    return t + '.';
  }
  function summary(sigs) {
    const total = sigs.reduce((t, s) => t + s.nH, 0);
    return sigs.length + (sigs.length === 1 ? ' signal' : ' signals') + ', ' + hyd(total) + ' in total, from high to low shift. ' +
      sigs.map((s, i) => 'Signal ' + (i + 1) + ', ' + describe(s)).join(' ');
  }

  // Summed spectrum for the visual plot (Lorentzian lines)
  function curve(sigs, mhz, points) {
    const n = points || 2000, ys = new Float32Array(n);
    sigs.forEach(s => s.lines.forEach(l => {
      // Half width at half height in ppm; widened slightly for drawing so narrow lines stay visible
      const g = Math.max(l.widthHz / 2 / mhz, 0.004);
      for (let i = 0; i < n; i++) {
        const ppm = AXIS.max - (i / (n - 1)) * (AXIS.max - AXIS.min);
        const d = (ppm - l.ppm) / g;
        ys[i] += l.h / (1 + d * d);
      }
    }));
    return ys;
  }

  window.NMR = { AXIS, PITCH, LOUD, GAP, TAP_SPEEDS, PAD_PPM, NOMINAL_J, MULT, lines, extent, prepare, signalAt, pitch, tapPattern, describe, summary, where, curve };
})();
