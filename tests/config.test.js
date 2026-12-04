const test = require('node:test');
const assert = require('node:assert');
const C = require('../src/js/config.js');

test('lecture des paramètres d\'URL (+ anciens noms ExamHours)', () => {
  const q = C.fromQuery('?title=Réseau&end=11:30&endTime=12:00&dur=90&sec=1&inconnu=x');
  assert.strictEqual(q.title, 'Réseau');
  assert.strictEqual(q.end, '12:00');   // endTime (alias) arrive après -> gagne
  assert.strictEqual(q.dur, 90);
  assert.strictEqual(q.sec, true);
  assert.ok(!('inconnu' in q));
});

test('ordre des couches : distante < URL < local', () => {
  const cfg = C.merge([{ title: 'Pad', end: '10:00', mnemo: 'RES' }, { title: 'URL', end: '11:00' }, { end: '11:15' }]);
  assert.strictEqual(cfg.mnemo, 'RES');
  assert.strictEqual(cfg.title, 'URL');
  assert.strictEqual(cfg.end, '11:15');
});

test('le mode pause change les valeurs par défaut', () => {
  const cfg = C.merge([{ mode: 'pause' }]);
  assert.strictEqual(cfg.mode, 'break');
  assert.strictEqual(cfg.dur, 15);
  assert.strictEqual(cfg.leave, '');
});

test('config distante au format JSON', () => {
  const r = C.parseRemote('{"title":"Examen", "consignes":["- a","- b"], "endTime":"12:00"}');
  assert.deepStrictEqual(r, { title: 'Examen', consignes: '- a\n- b', end: '12:00' });
});

test('config distante au format pad (Etherpad)', () => {
  const r = C.parseRemote('// commentaire\ntitle: Examen de réseau\nend = 11:30\n\n=== consignes\n- **GSM** éteint\n\n=== faq\n? Q\nR\n');
  assert.strictEqual(r.title, 'Examen de réseau');
  assert.strictEqual(r.end, '11:30');
  assert.strictEqual(r.consignes, '- **GSM** éteint');
  assert.strictEqual(r.faq, '? Q\nR');
});

test('aller-retour format pad', () => {
  const obj = { title: 'X', end: '10:00', consignes: '- a', faq: '? q\nr' };
  assert.deepStrictEqual(C.parseRemote(C.toPadText(obj)), obj);
});

test('lien partagé : seulement ce qui diffère des défauts', () => {
  const cfg = C.merge([{ title: 'Réseau', end: '11:30' }]);
  const q = C.toQuery(C.diffFromDefaults(cfg));
  assert.strictEqual(q, 'title=R%C3%A9seau&end=11%3A30');
  assert.deepStrictEqual(C.fromQuery(q), { title: 'Réseau', end: '11:30' });
});

test('URL Framapad -> export texte', () => {
  assert.strictEqual(C.resolveRemoteUrl('https://hebdo.framapad.org/p/timer'), 'https://hebdo.framapad.org/p/timer/export/txt');
  assert.strictEqual(C.resolveRemoteUrl('https://hebdo.framapad.org/p/timer/export/txt'), 'https://hebdo.framapad.org/p/timer/export/txt');
  assert.strictEqual(C.resolveRemoteUrl('https://x.org/config.json'), 'https://x.org/config.json');
  // Adresses copiées depuis la barre du navigateur, avec des morceaux en plus
  assert.strictEqual(C.resolveRemoteUrl('https://annuel.framapad.org/p/exam-res5-a1b2?lang=fr'), 'https://annuel.framapad.org/p/exam-res5-a1b2/export/txt');
  assert.strictEqual(C.resolveRemoteUrl('https://annuel.framapad.org/p/exam#L3'), 'https://annuel.framapad.org/p/exam/export/txt');
  assert.strictEqual(C.resolveRemoteUrl('https://annuel.framapad.org/p/exam/timeslider#12'), 'https://annuel.framapad.org/p/exam/export/txt');
  assert.strictEqual(C.resolveRemoteUrl(' https://annuel.framapad.org/p/exam/ '), 'https://annuel.framapad.org/p/exam/export/txt');
});

test('une sauvegarde locale différente par lien partagé', () => {
  const a = C.storageKey('/timer/', { title: 'A' });
  const b = C.storageKey('/timer/', { title: 'B' });
  assert.notStrictEqual(a, b);
  assert.strictEqual(a, C.storageKey('/timer/', { title: 'A' }));
});

test('hide', () => {
  assert.deepStrictEqual(C.hiddenSet('logo, clock,nimporte'), { logo: true, clock: true });
});


test('pad : clé écrite en gras et lignes indentées acceptées', () => {
  const r = C.parseRemote('   **title: Examen de réseaux**\n   mnemo: RES5\n\n   === faq\n   ? Q ?\n   R');
  assert.strictEqual(r.title, 'Examen de réseaux');
  assert.strictEqual(r.mnemo, 'RES5');
});

test('JSON : consignes en lignes, FAQ en objets', () => {
  const r = C.parseRemote('{"title":"Examen","consignes":["- a","- b"],"faq":[{"question":"Q1 ?","reponse":"R1"},{"question":"Q2","reponse":"R2"}]}');
  assert.strictEqual(r.consignes, '- a\n- b');
  assert.strictEqual(r.faq, '? Q1 ?\nR1\n? Q2\nR2');
});

test('JSON tolérant : commentaires, virgule en trop, guillemets “ ”, retour à la ligne dans un texte', () => {
  const r = C.parseRemote('{\n // commentaire\n “title”: “Examen”,\n "consignes": "ligne 1\nligne 2",\n}');
  assert.strictEqual(r.title, 'Examen');
  assert.strictEqual(r.consignes, 'ligne 1\nligne 2');
});

test('JSON faux : message clair avec numéro de ligne et la ligne fautive', () => {
  assert.throws(() => C.parseRemote('{\n "title": "A",\n "end": 11:30\n}'), /JSON invalide à la ligne 3 \(« "end": 11:30 »\)/);
});

test('JSON écrit à la main dans un pad : virgule oubliée en fin de ligne réparée', () => {
  assert.deepStrictEqual(C.parseRemote('{\n "title": "A"\n "end": "11:30"\n}'), { title: 'A', end: '11:30' });
  assert.deepStrictEqual(C.parseRemote('{\n "consignes": [\n  "- a"\n  "- b"\n ]\n "faqTime": 15\n}'),
    { consignes: '- a\n- b', faqTime: 15 });
});

test('aller-retour format JSON', () => {
  const obj = { title: 'X', end: '10:00', consignes: '- a\n- b', faq: '? q\nr' };
  assert.deepStrictEqual(C.parseRemote(C.toJsonText(obj)), obj);
});

test('liens génériques convertis (Dropbox, Drive, GitHub, pad)', () => {
  assert.strictEqual(C.remoteSource('https://www.dropbox.com/scl/fi/abc/c.json?rlkey=x&dl=0').url, 'https://dl.dropboxusercontent.com/scl/fi/abc/c.json?rlkey=x');
  assert.strictEqual(C.remoteSource('https://github.com/u/r/blob/main/c.json').url, 'https://raw.githubusercontent.com/u/r/main/c.json');
  assert.strictEqual(C.remoteSource('https://exemple.be/c.json').url, 'https://exemple.be/c.json');
});

test('groupes de mises à jour (ON/OFF) : chaque clé existe', () => {
  Object.keys(C.SYNC_GROUPS).forEach((g) => {
    C.SYNC_GROUPS[g].forEach((k) => assert.ok(k in C.DEFAULTS, g + ' -> ' + k));
  });
  assert.ok(C.SYNC_GROUPS.horaire.includes('start') && C.SYNC_GROUPS.horaire.includes('end'));
});

test('Durées en SECONDES : pages des consignes / FAQ et « NOUVEAU »', () => {
  assert.strictEqual(C.DEFAULTS.faqNew, 60);
  assert.strictEqual(C.DEFAULTS.consignesTime, 20);
  assert.strictEqual(C.DEFAULTS.faqTime, 20);
  assert.strictEqual(C.DEFAULTS.cols, 2);
  assert.strictEqual(C.fromQuery('?faqNew=30').faqNew, 30);
  // anciens liens : faqNewTime était en minutes, faqDelay est devenu faqTime
  assert.strictEqual(C.fromQuery('?faqNewTime=5').faqNew, 300);
  assert.strictEqual(C.cleanObject({ faqNewTime: 2 }).faqNew, 120);
  assert.strictEqual(C.fromQuery('?faqDelay=12').faqTime, 12);
  assert.ok(!('faqDelay' in C.DEFAULTS) && !('faqNewTime' in C.DEFAULTS));
  assert.ok(!C.HIDEABLE.includes('progress'));
});

test('Pad : un texte relu à l\'identique (lignes vides, espaces) n\'est pas « différent »', () => {
  const local = '? Q1 ?\nR1\n\n? Q2 ?\nR2 **gras**\n';
  const pad = C.parseRemote(C.toJsonText({ faq: local })).faq;
  assert.ok(C.sameValue('faq', local, pad));
  assert.ok(!C.sameValue('faq', local, pad + '\n? Q3 ?\nR3'));
  assert.ok(C.sameValue('consignes', '- a  \r\n\r\n- b\n', '- a\n- b'));
  assert.ok(!C.sameValue('title', 'A', 'B'));
});

test('Guide JSON : chaque clé documentée existe, le modèle est valide, les clés inconnues sont signalées', () => {
  C.KEY_DOCS.forEach(([k, , ex]) => {
    assert.ok(k in C.DEFAULTS, k);
    const parsed = C.parseRemote('{' + ex + '}');
    assert.ok(k in parsed, 'exemple de ' + k + ' : ' + ex);
  });
  const tpl = C.parseRemote(C.jsonTemplate());
  ['title', 'start', 'end', 'consignes', 'faq', 'consignesTime', 'faqTime'].forEach((k) => assert.ok(k in tpl, k));
  assert.deepStrictEqual(C.unknownKeys({ title: 'a', titel: 'b', Debut: '8:00' }), ['titel']);
});
