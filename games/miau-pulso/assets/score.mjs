import { songLength } from './rules.mjs';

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

function barEvents(song, bar, start, slot) {
  const chord = song.chords[bar % 4];
  const lead = song.lead[bar % 4];
  const out = [];
  const add = (i, layer, kind, note) => out.push({ t: start + i * slot, layer, kind, note, len: slot });
  for (let i = 0; i < 8; i++) {
    if (song.kick.includes(i)) add(i, 0, 'kick');
    if (i % 2 === 0) add(i, 0, 'tick', i === 0 ? 96 : 84);
    if (song.snare.includes(i)) add(i, 1, 'snare');
    if (song.hat.includes(i)) add(i, 1, 'hat');
    if (song.bass[i] !== _) add(i, 2, 'bass', chord[0] - 12 + song.bass[i]);
    if (lead[i] !== _) add(i, 3, 'lead', lead[i]);
    add(i, 4, 'arp', chord[[0, 1, 2, 1][i % 4]] + (i > 3 ? 36 : 24));
  }
  return out;
}

export function buildScore(track) {
  const slot = 30 / track.bpm;
  const events = [];
  for (let bar = -2; bar < track.bars.length; bar++) {
    events.push(...barEvents(SONGS[track.id], (bar + 4) % 4, bar * 8 * slot, slot));
  }
  events.push({ t: songLength(track), layer: 0, kind: 'kick', len: slot });
  return events.sort((a, b) => a.t - b.t);
}

export function noteFor(track, o) {
  const chord = SONGS[track.id].chords[o.bar % 4];
  return { peak: chord[2] + 24, tunnel: chord[0] + 24, diamond: chord[1] + 36 }[o.type];
}
