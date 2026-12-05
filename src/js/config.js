/*
 * config.js — D'où viennent les paramètres, et dans quel ordre on les applique.
 *
 * Il y a 5 "couches". Chaque couche écrase la précédente :
 *
 *   1. DEFAULTS            valeurs par défaut (ci-dessous)
 *   2. MODE_DEFAULTS       valeurs par défaut du mode choisi (examen / pause)
 *   3. config distante     JSON ou texte chargé depuis ?config=URL (Dropbox, Drive, OneDrive, GitHub, pad...)
 *   4. paramètres d'URL    ?title=...&end=11:30  (le lien partagé par l'enseignant)
 *   5. modifs locales      ce que le surveillant change dans le panneau,
 *                          sauvé dans le navigateur (localStorage) UNIQUEMENT.
 */
(function (root) {
  'use strict';

  var DEFAULT_CONSIGNES = [
    '- **Éteignez** vos GSM et rangez-les dans votre sac.',
    '- Seuls un {bleu|stylo} et votre {bleu|carte étudiant} sont autorisés sur la table.',
    '- Indiquez votre **nom** et **matricule** sur chaque feuille.',
    '- Aucune sortie pendant les {rouge|30 premières minutes}.',
    '> Levez la main si vous avez une question : un surveillant viendra vers vous.'
  ].join('\n');

  var DEFAULT_FAQ = [
    '? Puis-je aller aux toilettes ?',
    'Oui, **une personne à la fois**, accompagnée d\'un surveillant.',
    '? J\'ai terminé, que dois-je faire ?',
    'Relisez-vous, puis remettez votre copie au surveillant **avant** de quitter le local.',
    '? Puis-je utiliser une calculatrice ?',
    'Uniquement si c\'est indiqué dans les consignes de l\'épreuve.'
  ].join('\n');

  /** Toutes les options, avec leur valeur par défaut. */
  var DEFAULTS = {
    mode: 'exam',          // "exam" (examen) ou "break" (pause)
    title: 'Examen',       // titre affiché dans la bannière
    mnemo: '',             // mnémonique du cours, ex. "GES5"
    logo: 'esi',           // "esi" = logo par défaut, "none" = aucun, sinon lien d'une image
    start: '',             // heure de début HH:MM (vide = heure d'ouverture de la page)
    end: '',               // heure de fin HH:MM (vide = début + dur)
    dur: 120,              // durée en minutes, utilisée si end est vide
    leave: '+30',          // sortie autorisée : "+30" = 30 min après le début, "HH:MM", ou "" = jamais
    consignes: DEFAULT_CONSIGNES,
    faq: DEFAULT_FAQ,
    faqNew: 60,             // une nouvelle question reste en rouge « NOUVEAU » pendant X secondes (0 = jamais)
    layout: 'alternate',    // 'alternate' (plein écran chacun à son tour) ou 'split' (côte à côte)
    consignesTime: 20,      // secondes d'affichage de CHAQUE page de consignes
    faqTime: 20,            // secondes d'affichage de CHAQUE page de FAQ
    cols: 2,                // colonnes quand une carte prend toute la largeur (1 ou 2)
    sec: false,             // afficher les secondes dans le compte à rebours
    warn: 15,               // minutes restantes -> couleur orange
    alert: 5,               // minutes restantes -> couleur rouge
    leaveMsg: 'Vous êtes libre de partir !',
    endMsg: 'Épreuve terminée !',
    theme: 'light',        // "light", "dark" ou "auto"
    accent: '#1f8fb0',     // couleur principale
    hide: '',              // éléments à cacher, séparés par des virgules (voir HIDEABLE)
    zoom: 1,               // zoom général (0.5 à 2)
    tz: 1,                 // zoom du texte des consignes/FAQ (0.5 à 2)
    config: '',            // lien vers un fichier partagé (Dropbox, Drive…)
    pad: '',               // lien vers un Framapad / Etherpad
    sync: 60               // relecture du fichier / pad toutes les X secondes (0 = jamais)
  };

  /** Valeurs par défaut qui changent selon le mode. */
  var MODE_DEFAULTS = {
    exam: {},
    break: {
      title: 'Pause',
      dur: 15,
      leave: '',
      sec: true,
      warn: 2,
      alert: 1,
      endMsg: 'Fin de la pause, on reprend !',
      consignes: '# Pause\n- Revenez **à l\'heure** : le cours reprend à la fin du compte à rebours.',
      faq: ''
    }
  };

  /** Éléments de l'écran qu'on peut cacher avec hide=... */
  var HIDEABLE = ['logo', 'mnemo', 'title', 'clock', 'start', 'end', 'leave', 'consignes', 'faq'];

  /** Groupes de paramètres pour « Recevoir les mises à jour du lien / pad » (ON / OFF par groupe). */
  var SYNC_GROUPS = {
    horaire: ['mode', 'start', 'end', 'dur', 'leave'],
    banniere: ['title', 'mnemo', 'logo', 'hide'],
    consignes: ['consignes'],
    faq: ['faq', 'faqNew'],
    affichage: ['layout', 'consignesTime', 'faqTime', 'cols', 'sec', 'warn', 'alert', 'leaveMsg', 'endMsg', 'theme', 'accent', 'zoom', 'tz']
  };

  var NUMBER_KEYS = ['dur', 'faqNew', 'consignesTime', 'faqTime', 'cols', 'warn', 'alert', 'zoom', 'tz', 'sync'];
  var BOOL_KEYS = ['sec'];

  /** Anciens noms (ExamHours original) acceptés pour rester compatible. */
  var ALIASES = {
    endtime: 'end', leavetime: 'leave', manualscale: 'zoom',
    consigne: 'consignes', instructions: 'consignes', mnemonique: 'mnemo', course: 'mnemo',
    duration: 'dur', duree: 'dur', starttime: 'start', debut: 'start', fin: 'end', sortie: 'leave',
    titre: 'title', textzoom: 'tz', seconds: 'sec', secondes: 'sec', url: 'config', 'url-config': 'config',
    framapad: 'pad', etherpad: 'pad', 'url-pad': 'pad',
    faqdelay: 'faqTime', colonnes: 'cols', columns: 'cols', nouveau: 'faqNew'
  };

  /**
   * Anciens paramètres exprimés en MINUTES : convertis en secondes.
   * (faqNewTime=5 dans un vieux lien = 5 minutes = 300 s)
   */
  var MINUTE_ALIASES = { faqnewtime: 'faqNew' };

  var KEYS_LOWER = {};
  Object.keys(DEFAULTS).forEach(function (k) { KEYS_LOWER[k.toLowerCase()] = k; });

  /** Nom de paramètre (peu importe la casse ou l'alias) -> nom officiel, ou null. */
  function normalizeKey(name) {
    var n = String(name).trim().toLowerCase();
    if (KEYS_LOWER[n]) return KEYS_LOWER[n];
    if (ALIASES[n]) return ALIASES[n];
    return null;
  }

  /** Nom + valeur -> [clé officielle, valeur] (gère aussi les anciens paramètres en minutes). */
  function normalizePair(name, value) {
    var n = String(name).trim().toLowerCase();
    if (MINUTE_ALIASES[n]) {
      var key = MINUTE_ALIASES[n];
      var min = parseFloat(String(value).replace(',', '.'));
      return [key, isFinite(min) ? min * 60 : DEFAULTS[key]];
    }
    var k = normalizeKey(name);
    return k ? [k, coerce(k, value)] : null;
  }

  /** Convertit une valeur texte dans le bon type (nombre, booléen, texte). */
  function coerce(key, value) {
    if (NUMBER_KEYS.indexOf(key) >= 0) {
      var n = parseFloat(String(value).replace(',', '.'));
      return isFinite(n) ? n : DEFAULTS[key];
    }
    if (BOOL_KEYS.indexOf(key) >= 0) {
      if (typeof value === 'boolean') return value;
      return /^(1|true|oui|yes|on)$/i.test(String(value).trim());
    }
    if (key === 'mode') {
      return /^(break|pause)$/i.test(String(value).trim()) ? 'break' : 'exam';
    }
    if (key === 'layout') {
      return /^(split|cote|côte|side)/i.test(String(value).trim()) ? 'split' : 'alternate';
    }
    return String(value);
  }

  /** Objet quelconque {Title: "x", endTime: "..."} -> objet propre avec nos clés. */
  function cleanObject(obj) {
    var out = {};
    if (!obj || typeof obj !== 'object') return out;
    Object.keys(obj).forEach(function (k) {
      var key = normalizeKey(k) || (MINUTE_ALIASES[String(k).toLowerCase()] ? k : null);
      if (!key) return;
      var v = obj[k];
      if (key === 'faq') v = faqFromJson(v);          // [{question, reponse}] -> texte "? q\nr"
      if (key === 'hide' && Array.isArray(v)) v = v.join(',');
      if (Array.isArray(v)) v = v.join('\n');         // consignes en tableau de lignes -> texte
      if (v === null || v === undefined) return;
      var pair = normalizePair(k, v);
      if (pair) out[pair[0]] = pair[1];
    });
    return out;
  }

  /** Clés d'un objet JSON qui ne correspondent à aucun paramètre (elles seront ignorées). */
  function unknownKeys(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return [];
    return Object.keys(obj).filter(function (k) {
      return !normalizeKey(k) && !MINUTE_ALIASES[String(k).toLowerCase()];
    });
  }

  /**
   * Deux valeurs d'un paramètre sont-elles « les mêmes » ?
   * Pour les textes (consignes, FAQ), on ignore les différences invisibles :
   * espaces en fin de ligne, lignes vides en plus, retours à la ligne Windows.
   * Sans ça, un texte copié dans le pad puis relu paraissait « différent » de l'original.
   */
  function canonText(v) {
    return String(v === undefined || v === null ? '' : v).replace(/\r\n?/g, '\n')
      .split('\n').map(function (l) { return l.replace(/\s+$/, ''); })
      .join('\n').replace(/\n{2,}/g, '\n').trim();
  }
  function sameValue(key, a, b) {
    if (key === 'faq') return JSON.stringify(faqToJson(a)) === JSON.stringify(faqToJson(b));
    if (key === 'consignes') return canonText(a) === canonText(b);
    return String(a) === String(b);
  }

  /** "?title=Examen&end=11:30" -> {title: "Examen", end: "11:30"} */
  function fromQuery(search) {
    var out = {};
    var params = new URLSearchParams(search || '');
    params.forEach(function (value, name) {
      var pair = normalizePair(name, value);
      if (pair) out[pair[0]] = pair[1];
    });
    return out;
  }

  /**
   * Transforme le texte d'une config distante en objet.
   */
  /*
   * ---------- Format JSON (format conseillé) ----------
   *
   *   {
   *     "title": "Examen de réseaux",
   *     "end": "11:30",
   *     "consignes": [
   *       "- **Éteignez** vos GSM",
   *       "- Calculatrices {rouge|interdites}"
   *     ],
   *     "faq": [
   *       { "question": "Puis-je aller aux toilettes ?", "reponse": "Oui, accompagné d'un surveillant." }
   *     ]
   *   }
   */

  /** FAQ venant d'un JSON -> texte "? question\nréponse" (le format utilisé partout ailleurs). */
  function faqFromJson(v) {
    if (!Array.isArray(v)) return v;
    return v.map(function (it) {
      if (it && typeof it === 'object') {
        var q = it.question || it.q || '';
        var a = it.reponse || it['réponse'] || it.answer || it.r || it.a || '';
        if (Array.isArray(a)) a = a.join('\n');
        return '? ' + String(q).replace(/^\s*\?\s*/, '') + '\n' + a;
      }
      return String(it);
    }).join('\n');
  }

  /** Texte "? question\nréponse" -> [{question, reponse}] (pour fabriquer le JSON). */
  function faqToJson(text) {
    var items = [];
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
      var m = line.match(/^\s*\?\s*(.+)$/);
      if (m) items.push({ question: m[1].trim(), reponse: '' });
      else if (items.length) {
        var it = items[items.length - 1];
        it.reponse += (it.reponse ? '\n' : '') + line;
      }
    });
    items.forEach(function (it) { it.reponse = it.reponse.trim(); });
    return items;
  }

  /**
   * Répare les erreurs fréquentes quand on écrit du JSON à la main (dans un pad, un .txt…) :
   *  - guillemets “ ” au lieu de "        - retour à la ligne à l'intérieur d'un texte
   *  - virgule en trop avant } ou ]       - lignes de commentaire // …
   * On parcourt le texte caractère par caractère en sachant si on est DANS un texte ou pas.
   */
  function repairJson(src) {
    var out = '';
    var inStr = false, closeWith = '', esc = false;
    for (var i = 0; i < src.length; i++) {
      var c = src.charAt(i);
      if (inStr) {
        if (esc) { out += c; esc = false; continue; }
        if (c === '\\') { out += c; esc = true; continue; }
        if (closeWith.indexOf(c) >= 0) { out += '"'; inStr = false; continue; }
        if (c === '"') { out += '\\"'; continue; }        // " dans un texte ouvert par “
        if (c === '\n') { out += '\\n'; continue; }
        if (c === '\r') continue;
        if (c === '\t') { out += '\\t'; continue; }
        out += c;
        continue;
      }
      if (c === '"') { inStr = true; closeWith = '"'; out += '"'; continue; }
      if (c === '\u201C' || c === '\u201D' || c === '\u201E') { inStr = true; closeWith = '\u201D\u201C"'; out += '"'; continue; }
      if (c === '/' && src.charAt(i + 1) === '/') {          // commentaire jusqu'à la fin de la ligne
        while (i < src.length && src.charAt(i) !== '\n') i++;
        out += '\n';
        continue;
      }
      if (c === '}' || c === ']') out = out.replace(/,\s*$/, '');  // virgule en trop
      out += c;
    }
    // Virgule OUBLIÉE en fin de ligne : `"end": "12:30"` puis, ligne suivante, `"title": …`.
    // (Les retours à la ligne qui restent sont forcément HORS des textes : ceux des textes
    //  ont été transformés en \n juste au-dessus.)
    out = out.replace(/("|\d|true|false|null|\}|\])([ \t]*\n\s*)(?=["{\[])/g, '$1,$2');
    return out;
  }

  /** JSON.parse tolérant, avec un message d'erreur compréhensible (numéro de ligne). */
  function parseJson(text) {
    try { return JSON.parse(text); } catch (e) { /* on essaie de réparer */ }
    var fixed = repairJson(text);
    try { return JSON.parse(fixed); } catch (e) {
      var n = 0;
      var pos = /position (\d+)/.exec(e.message);
      var line = /line (\d+)/.exec(e.message);
      if (line) n = +line[1];
      else if (pos) n = fixed.slice(0, +pos[1]).split('\n').length;
      var where = '';
      if (n) {
        var src = (fixed.split('\n')[n - 1] || '').trim();
        if (src.length > 60) src = src.slice(0, 57) + '…';
        where = ' à la ligne ' + n + (src ? ' (« ' + src + ' »)' : '');
      }
      throw new Error('JSON invalide' + where + '. Vérifiez : chaque texte entre guillemets droits " ", ' +
        'une virgule à la fin de chaque ligne sauf la dernière avant } ou ], et le même nombre de { que de }');
    }
  }

  /** Objet -> texte JSON joliment présenté (bouton « Copier au format JSON »). */
  function toJsonText(cfg) {
    var out = {};
    Object.keys(cfg).forEach(function (k) {
      if (k === 'config' || k === 'pad') return;
      if (k === 'logo' && /^data:/i.test(String(cfg[k]))) return;   // image importée : trop lourde
      var v = cfg[k];
      if (k === 'consignes') v = String(v).replace(/\r\n?/g, '\n').split('\n');
      else if (k === 'faq') v = faqToJson(v);
      out[k] = v;
    });
    return JSON.stringify(out, null, 2) + '\n';
  }

  function parseRemote(text) {
    var t = String(text || '').replace(/^﻿/, '').trim();
    if (!t) return {};
    // JSON (format conseillé). Si le JSON est faux : erreur claire (affichée dans le panneau).
    if (t.charAt(0) === '{') return cleanObject(parseJson(t));
    // Sinon : ancien format texte "title: …" / "=== consignes" (toujours accepté).
    var out = {};
    var section = null;
    var buffer = [];
    function flush() {
      if (section) {
        var key = normalizeKey(section);
        if (key) out[key] = coerce(key, buffer.join('\n').replace(/^\n+|\n+$/g, ''));
      }
      buffer = [];
    }
    t.replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
      var sec = line.match(/^\s*={3,}\s*([\w-]+)\s*=*\s*$/);
      if (sec) { flush(); section = sec[1]; return; }
      if (section) { buffer.push(line); return; }
      if (/^\s*(\/\/|;)/.test(line) || !line.trim()) return;   
      line = line.replace(/^\s*[*_]+|[*_]+\s*$/g, '');          
      var kv = line.match(/^\s*([\w-]+)\s*[:=]\s*(.*)$/);
      if (kv) {
        var key = normalizeKey(kv[1]);
        if (key) out[key] = coerce(key, kv[2].trim());
      }
    });
    flush();
    return out;
  }

  /** Objet -> texte au format « pad » (à coller dans un .txt partagé, un pad...). */
  function toPadText(cfg) {
    var lines = [];
    Object.keys(cfg).forEach(function (k) {
      if (k === 'consignes' || k === 'faq' || k === 'config' || k === 'pad') return;
      if (k === 'logo' && /^data:/i.test(String(cfg[k]))) return;
      lines.push(k + ': ' + cfg[k]);
    });
    if (cfg.consignes !== undefined) lines.push('', '=== consignes', cfg.consignes);
    if (cfg.faq !== undefined) lines.push('', '=== faq', cfg.faq);
    return lines.join('\n') + '\n';
  }

  /** Défauts complets pour un mode donné. */
  function defaultsFor(mode) {
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) { out[k] = DEFAULTS[k]; });
    var md = MODE_DEFAULTS[mode] || {};
    Object.keys(md).forEach(function (k) { out[k] = md[k]; });
    return out;
  }

  /**
   * Fusionne les couches : [distante, url, locale] par-dessus les défauts.
   * Le mode est choisi d'abord (car il change les défauts).
   */
  function merge(layers) {
    var mode = DEFAULTS.mode;
    layers.forEach(function (l) { if (l && l.mode) mode = coerce('mode', l.mode); });
    var cfg = defaultsFor(mode);
    layers.forEach(function (l) {
      if (!l) return;
      Object.keys(l).forEach(function (k) { if (k in DEFAULTS) cfg[k] = l[k]; });
    });
    cfg.mode = mode;
    return cfg;
  }

  /** Ne garde que ce qui est différent des valeurs par défaut (liens plus courts). */
  function diffFromDefaults(cfg) {
    var d = defaultsFor(cfg.mode);
    var out = {};
    Object.keys(DEFAULTS).forEach(function (k) {
      if (k === 'mode') { if (cfg.mode !== DEFAULTS.mode) out.mode = cfg.mode; return; }
      if (cfg[k] !== undefined && String(cfg[k]) !== String(d[k])) out[k] = cfg[k];
    });
    return out;
  }

  /** Objet -> "title=...&end=..." */
  function toQuery(obj) {
    var params = new URLSearchParams();
    Object.keys(DEFAULTS).forEach(function (k) {
      if (obj[k] === undefined) return;
      var v = obj[k];
      if (typeof v === 'boolean') v = v ? '1' : '0';
      params.set(k, String(v));
    });
    return params.toString();
  }

  /** Liste "logo, clock" */
  function hiddenSet(hide) {
    var set = {};
    String(hide || '').split(/[\s,;]+/).forEach(function (h) {
      h = h.trim().toLowerCase();
      if (HIDEABLE.indexOf(h) >= 0) set[h] = true;
    });
    return set;
  }

  /**
   * Liens "de partage" -> adresse qui renvoie le CONTENU BRUT du fichier.
   *
   * Un lien de partage (Dropbox, Drive, OneDrive, GitHub...) ouvre une page web
   * d'aperçu, pas le fichier. On le transforme donc en lien de téléchargement
   * direct. Chaque règle : nom du service, test sur l'URL, conversion.
   * Pour ajouter un service : ajouter une règle ici.
   */
  function b64url(s) {
    var b = typeof btoa === 'function' ? btoa(unescape(encodeURIComponent(s)))
      : Buffer.from(s, 'utf8').toString('base64');
    return b.replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-');
  }

  /** Enlève des paramètres d'URL (?dl=0, ?usp=sharing...) sans toucher aux autres. */
  function dropParams(u, names) {
    var parts = u.split('#')[0].split('?');
    if (parts.length < 2) return parts[0];
    var kept = parts[1].split('&').filter(function (p) {
      return p && names.indexOf(p.split('=')[0].toLowerCase()) < 0;
    });
    return parts[0] + (kept.length ? '?' + kept.join('&') : '');
  }

  var REMOTE_RULES = [
    { name: 'Google Docs',
      test: /^https?:\/\/docs\.google\.com\/document\/(?:u\/\d+\/)?d\/([\w-]+)/,
      to: function (m, u) { return /\/export/.test(u) ? u : 'https://docs.google.com/document/d/' + m[1] + '/export?format=txt'; } },
    { name: 'Google Drive',
      test: /^https?:\/\/drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/([\w-]+)|(?:open|uc)\?(?:.*&)?id=([\w-]+))/,
      to: function (m) { return 'https://drive.usercontent.google.com/download?id=' + (m[1] || m[2]) + '&export=download'; } },
    { name: 'Google Drive', test: /^https?:\/\/drive\.usercontent\.google\.com\//, to: null },
    { name: 'Dropbox',
      // www.dropbox.com/scl/fi/...?rlkey=...&dl=0  ->  dl.dropboxusercontent.com/scl/fi/...?rlkey=...
      // (on vise directement le serveur de contenu : la redirection de dl=1 bloque la lecture)
      test: /^https?:\/\/(?:www\.)?dropbox\.com(\/.*)$/,
      to: function (m) { return 'https://dl.dropboxusercontent.com' + dropParams(m[1], ['dl', 'raw', 'st', 'e']); } },
    { name: 'Dropbox', test: /^https?:\/\/dl\.dropboxusercontent\.com\//, to: null },
    { name: 'OneDrive',
      // Lien de partage personnel -> API de partage OneDrive (renvoie le fichier)
      test: /^https?:\/\/(?:1drv\.ms|onedrive\.live\.com)\//,
      to: function (m, u) { return 'https://api.onedrive.com/v1.0/shares/u!' + b64url(u) + '/root/content'; } },
    { name: 'OneDrive / SharePoint',
      test: /^https?:\/\/[\w-]+(?:-my)?\.sharepoint\.com\//,
      to: function (m, u) { return /[?&]download=1/.test(u) ? u : u.split('#')[0] + (u.indexOf('?') >= 0 ? '&' : '?') + 'download=1'; } },
    { name: 'GitHub Gist',
      test: /^https?:\/\/gist\.github\.com\/([\w-]+\/)?([0-9a-f]+)\/?(?:[?#].*)?$/,
      to: function (m) { return 'https://gist.githubusercontent.com/' + (m[1] || 'anonymous/') + m[2] + '/raw'; } },
    { name: 'GitHub',
      test: /^https?:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/(?:blob|raw)\/(.+?)(?:[?#].*)?$/,
      to: function (m) { return 'https://raw.githubusercontent.com/' + m[1] + '/' + m[2] + '/' + m[3]; } },
    { name: 'GitHub', test: /^https?:\/\/(?:raw|gist)\.githubusercontent\.com\//, to: null },
    { name: 'GitLab',
      // gitlab.com, framagit.org, git.esi-bru.be... : ".../-/blob/..." -> ".../-/raw/..."
      test: /^(https?:\/\/[^/]+\/.+?)\/-\/blob\/(.+?)(?:[?#].*)?$/,
      to: function (m) { return m[1] + '/-/raw/' + m[2]; } },
    { name: 'Nextcloud',
      test: /^(https?:\/\/[^?#]+?\/(?:index\.php\/)?s\/[\w]+)\/?(?:[?#].*)?$/,
      to: function (m) { return m[1] + '/download'; } },
    { name: 'Pastebin',
      test: /^https?:\/\/pastebin\.com\/(?!raw\/)(\w+)\/?$/,
      to: function (m) { return 'https://pastebin.com/raw/' + m[1]; } },
    { name: 'Etherpad',
      // Framapad / Etherpad : "https://…/p/nom" (+ ?lang=fr, #…, /timeslider…) -> "/p/nom/export/txt"
      test: /^(https?:\/\/[^?#]*?\/p\/[^/?#]+)/,
      to: function (m, u) { return /\/export\//.test(u) ? u : m[1] + '/export/txt'; } }
  ];

  /** URL collée par l'utilisateur -> { url: adresse à lire, provider: nom du service }. */
  function remoteSource(url) {
    var u = String(url || '').trim();
    if (!u) return { url: '', provider: '' };
    if (!/^[a-z][\w+.-]*:\/\//i.test(u) && /^[\w-]+(\.[\w-]+)+\//.test(u)) u = 'https://' + u; // "dropbox.com/..." sans https
    for (var i = 0; i < REMOTE_RULES.length; i++) {
      var r = REMOTE_RULES[i];
      var m = u.match(r.test);
      if (m) return { url: r.to ? r.to(m, u) : u, provider: r.name };
    }
    return { url: u, provider: '' }; // lien direct (fichier .txt / .json sur un site) : tel quel
  }

  function resolveRemoteUrl(url) { return remoteSource(url).url; }

  /**
   * Champ « Pad » : uniquement Framapad / Etherpad.
   * "https://…/p/nom" (+ ?lang=fr, #…, /timeslider…) -> "https://…/p/nom/export/txt".
   * Renvoie invalid: true si ce n'est pas un lien de pad.
   */
  function padSource(url) {
    var u = String(url || '').trim();
    if (!u) return { url: '', provider: '' };
    if (!/^[a-z][\w+.-]*:\/\//i.test(u) && /^[\w-]+(\.[\w-]+)+\//.test(u)) u = 'https://' + u;
    var m = u.match(/^(https?:\/\/[^?#]*?\/p\/[^/?#]+)/);
    if (!m) return { url: '', provider: '', invalid: true };
    return { url: /\/export\//.test(u) ? u : m[1] + '/export/txt', provider: 'Framapad / Etherpad' };
  }

  /** Petite empreinte d'un texte (sert à nommer la sauvegarde locale propre à un lien). */
  function hash(str) {
    var h = 5381;
    for (var i = 0; i < str.length; i++) h = ((h * 33) ^ str.charCodeAt(i)) >>> 0;
    return h.toString(36);
  }

  /** Clé localStorage des modifs locales : une par lien partagé (et par page). */
  function storageKey(pathname, urlLayer) {
    return 'screen-timer:v1:' + hash(String(pathname) + '?' + toQuery(urlLayer));
  }

  /*
   * ---------- Guide JSON (affiché dans le panneau, section « Comment écrire le JSON ») ----------
   * Une ligne par clé : ce qu'elle fait, et un exemple à recopier tel quel.
   */
  var KEY_DOCS = [
    ['title', 'Titre affiché dans la bannière', '"title": "Examen de réseaux"'],
    ['mnemo', 'Mnémonique du cours (au-dessus du titre)', '"mnemo": "RES5"'],
    ['start', 'Heure de début (HH:MM). Vide = heure d\'ouverture de la page', '"start": "08:00"'],
    ['end', 'Heure de fin (HH:MM)', '"end": "12:30"'],
    ['dur', 'Durée en minutes, utilisée seulement s\'il n\'y a pas de fin', '"dur": 120'],
    ['leave', 'Sortie autorisée : "+30" (30 min après le début), une heure "09:00", ou "" (jamais)', '"leave": "+30"'],
    ['consignes', 'Consignes : une ligne de texte par élément entre [ ]', '"consignes": ["- GSM éteints", "- Pas de calculatrice"]'],
    ['faq', 'FAQ : une question et sa réponse par élément entre [ ]', '"faq": [{"question": "Toilettes ?", "reponse": "Oui, une personne à la fois."}]'],
    ['consignesTime', 'Secondes d\'affichage de chaque page de consignes', '"consignesTime": 20'],
    ['faqTime', 'Secondes d\'affichage de chaque page de FAQ', '"faqTime": 20'],
    ['faqNew', 'Secondes pendant lesquelles une question ajoutée reste en rouge « NOUVEAU » (0 = jamais)', '"faqNew": 60'],
    ['layout', '"alternate" (consignes puis FAQ en plein écran) ou "split" (côte à côte)', '"layout": "alternate"'],
    ['cols', 'Nombre de colonnes (1 ou 2) quand une carte prend toute la largeur', '"cols": 2'],
    ['mode', '"exam" (examen) ou "break" (pause)', '"mode": "exam"'],
    ['sec', 'Afficher les secondes : true (oui) ou false (non), sans guillemets', '"sec": true'],
    ['warn', 'Minutes restantes avant que le chrono devienne orange', '"warn": 15'],
    ['alert', 'Minutes restantes avant que le chrono devienne rouge', '"alert": 5'],
    ['leaveMsg', 'Message affiché quand les étudiants peuvent partir', '"leaveMsg": "Vous êtes libre de partir !"'],
    ['endMsg', 'Message affiché à la fin', '"endMsg": "Épreuve terminée !"'],
    ['accent', 'Couleur principale, en code hexadécimal', '"accent": "#1f8fb0"'],
    ['theme', '"light" (clair), "dark" (sombre) ou "auto"', '"theme": "light"'],
    ['logo', '"esi" (logo de l\'école), "none" (aucun) ou le lien d\'une image', '"logo": "esi"'],
    ['hide', 'Éléments à cacher, séparés par des virgules : ' + HIDEABLE.join(', '), '"hide": "clock,leave"'],
    ['zoom', 'Zoom général (0.5 à 2)', '"zoom": 1'],
    ['tz', 'Zoom du texte des consignes et de la FAQ (0.5 à 2)', '"tz": 1']
  ];

  /** Modèle complet à copier dans un pad, avec les clés les plus utiles. */
  function jsonTemplate() {
    return JSON.stringify({
      title: 'Examen de réseaux',
      mnemo: 'RES5',
      start: '08:00',
      end: '12:30',
      leave: '+30',
      consignes: [
        '- **Éteignez** vos GSM et rangez-les dans votre sac.',
        '- Seuls un stylo et votre carte étudiant sont autorisés.',
        '- Aucune sortie pendant les {rouge|30 premières minutes}.'
      ],
      faq: [
        { question: 'Puis-je aller aux toilettes ?', reponse: 'Oui, **une personne à la fois**, accompagnée d\'un surveillant.' },
        { question: 'J\'ai terminé, que dois-je faire ?', reponse: 'Remettez votre copie au surveillant avant de quitter le local.' }
      ],
      consignesTime: 20,
      faqTime: 20
    }, null, 2) + '\n';
  }

  var api = {
    DEFAULTS: DEFAULTS,
    MODE_DEFAULTS: MODE_DEFAULTS,
    HIDEABLE: HIDEABLE,
    SYNC_GROUPS: SYNC_GROUPS,
    normalizeKey: normalizeKey,
    coerce: coerce,
    cleanObject: cleanObject,
    fromQuery: fromQuery,
    parseRemote: parseRemote,
    toPadText: toPadText,
    defaultsFor: defaultsFor,
    merge: merge,
    diffFromDefaults: diffFromDefaults,
    toQuery: toQuery,
    hiddenSet: hiddenSet,
    resolveRemoteUrl: resolveRemoteUrl,
    remoteSource: remoteSource,
    toJsonText: toJsonText,
    parseJson: parseJson,
    repairJson: repairJson,
    unknownKeys: unknownKeys,
    sameValue: sameValue,
    faqToJson: faqToJson,
    KEY_DOCS: KEY_DOCS,
    jsonTemplate: jsonTemplate,
    padSource: padSource,
    REMOTE_RULES: REMOTE_RULES,
    storageKey: storageKey,
    hash: hash
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TimerConfig = api;
})(this);
