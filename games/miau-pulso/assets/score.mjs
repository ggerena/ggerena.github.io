import { buildChart, songLength } from './rules.mjs';

const _ = null;

const SONGS = {
  tutorial: {
    chords: [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48]],
    bass: [0, _, _, _, 7, _, _, _],
    lead: [
      [72, _, 76, _, 79, _, 76, _], [74, _, 71, _, 67, _, 71, _],
      [72, _, 76, _, 72, _, 69, _], [72, _, 74, _, 72, _, _, _],
    ],
    kick: [0, 4], snare: [4], hat: [2, 6],
  },
  patitas: {
    chords: [[48, 52, 55], [45, 48, 52], [41, 45, 48], [43, 47, 50]],
    bass: [0, _, _, 0, 7, _, 0, _],
    lead: [
      [76, _, 79, 76, 72, _, 74, _], [76, _, 72, _, 69, 72, 74, _],
      [77, _, 76, 72, 69, _, 72, _], [74, 76, 74, _, 71, _, 67, _],
    ],
    kick: [0, 4], snare: [4], hat: [2, 6],
  },
  bigotes: {
    chords: [[45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50]],
    bass: [0, 0, _, 0, 12, _, 0, 7],
    lead: [
      [81, _, _, 79, 76, _, 72, 74], [77, _, 76, _, 72, _, 69, _],
      [79, _, 76, 79, 84, _, 79, _], [83, _, 79, _, 74, 76, 74, _],
    ],
    kick: [0, 2, 4, 6], snare: [2, 6], hat: [1, 3, 5, 7],
  },
  medianoche: {
    chords: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]],
    bass: [0, _, 0, 0, _, 0, 7, 12],
    lead: [
      [74, _, 77, _, _, 81, _, 77], [82, _, 81, 77, _, 74, _, _],
      [79, _, 77, _, _, 74, _, 70], [73, _, 76, _, 79, _, 81, _],
    ],
    kick: [0, 3, 6], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7],
  },
};

const CUES = { peak: 'cueUp', tunnel: 'cueDown', diamond: 'cueTwin' };
const ARPS = [[0, 1, 2, 1], [2, 1, 0, 1]];
const CLAPS = [[], [2, 6]];

const beats = (slots, layer, kind) => slots.map((i) => ({ i, layer, kind }));
const line = (notes, layer, kind) => notes.map((note, i) => ({ i, layer, kind, note })).filter((e) => e.note !== _);
const shift = (notes, by) => notes.map((n) => (n === _ ? _ : n + by));

function barEvents(song, index, start, slot) {
  const chord = song.chords[(index + 4) % 4];
  const lead = song.lead[(index + 4) % 4];
  const section = Math.max(0, Math.floor(index / 8)) % 2;
  const arp = ARPS[section].map((n) => chord[n]);
  return [
    ...beats(song.kick, 0, 'kick'),
    ...line([96, _, 84, _, 84, _, 84, _], 0, 'tick'),
    ...beats(song.snare, 1, 'snare'),
    ...beats(CLAPS[section], 1, 'clap'),
    ...beats(song.hat, 1, 'hat'),
    ...line(shift(song.bass, chord[0] - 12), 2, 'bass'),
    ...line([...lead.slice(0, 4), ...shift(lead.slice(4), index % 8 === 7 ? 12 : 0)], 3, 'lead'),
    ...line([...shift(arp, 24), ...shift(arp, 36)], 4, 'arp'),
  ].map(({ i, ...e }) => ({ ...e, t: start + i * slot, len: slot }));
}

function cueEvents(track) {
  const half = 30 / track.bpm;
  return buildChart(track).map((o) => ({ t: o.t - half, layer: 0, kind: CUES[o.type], note: noteFor(track, o), len: half }));
}

export function buildScore(track) {
  const slot = 30 / track.bpm;
  const events = cueEvents(track);
  for (let bar = -2; bar < track.bars.length; bar++) {
    events.push(...barEvents(SONGS[track.id], bar, bar * 8 * slot, slot));
  }
  events.push({ t: songLength(track), layer: 0, kind: 'kick', len: slot });
  return events.sort((a, b) => a.t - b.t);
}

export function noteFor(track, o) {
  const chord = SONGS[track.id].chords[o.bar % 4];
  return { peak: chord[2] + 24, tunnel: chord[0] + 24, diamond: chord[1] + 36 }[o.type];
}

export function hitNotes(track, o) {
  if (o.type === 'diamond') return SONGS[track.id].chords[o.bar % 4].map((n) => n + 24);
  return [noteFor(track, o) - (o.type === 'tunnel' ? 12 : 0)];
}
