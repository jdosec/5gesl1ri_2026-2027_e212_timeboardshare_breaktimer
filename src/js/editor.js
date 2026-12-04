/*
 * editor.js — Barre d'outils de mise en forme (gras, souligné, couleurs...).
 *
 * Principe très simple : le texte reste dans une <textarea> (du markdown).
 * Chaque bouton ENTOURE la sélection avec les bons symboles :
 *   sélection "GSM" + bouton Gras  ->  "**GSM**"
 * Si rien n'est sélectionné, on insère un texte d'exemple déjà sélectionné.
 * Ça marche donc aussi pour mettre en forme du texte déjà écrit.
 *
 * Raccourcis : Ctrl+B (gras), Ctrl+I (italique), Ctrl+U (souligné).
 * Taille : liste déroulante comme dans Word (8, 10, 12, 14…). 12 = taille normale.
 */
(function (root) {
  'use strict';

  // Chaque bouton : [texte du bouton, info-bulle, action]
  //  wrap:   entoure la sélection  (avant, après)
  //  prefix: ajoute un préfixe au début de chaque ligne sélectionnée
  var BUTTONS = [
    { label: '<b>G</b>', title: 'Gras (Ctrl+B)', wrap: ['**', '**'] },
    { label: '<i>I</i>', title: 'Italique (Ctrl+I)', wrap: ['*', '*'] },
    { label: '<u>S</u>', title: 'Souligné (Ctrl+U)', wrap: ['__', '__'] },
    { label: '<s>B</s>', title: 'Barré', wrap: ['~~', '~~'] },
    { label: '<mark>Sur</mark>', title: 'Surligné', wrap: ['==', '=='] },
    { sep: true },
    { color: 'rouge' }, { color: 'orange' }, { color: 'vert' }, { color: 'bleu' }, { color: 'violet' },
    { label: '🎨', title: 'Autre couleur…', custom: true },
    { sep: true },
    { size: true },
    { sep: true },
    { label: 'T', title: 'Titre', prefix: '# ' },
    { label: '•', title: 'Liste à puces', prefix: '- ' },
    { label: '1.', title: 'Liste numérotée', prefix: '1. ' },
    { label: '❝', title: 'Encadré important', prefix: '> ' },
    { sep: true },
    { label: '⌫', title: 'Enlever la mise en forme de la sélection', clear: true }
  ];

  /** Remplace la sélection de la textarea et déclenche l'événement "input". */
  function replaceSelection(ta, text, selectFrom, selectTo) {
    ta.focus();
    var start = ta.selectionStart;
    ta.setRangeText(text, start, ta.selectionEnd, 'end');
    if (selectFrom !== undefined) ta.setSelectionRange(start + selectFrom, start + selectTo);
    ta.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function wrap(ta, before, after) {
    var sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    // Si la sélection est déjà entourée de ces symboles : on les enlève (bouton = interrupteur).
    if (sel.length > before.length + after.length && sel.indexOf(before) === 0 &&
        sel.slice(-after.length) === after) {
      var inner = sel.slice(before.length, sel.length - after.length);
      replaceSelection(ta, inner, 0, inner.length);
      return;
    }
    var content = sel || 'texte';
    replaceSelection(ta, before + content + after, before.length, before.length + content.length);
  }

  function prefixLines(ta, prefix) {
    var v = ta.value;
    // On étend la sélection aux lignes entières.
    var start = v.lastIndexOf('\n', ta.selectionStart - 1) + 1;
    var end = v.indexOf('\n', ta.selectionEnd);
    if (end < 0) end = v.length;
    ta.setSelectionRange(start, end);
    var lines = v.slice(start, end).split('\n');
    var all = lines.every(function (l) { return l.indexOf(prefix) === 0; });
    var out = lines.map(function (l) {
      if (all) return l.slice(prefix.length);                      // déjà préfixé -> on enlève
      return prefix + l.replace(/^(#+\s|[-*•]\s|\d+[.)]\s|>\s?)/, ''); // sinon on remplace
    }).join('\n');
    replaceSelection(ta, out, 0, out.length);
  }

  /** Applique une taille ; si la sélection a déjà une taille {NN|...}, on la remplace. */
  function setSize(ta, n) {
    var sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    var m = sel.match(/^\{\d{1,2}(?:[.,]5)?\|([\s\S]*)\}$/);
    if (m) sel = m[1];
    if (String(n) === String(root.TimerMarkdown.BASE_SIZE)) {   // 12 = normal : on enlève juste la taille
      replaceSelection(ta, sel, 0, sel.length);
      return;
    }
    var content = sel || 'texte';
    var before = '{' + n + '|';
    replaceSelection(ta, before + content + '}', before.length, before.length + content.length);
  }

  function clearFormat(ta) {
    var sel = ta.value.slice(ta.selectionStart, ta.selectionEnd);
    if (!sel) return;
    var out = sel;
    for (var i = 0; i < 3; i++) out = out.replace(/\{\s*(#[0-9a-fA-F]{3,8}|[a-zA-Z]+|\d{1,2}(?:[.,]5)?)\s*\|([^{}]*)\}/g, '$2');
    out = out.replace(/\*\*|__|~~|==|\*/g, '');
    replaceSelection(ta, out, 0, out.length);
  }

  /** Construit la barre d'outils au-dessus de la textarea donnée. */
  function attach(ta) {
    var bar = document.createElement('div');
    bar.className = 'md-toolbar';
    bar.setAttribute('role', 'toolbar');

    var picker = document.createElement('input');
    picker.type = 'color';
    picker.value = '#e11d48';
    picker.className = 'md-color-picker';
    picker.addEventListener('change', function () { wrap(ta, '{' + picker.value + '|', '}'); });

    BUTTONS.forEach(function (b) {
      if (b.size) {
        // Liste des tailles : sélectionner du texte, puis choisir 16 -> "{16|texte}"
        var sel = document.createElement('select');
        sel.className = 'md-size';
        sel.title = 'Taille du texte sélectionné (12 = normal)';
        sel.setAttribute('aria-label', sel.title);
        var first = document.createElement('option');
        first.value = '';
        first.textContent = 'Taille';
        sel.appendChild(first);
        root.TimerMarkdown.SIZE_LIST.forEach(function (n) {
          var o = document.createElement('option');
          o.value = String(n);
          o.textContent = n === root.TimerMarkdown.BASE_SIZE ? n + ' (normal)' : String(n);
          sel.appendChild(o);
        });
        // On mémorise la sélection avant que la liste prenne le focus.
        var saved = null;
        sel.addEventListener('mousedown', function () { saved = [ta.selectionStart, ta.selectionEnd]; });
        sel.addEventListener('focus', function () { if (!saved) saved = [ta.selectionStart, ta.selectionEnd]; });
        sel.addEventListener('change', function () {
          var n = sel.value;
          sel.value = '';
          if (!n) return;
          if (saved) ta.setSelectionRange(saved[0], saved[1]);
          saved = null;
          setSize(ta, n);
        });
        bar.appendChild(sel);
        return;
      }
      if (b.sep) {
        var s = document.createElement('span');
        s.className = 'md-sep';
        bar.appendChild(s);
        return;
      }
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'md-btn';
      // mousedown + preventDefault : la textarea garde sa sélection quand on clique.
      btn.addEventListener('mousedown', function (e) { e.preventDefault(); });
      if (b.color) {
        btn.title = 'Couleur : ' + b.color;
        btn.className += ' md-swatch';
        btn.style.background = root.TimerMarkdown.COLORS[b.color];
        btn.setAttribute('aria-label', btn.title);
        btn.addEventListener('click', function () { wrap(ta, '{' + b.color + '|', '}'); });
      } else {
        btn.innerHTML = b.label;
        btn.title = b.title;
        btn.setAttribute('aria-label', b.title);
        btn.addEventListener('click', function () {
          if (b.wrap) wrap(ta, b.wrap[0], b.wrap[1]);
          else if (b.prefix) prefixLines(ta, b.prefix);
          else if (b.clear) clearFormat(ta);
          else if (b.custom) picker.click();
        });
      }
      bar.appendChild(btn);
    });
    bar.appendChild(picker);
    ta.parentNode.insertBefore(bar, ta);

    ta.addEventListener('keydown', function (e) {
      if (!(e.ctrlKey || e.metaKey)) return;
      var k = e.key.toLowerCase();
      if (k === 'b') { e.preventDefault(); wrap(ta, '**', '**'); }
      else if (k === 'i') { e.preventDefault(); wrap(ta, '*', '*'); }
      else if (k === 'u') { e.preventDefault(); wrap(ta, '__', '__'); }
    });
  }

  root.TimerEditor = { attach: attach };
})(this);
