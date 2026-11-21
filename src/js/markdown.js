/*
 * markdown.js — Mini convertisseur "Markdown enrichi" -> HTML.
 *
 * Pourquoi pas une librairie ? Parce qu'on veut pouvoir l'expliquer ligne
 * par ligne, et parce que la page doit rester autonome (un seul fichier).
 *
 * SÉCURITÉ : le texte vient de l'URL (n'importe qui peut fabriquer un lien).
 * On commence donc TOUJOURS par échapper le HTML (< devient &lt; ...) :
 * impossible d'injecter du <script>. Ensuite seulement on ajoute NOS balises.
 *
 * Syntaxe supportée (voir aussi docs/utilisateur.md) :
 *   **gras**   *italique*   __souligné__   ~~barré~~   ==surligné==   `code`
 *   {rouge|texte en rouge}   {#0a7|couleur hexadécimale}   {16|taille 16}  (12 = taille normale)
 *   [lien](https://...)
 *   # Titre   ## Sous-titre
 *   - liste à puces        1. liste numérotée
 *   > encadré important    ---  ligne de séparation
 */
(function (root) {
  'use strict';

  // Noms de couleurs utilisables dans {couleur|texte}. Les valeurs sont des
  // variables CSS définies dans style.css (elles s'adaptent au thème sombre).
  var COLORS = {
    rouge: 'var(--c-red)', red: 'var(--c-red)',
    orange: 'var(--c-orange)',
    vert: 'var(--c-green)', green: 'var(--c-green)',
    bleu: 'var(--c-blue)', blue: 'var(--c-blue)',
    violet: 'var(--c-purple)', purple: 'var(--c-purple)',
    gris: 'var(--c-gray)', gray: 'var(--c-gray)'
  };
  var SIZES = { grand: 'md-big', big: 'md-big', petit: 'md-small', small: 'md-small' }; // anciens noms, toujours acceptés

  // Tailles "comme dans Word" : {16|texte}. Le texte s'ajuste automatiquement à l'écran,
  // donc la taille est RELATIVE : 12 = taille normale, 24 = deux fois plus grand, 9 = 3/4.
  var BASE_SIZE = 12;
  var SIZE_LIST = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 72];

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /** Mise en forme À L'INTÉRIEUR d'une ligne (gras, couleurs, liens...). */
  function inline(text) {
    var s = escapeHtml(text);

    // 1) Le code `...` est mis de côté pour ne pas être transformé.
    var codes = [];
    s = s.replace(/`([^`]+)`/g, function (_, c) {
      codes.push(c);
      return '\u0000' + (codes.length - 1) + '\u0000';
    });

    // 2) Couleurs et tailles : {rouge|texte}, {#e11|texte}, {16|texte}
    //    (répété pour permettre {grand|{rouge|texte}})
    for (var i = 0; i < 3; i++) {
      s = s.replace(/\{\s*(#[0-9a-fA-F]{3,8}|[a-zA-Z]+|\d{1,2}(?:[.,]5)?)\s*\|([^{}]*)\}/g, function (all, key, content) {
        var k = key.toLowerCase();
        if (/^\d/.test(k)) {
          var n = Math.min(96, Math.max(4, parseFloat(k.replace(',', '.'))));
          return '<span style="font-size:' + (n / BASE_SIZE).toFixed(3) + 'em">' + content + '</span>';
        }
        if (SIZES[k]) return '<span class="' + SIZES[k] + '">' + content + '</span>';
        if (COLORS[k]) return '<span style="color:' + COLORS[k] + '">' + content + '</span>';
        if (key.charAt(0) === '#') return '<span style="color:' + key + '">' + content + '</span>';
        return all; // nom inconnu : on laisse le texte tel quel
      });
    }

    // 3) Styles de texte. L'ordre compte : ** avant *, __ avant _.
    s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__(.+?)__/g, '<u>$1</u>');
    s = s.replace(/~~(.+?)~~/g, '<s>$1</s>');
    s = s.replace(/==(.+?)==/g, '<mark>$1</mark>');
    s = s.replace(/(^|[^*])\*(?!\s)(.+?)\*(?!\*)/g, '$1<em>$2</em>');

    // 4) Liens : seulement http(s) et mailto (pas de javascript:...)
    s = s.replace(/\[([^\]]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g,
      '<a href="$2" target="_blank" rel="noopener">$1</a>');

    // 5) On remet le code mis de côté.
    s = s.replace(/\u0000(\d+)\u0000/g, function (_, n) { return '<code>' + codes[+n] + '</code>'; });
    return s;
  }

  /** Conversion complète, bloc par bloc (titres, listes, paragraphes...). */
  function render(md) {
    var lines = String(md || '').replace(/\r\n?/g, '\n').split('\n');
    var html = [];
    var list = null;      // 'ul' ou 'ol' si on est dans une liste
    var para = [];        // lignes du paragraphe en cours
    var quote = [];       // lignes de l'encadré en cours

    function closePara() {
      if (para.length) { html.push('<p>' + para.join('<br>') + '</p>'); para = []; }
    }
    function closeList() {
      if (list) { html.push('</' + list + '>'); list = null; }
    }
    function closeQuote() {
      if (quote.length) { html.push('<blockquote>' + quote.join('<br>') + '</blockquote>'); quote = []; }
    }
    function closeAll() { closePara(); closeList(); closeQuote(); }

    lines.forEach(function (raw) {
      var line = raw.replace(/\s+$/, '');
      var m;

      if (!line.trim()) { closeAll(); return; }

      if ((m = line.match(/^(#{1,3})\s+(.*)$/))) {
        closeAll();
        var level = m[1].length + 2; // # -> h3, ## -> h4, ### -> h5 (le h1/h2 sont pris par la page)
        html.push('<h' + level + '>' + inline(m[2]) + '</h' + level + '>');
        return;
      }
      if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) { closeAll(); html.push('<hr>'); return; }

      if ((m = line.match(/^\s*>\s?(.*)$/))) {
        closePara(); closeList();
        quote.push(inline(m[1]));
        return;
      }
      if ((m = line.match(/^\s*[-*•]\s+(.*)$/))) {
        closePara(); closeQuote();
        if (list !== 'ul') { closeList(); html.push('<ul>'); list = 'ul'; }
        html.push('<li>' + inline(m[1]) + '</li>');
        return;
      }
      if ((m = line.match(/^\s*\d+[.)]\s+(.*)$/))) {
        closePara(); closeQuote();
        if (list !== 'ol') { closeList(); html.push('<ol>'); list = 'ol'; }
        html.push('<li>' + inline(m[1]) + '</li>');
        return;
      }
      closeList(); closeQuote();
      para.push(inline(line));
    });
    closeAll();
    return html.join('\n');
  }

  /**
   * FAQ : chaque question commence par "?" ; les lignes suivantes = réponse.
   *   ? Puis-je aller aux toilettes ?
   *   Oui, accompagné d'un surveillant.
   * Renvoie [{q: "...", a: "..."}] (texte markdown, pas encore converti).
   */
  function parseFaq(text) {
    var items = [];
    var cur = null;
    String(text || '').replace(/\r\n?/g, '\n').split('\n').forEach(function (line) {
      var m = line.match(/^\s*\?\s*(.+)$/);
      if (m) {
        cur = { q: m[1].trim(), a: '' };
        items.push(cur);
      } else if (cur) {
        cur.a += (cur.a ? '\n' : '') + line;
      }
    });
    items.forEach(function (it) { it.a = it.a.trim(); });
    return items;
  }

  var api = { render: render, inline: inline, escapeHtml: escapeHtml, parseFaq: parseFaq, COLORS: COLORS,
    BASE_SIZE: BASE_SIZE, SIZE_LIST: SIZE_LIST };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TimerMarkdown = api;
})(this);
