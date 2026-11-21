// Tests du calcul des heures. Lancer avec : npm test   (ou : node --test)
const test = require('node:test');
const assert = require('node:assert');
const T = require('../src/js/time.js');

// Un "maintenant" fixe pour que les tests donnent toujours le même résultat.
const at = (h, m, s = 0) => new Date(2026, 0, 15, h, m, s);

test('parseHM accepte plusieurs écritures', () => {
  assert.strictEqual(T.parseHM('08:30'), 510);
  assert.strictEqual(T.parseHM('8:30'), 510);
  assert.strictEqual(T.parseHM('8h30'), 510);
  assert.strictEqual(T.parseHM('0830'), 510);
  assert.strictEqual(T.parseHM('14h'), 840);
  assert.strictEqual(T.parseHM('25:00'), null);
  assert.strictEqual(T.parseHM(''), null);
  assert.strictEqual(T.parseHM('bonjour'), null);
});

test('formatHM', () => {
  assert.strictEqual(T.formatHM(510), '08:30');
  assert.strictEqual(T.formatHM(1440 + 5), '00:05');
});

test('début + fin explicites, sortie 30 min après le début', () => {
  const s = T.computeSchedule({ start: '08:30', end: '11:30', leave: '+30' }, at(9, 0), at(9, 0));
  assert.strictEqual(T.formatClock(s.start), '08:30');
  assert.strictEqual(T.formatClock(s.end), '11:30');
  assert.strictEqual(T.formatClock(s.leave), '09:00');
});

test('sans fin : début + durée', () => {
  const s = T.computeSchedule({ start: '10:00', end: '', dur: 15, leave: '' }, at(10, 1), at(10, 1));
  assert.strictEqual(T.formatClock(s.end), '10:15');
  assert.strictEqual(s.leave, null);
});

test('sans début : heure d\'ouverture de la page', () => {
  const s = T.computeSchedule({ start: '', end: '', dur: 60, leave: '+30' }, at(13, 20), at(13, 12, 45));
  assert.strictEqual(T.formatClock(s.start), '13:12');
  assert.strictEqual(T.formatClock(s.end), '14:12');
  assert.strictEqual(T.formatClock(s.leave), '13:42');
});

test('épreuve qui passe minuit', () => {
  const s = T.computeSchedule({ start: '23:00', end: '01:00' }, at(23, 30), at(23, 30));
  assert.strictEqual(s.end.getTime() - s.start.getTime(), 2 * 3600 * 1000);
});

test('sortie après la fin = ignorée', () => {
  const s = T.computeSchedule({ start: '08:00', end: '08:20', leave: '+30' }, at(8, 0), at(8, 0));
  assert.strictEqual(s.leave, null);
});

test('états : avant, en cours, sortie autorisée, terminé', () => {
  const s = T.computeSchedule({ start: '08:30', end: '10:30', leave: '+30' }, at(8, 0), at(8, 0));
  assert.strictEqual(T.getState(s, at(8, 0)).phase, 'before');
  const running = T.getState(s, at(8, 45));
  assert.strictEqual(running.phase, 'running');
  assert.strictEqual(running.canLeave, false);
  assert.strictEqual(T.getState(s, at(9, 0)).canLeave, true, '"Vous êtes libre de partir" 30 min après le début');
  assert.strictEqual(T.getState(s, at(10, 30)).phase, 'finished');
  assert.strictEqual(T.getState(s, at(9, 30)).progress, 0.5);
});

test('formatDuration arrondit à la minute supérieure', () => {
  assert.strictEqual(T.formatDuration(40 * 1000, false), '0:01');
  assert.strictEqual(T.formatDuration(65 * 60 * 1000, false), '1:05');
  assert.strictEqual(T.formatDuration(65 * 1000, true), '01:05');
  assert.strictEqual(T.formatDuration((3600 + 61) * 1000, true), '1:01:01');
});

test('autour de minuit : épreuve commencée hier soir', () => {
  const s = T.computeSchedule({ start: '23:00', end: '01:00' }, at(0, 30), at(0, 30));
  const st = T.getState(s, at(0, 30));
  assert.strictEqual(st.phase, 'running');
  assert.strictEqual(T.formatDuration(st.remainingMs, false), '0:30');
});

test('autour de minuit : épreuve qui commence juste après minuit', () => {
  const s = T.computeSchedule({ start: '00:15', end: '02:15' }, at(23, 50), at(23, 50));
  assert.strictEqual(T.getState(s, at(23, 50)).phase, 'before');
});
