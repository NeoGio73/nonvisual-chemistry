# Sound and haptic mappings

Every mapping the tools use, with its numbers and the reason for it. Values marked *provisional*
change after eyes-closed testing. This file becomes a table in the paper.

## Controller basics (phase 0)

The tap numbers come from the handoff (section 5). The reasons below are design intent, still to be
confirmed in eyes-closed testing. After the first eyes-closed trial, the NMR page defaults to slower,
firmer taps (see "Tap speed" below), and the controller test page's sliders cover 60–150 ms taps,
80–600 ms gaps and 150–250 of 255 strength.

| Item | Value | Reason |
|---|---|---|
| Tap: heavy (left) motor | 200 of 255 (range 180–220) | Strong enough to count through a grip; below the level that blurs into the next tap |
| Tap: light (right) motor | 90 of 255 | Adds a sharper edge to each tap |
| Tap length | 70 ms (range 60–80 ms) | Shortest pulse the motors reliably spin up for |
| Gap between taps | 120 ms default (range 80–250 ms) | Below about 80 ms, taps fuse into one buzz; the upper end leaves room to encode J (phase 2) |
| Complex pattern (flutter) | 5 pulses of 30–50 ms with 30–55 ms gaps, irregular, 410 ms in total | Too fast and uneven to count, so it reads as "complex", not as a number |
| Connected signal | 2 taps, 60 ms on, 90 ms off, 180 of 255 | Confirms connection without sound |
| Edge signal | 150 ms buzz, 120 of 255 heavy, 200 of 255 light | End of an axis; lighter and buzzier than a tap so it is not counted |
| Error signal | 300 ms buzz, 230 of 255 on both motors | Clearly different from any count |
| Continuous rumble updates | at most 25 per second (every 40 ms) | Faster updates queue up and add lag |
| Trigger resistance | 10 zones across the pull, each level 0 (loose) to 8 (stiffest) | The controller's own zone effect (effect 0x21) |
| Trigger keep-alive | effect re-sent every 2 s | The controller drops the effect after some events; re-sending keeps it steady |
| Reduced haptics | all rumble values × 0.5; trigger levels halved, rounded up | For users who find full strength uncomfortable |

## Controller test page

| Control | Action |
|---|---|
| Square / Triangle / Circle / Cross | 1 / 2 / 3 / 4 taps |
| Options | Complex pattern |
| L1 / R1 | Previous / next resistance pattern |
| Keys 1–4, F, R, Escape | 1–4 taps, complex pattern, read state, stop vibration |

Resistance patterns (level per zone, start of pull → end):

| Pattern | Zones |
|---|---|
| Even | 4 4 4 4 4 4 4 4 4 4 |
| Ramp | 0 1 2 3 4 5 6 7 8 8 |
| Wall | 0 0 0 0 0 0 0 8 8 8 |
| Bumps | 0 6 0 6 0 6 0 6 0 6 |

## ¹H NMR sketch (2026-11-30), *provisional*

| Item | Value | Reason |
|---|---|---|
| Axis | 10 ppm on the left to 0 ppm on the right | Matches printed spectra and how chemists describe them |
| Pitch | 0 ppm → 220 Hz, 10 ppm → 880 Hz, exponential (two octaves) | Higher shift, higher pitch; equal ppm steps sound like equal musical steps |
| Tone | triangle wave, one voice under the cursor | Clearer than a sine on laptop speakers and over screen sharing |
| Loudness | 0.35 (smallest signal) to 1.0 (largest), in proportion to number of hydrogens | A rough cue only; integration is carried by speech |
| Off-signal | faint low-passed noise | "Nothing here" is audible, so silence never means "broken" |
| Signal region | outer lines ± 0.02 ppm (± 0.06 ppm for a broad singlet) | Tap pattern belongs to the whole signal; at overlap, the nearer centre wins |
| Missing J | lines drawn with a nominal 7 Hz spacing; J never spoken unless the source gives it | Keeps the signal's width realistic without inventing a reported value |
| Multiplicity | 1–4 taps (or clicks) for singlet to quartet; one irregular "complex" pattern for anything else | Counting beyond four is unreliable; the spoken description carries the rest |
| Tap speed | slow (default): 110 ms taps, 220 of 255, gaps 250–450 ms; medium: 90 ms, 210 of 255, gaps 160–340 ms; fast: 70 ms, 200 of 255, gaps 80–250 ms (the original handoff values) | First eyes-closed trial (2026-11-30): fast taps were felt but easy to miss for a new user |
| Tap gap vs. J | within the chosen speed's range, J 1 Hz → shortest gap, J 16 Hz → longest, linear; nominal 7 Hz → 330 ms (slow), 232 ms (medium), 148 ms (fast) | Wider coupling, wider rhythm |
| Clicks | played by default even with a controller connected (setting) | Demonstrations and screen sharing carry sound but not touch |
| Order of output | clicks or earcon first, then speech, then the tone resumes; a new key press cuts off the previous output | One sound source at a time; nothing talks over anything else |
| Readout | "4.10 ppm, quartet, 2 hydrogens" (+ "J … hertz" when known); second Enter gives the assignment | Shift, multiplicity, integration, coupling: the order chemists report them |
| Summary | number of signals and total hydrogens, then each signal from high to low shift | An overview before exploring |
| Overview sweep | 3 s from 10 to 0 ppm; each signal a tone at its pitch and place | How many signals, and roughly where, in one listen |
| Speech route | page voice (Web Speech) or the user's screen reader (live region) | Avoids two voices talking at once for screen reader users |
| R2 resistance | level 1–8 of 8 in proportion to hydrogens, while on a signal | A felt cue for integration (controller only) |
| Tap gap vs. J | larger J → wider gap, within 80–250 ms |
| R2 resistance | stiffens in proportion to the area of the signal under the cursor |
