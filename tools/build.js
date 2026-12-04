/*
 * tools/build.js — Prépare le dossier public/ à publier (GitHub Pages / GitLab Pages).
 *
 *   node tools/build.js      (ou : npm run build)
 *
 * Résultat :
 *   public/index.html + css/ + js/ + assets/   -> le site (copie de src/)
 *   public/screen-timer.html                   -> version PORTABLE : un seul fichier
 *                                                 avec CSS, JS et logo intégrés.
 *                                                 On peut le mettre sur une clé USB
 *                                                 et l'ouvrir d'un double-clic, sans Internet.
 *
 * Aucune dépendance : uniquement Node.js.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const OUT = path.join(ROOT, 'public');

// 1) On repart d'un dossier public/ vide, puis on copie src/ dedans.
fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(SRC, OUT, { recursive: true });

// 2) Version autonome : on remplace chaque <link>/<script src> par son contenu.
let html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');

html = html.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, href) => {
  const css = fs.readFileSync(path.join(SRC, href), 'utf8');
  return '<style>\n' + css + '\n</style>';
});

html = html.replace(/<script src="([^"]+)"><\/script>/g, (_, src) => {
  const js = fs.readFileSync(path.join(SRC, src), 'utf8').replace(/<\/script/gi, '<\\/script');
  return '<script>\n' + js + '\n</script>';
});

// Le logo par défaut est intégré en base64 (data URI) pour marcher sans Internet.
const logo = fs.readFileSync(path.join(SRC, 'assets', 'logo-esi.png')).toString('base64');
const assets = '<script>window.ST_ASSETS = { esiLogo: "data:image/png;base64,' + logo + '" };</script>\n';
html = html.replace('<script>', assets + '<script>');

fs.writeFileSync(path.join(OUT, 'screen-timer.html'), html);

// 3) Petit fichier de version (utile pour savoir ce qui est en ligne).
const version = {
  version: require(path.join(ROOT, 'package.json')).version,
  commit: process.env.GITHUB_SHA || process.env.CI_COMMIT_SHA || 'local',
  date: new Date().toISOString()
};
fs.writeFileSync(path.join(OUT, 'version.json'), JSON.stringify(version, null, 2));

// 4) Vérifications simples : si quelque chose manque, le pipeline CI échoue.
const standalone = fs.readFileSync(path.join(OUT, 'screen-timer.html'), 'utf8');
const problems = [];
if (/<script src=/.test(standalone)) problems.push('un <script src> n\'a pas été intégré');
if (/<link rel="stylesheet"/.test(standalone)) problems.push('une feuille de style n\'a pas été intégrée');
['TimerTime', 'TimerMarkdown', 'TimerConfig', 'TimerEditor', 'ScreenTimer'].forEach((name) => {
  if (!standalone.includes(name)) problems.push(name + ' absent');
});
if (problems.length) {
  console.error('Build ÉCHOUÉ :\n - ' + problems.join('\n - '));
  process.exit(1);
}

const kb = (f) => (fs.statSync(path.join(OUT, f)).size / 1024).toFixed(1) + ' Ko';
console.log('Build OK');
console.log('  public/index.html        ' + kb('index.html'));
console.log('  public/screen-timer.html ' + kb('screen-timer.html') + '  (version portable, un seul fichier)');
