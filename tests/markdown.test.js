const test = require('node:test');
const assert = require('node:assert');
const MD = require('../src/js/markdown.js');

test('styles de base', () => {
  assert.strictEqual(MD.inline('**gras**'), '<strong>gras</strong>');
  assert.strictEqual(MD.inline('*it*'), '<em>it</em>');
  assert.strictEqual(MD.inline('__sou__'), '<u>sou</u>');
  assert.strictEqual(MD.inline('~~b~~'), '<s>b</s>');
  assert.strictEqual(MD.inline('==s=='), '<mark>s</mark>');
});

test('couleurs et tailles', () => {
  assert.match(MD.inline('{rouge|attention}'), /color:var\(--c-red\)">attention<\/span>/);
  assert.match(MD.inline('{#00aa00|ok}'), /color:#00aa00">ok/);
  assert.match(MD.inline('{grand|{rouge|X}}'), /md-big.*c-red/);
  assert.strictEqual(MD.inline('{inconnu|x}'), '{inconnu|x}');
});

test('SÉCURITÉ : pas d\'injection HTML', () => {
  const out = MD.render('<script>alert(1)</script> <img src=x onerror=alert(1)>');
  assert.ok(!out.includes('<script>'));
  assert.ok(!out.includes('<img'));
  assert.ok(!MD.inline('[x](javascript:alert(1))').includes('href'));
  assert.ok(!MD.inline('{red;background:url(x)|a}').includes('style'));
});

test('blocs : titres, listes, encadré', () => {
  const html = MD.render('# Titre\n- a\n- b\n\n1. un\n2. deux\n> important\ntexte');
  assert.match(html, /<h3>Titre<\/h3>/);
  assert.match(html, /<ul>\n<li>a<\/li>\n<li>b<\/li>\n<\/ul>/);
  assert.match(html, /<ol>/);
  assert.match(html, /<blockquote>important<\/blockquote>/);
  assert.match(html, /<p>texte<\/p>/);
});

test('FAQ', () => {
  const items = MD.parseFaq('? Q1 ?\nR1\nsuite\n? Q2\nR2');
  assert.strictEqual(items.length, 2);
  assert.strictEqual(items[0].q, 'Q1 ?');
  assert.strictEqual(items[0].a, 'R1\nsuite');
});

test('tailles comme dans Word : {16|texte}, 12 = normal', () => {
  assert.strictEqual(MD.inline('{24|X}'), '<span style="font-size:2.000em">X</span>');
  assert.strictEqual(MD.inline('{9|X}'), '<span style="font-size:0.750em">X</span>');
  assert.match(MD.inline('{16|{rouge|X}}'), /font-size:1\.333em.*c-red/);
  assert.match(MD.inline('{grand|X}'), /md-big/); // ancien nom toujours accepté
});
