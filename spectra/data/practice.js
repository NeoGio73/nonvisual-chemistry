/*
 * Practice set for the ¹H NMR sketch. CC BY 4.0 (content); the record IDs point to nmrshiftdb2.
 *
 * Status: PROVISIONAL (2026-11-30).
 * - Shifts are measured values from nmrshiftdb2, as given there.
 * - None of the records give J or integrations. Hydrogen counts come from the structure;
 *   J is left out of the readouts rather than filled in from memory.
 * - Ethyl acetate and toluene: nmrshiftdb2 reports no solvent, field or temperature, and their
 *   only provenance is a link to a teaching page whose origin is unverified. Replace them with
 *   values from our own spectra (allowed by the data policy) before the set is final.
 *
 * Fields: shift (ppm), mult, J (Hz, empty when not in the source), nH, assign; range for a
 * multiplet given as a range. Kept as a script, not JSON, so the page also works from disk.
 */
window.NMR_PRACTICE = [
  {
    id: 'ethyl-acetate',
    name: 'Ethyl acetate',
    signals: [
      { shift: 4.10, mult: 'q', J: [], nH: 2, assign: 'the O–CH₂ of the ethyl group, split by its CH₃ neighbour' },
      { shift: 1.97, mult: 's', J: [], nH: 3, assign: 'the acetyl CH₃, next to the carbonyl, with no neighbours to split it' },
      { shift: 1.20, mult: 't', J: [], nH: 3, assign: 'the CH₃ of the ethyl group, split by the CH₂' }
    ],
    source: {
      text: 'nmrshiftdb2, molecule 10008694, ¹H spectrum 20099202. Measured shifts and multiplicities; solvent and field not reported; provenance unverified (provisional). Hydrogen counts from the structure.',
      id: 'nmrshiftdb2 10008694',
      url: 'https://nmrshiftdb.nmr.uni-koeln.de/molecule/10008694'
    }
  },
  {
    id: 'isopropyl-alcohol',
    name: 'Isopropyl alcohol',
    signals: [
      { shift: 4.04, mult: 'sept', J: [], nH: 1, assign: 'the CH, split by six methyl hydrogens' },
      { shift: 1.22, mult: 'd', J: [], nH: 6, assign: 'the two equivalent CH₃ groups, split by the CH' }
    ],
    note: 'The OH signal has no shift in the source data and is left out.',
    source: {
      text: 'nmrshiftdb2, molecule 10016625, ¹H spectrum 20197100; CDCl₃, 300.1 MHz, 297 K; from Gottlieb, Kotlyar and Nudelman, J. Org. Chem. 1997, 62, 7512. Multiplicities and hydrogen counts from the structure (n + 1 rule).',
      id: 'nmrshiftdb2 10016625',
      url: 'https://nmrshiftdb.nmr.uni-koeln.de/molecule/10016625'
    }
  },
  {
    id: 'toluene',
    name: 'Toluene',
    signals: [
      { shift: 7.09, mult: 'm', J: [], nH: 5, range: [7.04, 7.14], assign: 'the five aromatic hydrogens: ortho at 7.06 ppm, meta at 7.14 ppm and para at 7.04 ppm overlap into one multiplet' },
      { shift: 2.30, mult: 's', J: [], nH: 3, assign: 'the CH₃ on the ring, with no neighbours to split it' }
    ],
    source: {
      text: 'nmrshiftdb2, molecule 10008613, ¹H spectrum 20133279. Measured shifts; solvent and field not reported; provenance unverified (provisional). The three aromatic shifts are combined here as one multiplet; hydrogen counts from the structure.',
      id: 'nmrshiftdb2 10008613',
      url: 'https://nmrshiftdb.nmr.uni-koeln.de/molecule/10008613'
    }
  }
];
