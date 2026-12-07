/*
 * app.js —  relie la configuration, le calcul des
 * heures et l'affichage dans la page.
 *
 * Plan du fichier :
 *   1. État de l'application
 *   2. Sauvegarde locale (localStorage)
 *   3. Calcul de la configuration finale  -> recompute()
 *   4. Affichage "fixe" (titre, logo, consignes...) -> applyStatic()
 *   5. Affichage qui bouge chaque seconde (heures, compte à rebours) -> tick()
 *   6. Ajustement automatique de la taille du texte -> fitAll()
 *   7. FAQ
 *   8. Configuration distante (Dropbox, Drive, pad, JSON...) + synchronisation
 *   9. Panneau de configuration (formulaire)
 *  10. Partage du lien
 *  11. Plein écran, clavier, souris
 *  12. Démarrage
 */
(function () {
  'use strict';

  var T = window.TimerTime;
  var MD = window.TimerMarkdown;
  var C = window.TimerConfig;
  var ASSETS = window.ST_ASSETS || { esiLogo: 'assets/logo-esi.png' };

  var $ = function (id) { return document.getElementById(id); };
  var screenEl = $('screen');
  var form = $('form');

  /*  1. État */
  var state = {
    urlLayer: C.fromQuery(location.search), // ce que contient le lien partagé
    remoteLayer: {},                         // fusion des sources partagées (?config=… et ?pad=…)
    local: {},                               // modifications locales du surveillant
    cfg: null,                               // configuration finale (toutes couches fusionnées)
    loadTime: null,                          // heure d'ouverture de la page (début par défaut)
    storageKey: '',
    faqItems: [],
    consUnits: [],         // consignes découpées en morceaux (une puce, un paragraphe...)
    pages: { consignes: [], faq: [] },   // découpage en pages : [[0,1,2],[3,4]] (numéros des morceaux)
    page: { consignes: 0, faq: 0 },      // page affichée de chaque carte
    section: 'consignes',  // carte affichée en mode "alterner" : 'consignes' ou 'faq'
    paused: false,         // défilement en pause (bouton ⏸ Pause / touche P ou espace)
    rotTimers: {},
    rotSig: '',
    faqNewSig: '',         // pour savoir quand une question cesse d'être "nouvelle"
    startedAt: Date.now(),
    pins: {},              // groupes "OFF" : ne reçoivent plus les mises à jour du lien / pad
    faqSignature: '',
    consignesSource: null,
    lastText: {}
  };
  state.storageKey = C.storageKey(location.pathname, state.urlLayer);

  /* 2. Sauvegarde locale */
  // localStorage peut être bloqué (navigation privée...) : on protège toujours avec try/catch.
  function storageGet(store, key) {
    try { return window[store].getItem(key); } catch (e) { return null; }
  }
  function storageSet(store, key, value) {
    try {
      if (value === null) window[store].removeItem(key);
      else window[store].setItem(key, value);
    } catch (e) { /* stockage indisponible : tant pis, ça marche quand même en mémoire */ }
  }

  function loadLocal() {
    var raw = storageGet('localStorage', state.storageKey);
    if (!raw) return {};
    try { return C.cleanObject(JSON.parse(raw)); } catch (e) { return {}; }
  }
  function saveLocal() {
    var hasData = Object.keys(state.local).length > 0;
    storageSet('localStorage', state.storageKey, hasData ? JSON.stringify(state.local) : null);
  }

  /**
   * Heure d'ouverture de la page. On la garde pour l'onglet (sessionStorage) :
   * un simple F5 ne remet pas le chrono à zéro. Plus vieille que 12 h -> on repart de maintenant.
   */
  function initLoadTime() {
    var key = state.storageKey + ':load';
    var saved = parseInt(storageGet('sessionStorage', key), 10);
    var now = Date.now();
    if (!saved || now - saved > 12 * 3600 * 1000 || saved > now) {
      saved = now;
      storageSet('sessionStorage', key, String(saved));
    }
    state.loadTime = new Date(saved);
  }

  /* 3. Configuration finale */
  /* ---- Mises à jour ON / OFF par groupe (Horaire, Bannière, Consignes, FAQ, Affichage) ---- */
  function loadPins() {
    try { state.pins = JSON.parse(storageGet('localStorage', state.storageKey + ':pins') || '{}') || {}; }
    catch (e) { state.pins = {}; }
  }
  function savePins() {
    var any = Object.keys(state.pins).some(function (g) { return state.pins[g]; });
    storageSet('localStorage', state.storageKey + ':pins', any ? JSON.stringify(state.pins) : null);
  }
  /** Le paramètre `key` appartient-il à un groupe mis sur OFF ? */
  function isPinned(key) {
    return Object.keys(state.pins).some(function (g) {
      return state.pins[g] && (C.SYNC_GROUPS[g] || []).indexOf(key) >= 0;
    });
  }
  /**
   * OFF : on "fige" les valeurs actuelles du groupe sur cet ordinateur (copiées dans les modifs locales).
   * ON  : on retire ces modifs locales -> le groupe suit de nouveau le lien / pad.
   */
  function setPin(group, off) {
    var keys = C.SYNC_GROUPS[group] || [];
    if (off) {
      keys.forEach(function (k) { state.local[k] = state.cfg[k]; });
      state.pins[group] = true;
    } else {
      keys.forEach(function (k) { delete state.local[k]; });
      delete state.pins[group];
    }
    savePins();
    saveLocal();
    recompute();
    toast(off ? 'Mises à jour désactivées pour cette partie : cet ordinateur garde ses valeurs.'
              : 'Cette partie suit de nouveau le lien / pad.');
  }

  /** Configuration "partagée" = tout sauf les modifs locales. */
  function sharedCfg() { return C.merge([state.remoteLayer, state.urlLayer]); }

  /** Recalcule tout après n'importe quel changement. */
  function recompute() {
    pruneLocal();
    state.cfg = C.merge([state.remoteLayer, state.urlLayer, state.local]);
    applyStatic();
    tick();
    fillForm();
    setupRemote();
    scheduleFit();
  }

  /**
   * Une modification locale IDENTIQUE à la version partagée (lien / pad / fichier) ne sert à rien,
   * mais elle empêcherait les FUTURS changements du pad de s'afficher sur ce PC.
   * Cas typique : on règle tout dans le panneau, « Copier au format JSON », on colle dans le pad :
   * dès que le pad est lu, ces valeurs sont identiques -> on les retire, et le pad reprend la main.
   */
  function pruneLocal() {
    var shared = sharedCfg();
    var removed = false;
    Object.keys(state.local).forEach(function (k) {
      if (k === 'pad' || k === 'config') return;           // l'adresse des sources reste locale
      if (isPinned(k)) return;                              // groupe sur OFF : on garde la valeur figée
      if (C.sameValue(k, state.local[k], shared[k])) { delete state.local[k]; removed = true; }
    });
    if (removed) saveLocal();
  }

  /** Retire les modifications locales qui cachent le pad / fichier : le pad reprend la main partout. */
  function followRemote() {
    state.pins = {};
    savePins();
    Object.keys(state.remoteLayer).forEach(function (k) { delete state.local[k]; });
    saveLocal();
    recompute();
    toast('Ce PC suit de nouveau le pad pour tous ses paramètres.');
  }

  /** Change une valeur localement . */
  function setLocal(key, value) {
    var v = C.coerce(key, value);
    var shared = sharedCfg();
    if (C.sameValue(key, v, shared[key]) && !isPinned(key)) delete state.local[key];
    else state.local[key] = v;
    saveLocal();
    recompute();
  }
  function resetLocal(key) {
    if (key) delete state.local[key];
    else {
      // "Annuler toutes mes modifications locales" : on garde l'adresse du pad / fichier
      // (sinon l'écran ne lit plus rien), et tous les groupes repassent sur ON.
      var keep = {};
      ['pad', 'config'].forEach(function (k) { if (k in state.local) keep[k] = state.local[k]; });
      state.local = keep;
      state.pins = {};
      savePins();
    }
    saveLocal();
    recompute();
  }

  function now() {
    return new Date();
  }

  /* 4. Affichage "fixe" */
  function applyStatic() {
    var cfg = state.cfg;
    var root = document.documentElement;
    var hidden = C.hiddenSet(cfg.hide);

    // Thème et couleurs
    var theme = cfg.theme;
    if (theme === 'auto') theme = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    root.setAttribute('data-theme', theme === 'dark' ? 'dark' : 'light');
    var accent = /^#[0-9a-fA-F]{3,8}$/.test(cfg.accent) ? cfg.accent : C.DEFAULTS.accent;
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--zoom', String(clamp(Number(cfg.zoom) || 1, 0.3, 3)));

    // Bannière
    var logoSrc = logoUrl(cfg.logo);
    var logo = $('logo');
    var noLogo = !logoSrc;
    if (!noLogo && logo.getAttribute('src') !== logoSrc) logo.setAttribute('src', logoSrc);
    logo.classList.toggle('off', noLogo || !!hidden.logo || logo.dataset.broken === logoSrc);
    setText($('mnemo'), cfg.mnemo);
    $('mnemo').classList.toggle('off', !cfg.mnemo || !!hidden.mnemo);
    setText($('title'), cfg.title);
    $('title').classList.toggle('off', !cfg.title || !!hidden.title);
    ['clock', 'start', 'end'].forEach(function (p) {
      screenEl.querySelector('[data-part="' + p + '"]').classList.toggle('off', !!hidden[p]);
    });
    document.title = [cfg.mnemo, cfg.title].filter(Boolean).join(' — ') + ' · Screen Timer';

    // Consignes : découpées en "morceaux" (une puce, un paragraphe, un titre...) qui serviront à
    // remplir les pages. On ne les recalcule que si le texte a changé.
    if (cfg.consignes !== state.consignesSource) {
      state.consignesSource = cfg.consignes;
      state.consUnits = consignesUnits(cfg.consignes);
      // Découpage provisoire (une seule page) : le vrai découpage est fait juste après par fitAll().
      state.pages.consignes = [allIndices(state.consUnits.length)];
      resetFlow($('consignes'));
      renderPage('consignes');
    }
    var showConsignes = !hidden.consignes && String(cfg.consignes).trim() !== '';

    // FAQ
    var sig = cfg.faq + '|' + cfg.faqNew;
    if (sig !== state.faqSignature) {
      state.faqSignature = sig;
      state.faqItems = MD.parseFaq(cfg.faq);
      var added = trackNewQuestions();
      state.pages.faq = [allIndices(state.faqItems.length)];
      state.faqNewSig = newQuestionsSig();
      renderPage('faq');
      if (added.length) announceNewQuestion(added[0]);
    }
    var showFaqCard = !hidden.faq && state.faqItems.length > 0;
    var bothVisible = showConsignes && showFaqCard;
    var rotate = bothVisible && cfg.layout !== 'split';

    var consCard = cardEl('consignes');
    consCard.classList.toggle('off', !showConsignes);
    $('faq-card').classList.toggle('off', !showFaqCard);
    $('content').classList.toggle('single', !bothVisible);
    $('content').classList.toggle('rotate', rotate);
    screenEl.classList.toggle('no-content', !showConsignes && !showFaqCard);
    // Deux colonnes seulement quand la carte prend toute la largeur (côte à côte : trop étroit).
    var twoCols = Number(cfg.cols) >= 2 && (rotate || !bothVisible);
    consCard.classList.toggle('cols-2', twoCols);
    $('faq-card').classList.toggle('cols-2', twoCols);
    applyPhase();
    setupRotation();
  }

  /*
   * ---------- Défilement des pages (consignes ET FAQ) ----------
   * Un texte trop long pour l'écran est découpé en pages (voir paginate()).
   *  - Mode « alterner » : consignes page 1, page 2…, puis FAQ page 1, page 2…, puis on recommence.
   *    Chaque page reste affichée consignesTime (consignes) ou faqTime (FAQ) secondes.
   *  - Mode « côte à côte » : chaque carte fait défiler ses propres pages, à son rythme.
   *  - Bouton ⏸ Pause / ▶ Lecture (touche P ou espace) : plus rien ne bouge, l'écran reste sur la page
   *    affichée. ‹ et › (flèches du clavier) changent de page à la main, même en pause.
   * Changer un réglage ne ramène JAMAIS au début : on reste sur la page affichée.
   */
  function cardEl(s) { return s === 'faq' ? $('faq-card') : screenEl.querySelector('.consignes'); }
  function isRotate() { return $('content').classList.contains('rotate'); }
  function visibleSections() {
    return ['consignes', 'faq'].filter(function (s) { return !cardEl(s).classList.contains('off'); });
  }
  function allIndices(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }
  function pageCount(s) { return Math.max(1, state.pages[s].length); }
  function secondsFor(s) {
    var v = Number(state.cfg[s === 'faq' ? 'faqTime' : 'consignesTime']);
    return isFinite(v) && v >= 2 ? v : 20;
  }

  /** Mode alterner : montre la carte de state.section, cache l'autre. */
  function applyPhase() {
    var c = $('content');
    if (!isRotate()) { c.classList.remove('phase-consignes', 'phase-faq'); return; }
    var vis = visibleSections();
    if (vis.indexOf(state.section) < 0) state.section = vis[0] || 'consignes';
    c.classList.toggle('phase-consignes', state.section === 'consignes');
    c.classList.toggle('phase-faq', state.section === 'faq');
  }

  /** (Re)lance les minuteurs de défilement, SANS changer la page affichée. */
  function setupRotation(force) {
    var sig = [isRotate(), state.paused, secondsFor('consignes'), secondsFor('faq'),
      pageCount('consignes'), pageCount('faq'), visibleSections().join()].join('|');
    if (!force && sig === state.rotSig) return;
    state.rotSig = sig;
    Object.keys(state.rotTimers).forEach(function (k) { clearTimeout(state.rotTimers[k]); });
    state.rotTimers = {};
    renderPauseUi();
    if (state.paused) return;
    if (isRotate()) {
      state.rotTimers.main = setTimeout(function () { step(1); }, secondsFor(state.section) * 1000);
    } else {
      visibleSections().forEach(armSection);
    }
  }
  /** Côte à côte : minuteur propre à une carte. */
  function armSection(s) {
    clearTimeout(state.rotTimers[s]);
    if (state.paused || pageCount(s) < 2) return;
    state.rotTimers[s] = setTimeout(function () { turnPage(s, 1); armSection(s); }, secondsFor(s) * 1000);
  }

  /** Page suivante (dir = 1) ou précédente (dir = -1). */
  function step(dir) {
    if (isRotate()) {
      var s = state.section;
      var other = s === 'consignes' ? 'faq' : 'consignes';
      var p = state.page[s] + dir;
      if (p >= pageCount(s)) { state.section = other; state.page[other] = 0; }
      else if (p < 0) { state.section = other; state.page[other] = pageCount(other) - 1; }
      else state.page[s] = p;
      applyPhase();
      renderPage(state.section, true);
    } else {
      visibleSections().forEach(function (s) { if (pageCount(s) > 1) turnPage(s, dir); });
    }
    setupRotation(true);   // la nouvelle page reste affichée sa durée complète
  }
  function turnPage(s, dir) {
    var n = pageCount(s);
    state.page[s] = ((state.page[s] + dir) % n + n) % n;
    renderPage(s, true);
  }

  /** Pause / lecture du défilement (bouton ⏸ / ▶, touche P ou espace). */
  function togglePause() {
    state.paused = !state.paused;
    storageSet('sessionStorage', state.storageKey + ':paused', state.paused ? '1' : null);
    setupRotation(true);
    toast(state.paused ? 'Pause : l\'écran reste sur cette page (▶ pour relancer).' : 'Lecture : les pages défilent de nouveau.');
  }
  function renderPauseUi() {
    document.body.classList.toggle('is-paused', state.paused);
    var label = state.paused ? '▶ Lecture' : '⏸ Pause';
    if ($('btn-pause').textContent !== label) $('btn-pause').textContent = label;
    $('cons-paused').hidden = !state.paused;
    $('faq-paused').hidden = !state.paused;
    Array.prototype.forEach.call(document.querySelectorAll('.pause-btn'), function (b) {
      b.textContent = state.paused ? '▶ Relancer le défilement' : '⏸ Mettre en pause';
    });
  }

  /** Affiche la page courante d'une carte (avec un petit fondu si `animate`). */
  function renderPage(s, animate) {
    var box = s === 'faq' ? $('faq-item') : $('consignes');
    var draw = function () {
      var pages = state.pages[s];
      if (state.page[s] >= pages.length) state.page[s] = 0;
      if (s === 'consignes' && box.classList.contains('flow')) {
        // Texte en colonnes continues : on décale simplement la boîte d'une page.
        box.style.transform = 'translateX(' + (-state.page[s] * (state.consStep || 0)) + 'px)';
        renderNav(s);
        return;
      }
      var idx = pages[state.page[s]] || [];
      var html = s === 'faq' ? pageHtml(idx) : consHtml(idx);
      if (box.innerHTML !== html) box.innerHTML = html;
      renderNav(s);
    };
    if (!animate) { draw(); return; }
    box.classList.add('fading');
    setTimeout(function () { draw(); box.classList.remove('fading'); }, 300);
  }

  function renderNav(s) {
    var n = state.pages[s].length;
    var i = state.page[s] % Math.max(1, n);
    var pre = s === 'faq' ? 'faq' : 'cons';
    setText($(pre + '-counter'), n > 1 ? 'page ' + (i + 1) + '/' + n : '');
    var dots = '';
    for (var k = 0; k < n && n > 1; k++) dots += '<i class="' + (k === i ? 'on' : '') + '"></i>';
    if ($(pre + '-dots').innerHTML !== dots) $(pre + '-dots').innerHTML = dots;
  }

  /* ---- Consignes : découpage en morceaux ---- */
  /**
   * Le texte des consignes est converti en HTML, puis découpé : chaque puce d'une liste est un
   * morceau, chaque paragraphe / titre / encadré aussi. Une page = une suite de morceaux.
   */
  function consignesUnits(text) {
    var tmp = document.createElement('div');
    tmp.innerHTML = MD.render(text);
    var units = [];
    var listId = 0;
    Array.prototype.forEach.call(tmp.children, function (el) {
      var tag = el.tagName.toLowerCase();
      if (tag === 'ul' || tag === 'ol') {
        listId++;
        Array.prototype.forEach.call(el.children, function (li, k) {
          units.push({ list: listId, tag: tag, num: k + 1, html: li.outerHTML });
        });
      } else {
        units.push({ html: el.outerHTML, heading: /^h\d$/.test(tag) });
      }
    });
    return units;
  }
  /** Morceaux -> HTML (les puces voisines d'une même liste sont regroupées ; la numérotation continue). */
  function consHtml(indices) {
    var out = '';
    var open = null;
    indices.forEach(function (i) {
      var u = state.consUnits[i];
      if (!u) return;
      if (open && u.list !== open.list) { out += '</' + open.tag + '>'; open = null; }
      if (u.list && !open) {
        open = u;
        out += '<' + u.tag + (u.tag === 'ol' && u.num > 1 ? ' start="' + u.num + '"' : '') + '>';
      }
      out += u.html;
    });
    if (open) out += '</' + open.tag + '>';
    return out;
  }

  /** Change le texte d'un élément seulement s'il a changé (évite du travail inutile). */
  function setText(el, text) {
    text = text === undefined || text === null ? '' : String(text);
    if (el.textContent !== text) el.textContent = text;
  }

  function clamp(v, min, max) { return Math.min(max, Math.max(min, v)); }

  /* 5. Affichage qui bouge */
  function tick() {
    var cfg = state.cfg;
    var n = now();
    var sched = T.computeSchedule(cfg, n, state.loadTime);
    var st = T.getState(sched, n);
    var hidden = C.hiddenSet(cfg.hide);
    var isBreak = cfg.mode === 'break';

    // Bannière : heures
    setText($('t-clock'), T.formatClock(n, cfg.sec));
    setText($('t-start'), T.formatClock(sched.start));
    setText($('t-end'), T.formatClock(sched.end));
    var leaveTile = screenEl.querySelector('[data-part="leave"]');
    leaveTile.classList.toggle('off', !!hidden.leave || !sched.leave);
    if (sched.leave) setText($('t-leave'), T.formatClock(sched.leave));
    leaveTile.classList.toggle('reached', st.canLeave);

    // Compte à rebours
    var label, count, asText = false;
    if (st.phase === 'before') {
      label = isBreak ? 'La pause commence dans' : "L'épreuve commence dans";
      count = T.formatDuration(st.untilStartMs, cfg.sec || st.untilStartMs < 3600000);
    } else if (st.phase === 'running') {
      label = isBreak ? 'Reprise dans' : 'Temps restant';
      count = T.formatDuration(st.remainingMs, cfg.sec);
    } else {
      label = '';
      count = cfg.endMsg;
      asText = true;
    }
    setText($('count-label'), label);
    setText($('countdown'), count);
    $('countdown').classList.toggle('as-text', asText);
    $('countdown').classList.toggle('long', !asText && count.length > 5);

    // Couleurs selon le temps restant
    var remainMin = st.remainingMs / 60000;
    var cls = {
      'state-before': st.phase === 'before',
      'state-running': st.phase === 'running',
      'state-warn': st.phase === 'running' && remainMin <= Number(cfg.warn) && remainMin > Number(cfg.alert),
      'state-alert': st.phase === 'running' && remainMin <= Number(cfg.alert),
      'state-finished': st.phase === 'finished'
    };
    Object.keys(cls).forEach(function (c) { screenEl.classList.toggle(c, cls[c]); });

    // FAQ : une question cesse d'être "nouvelle" après faqNew secondes -> on redessine
    var ns = newQuestionsSig();
    if (ns !== state.faqNewSig) { state.faqNewSig = ns; renderPage('faq'); scheduleFit(); }
    // Bandeau « Nouvelle question » sur les consignes, quand la FAQ n'est pas à l'écran.
    $('faq-new-notice').hidden = !ns || !isRotate() || state.section === 'faq' || $('faq-card').classList.contains('off');

    // Message à côté du compte à rebours
    var msg = '', free = false;
    if (st.phase === 'before') {
      msg = 'Début à ' + T.formatClock(sched.start);
    } else if (st.phase === 'running') {
      if (st.canLeave) { msg = cfg.leaveMsg; free = true; }
      else if (sched.leave) msg = 'Sortie autorisée à partir de ' + T.formatClock(sched.leave);
      else if (isBreak) msg = 'Reprise à ' + T.formatClock(sched.end);
    }
    var m = $('message');
    setText(m, msg);
    m.classList.toggle('free', free);
    // Bande verte sous la bannière quand les étudiants peuvent partir
    var band = $('free-band');
    if (band.hidden === free) { band.hidden = !free; scheduleFit(); }
    if (free) setText(band, cfg.leaveMsg);
  }

  /*  6. Taille automatique du texte et découpage en pages */
  var fitPending = false;
  function scheduleFit() {
    if (fitPending) return;
    fitPending = true;
    requestAnimationFrame(function () { fitPending = false; fitAll(); });
  }

  function isNarrow() { return window.matchMedia('(max-width: 700px), (max-aspect-ratio: 4/5)').matches; }

  /** Taille de l'unité --u en pixels */
  function unitPx() {
    var z = clamp(Number(state.cfg.zoom) || 1, 0.3, 3);
    return Math.min(screenEl.clientWidth / 100, screenEl.clientHeight * 0.019) * z;
  }

  /** Plus grande taille de texte (≤ maxPx) pour laquelle `el` tient dans sa boîte. */
  function fitOne(el, maxPx) {
    var box = el.parentNode;
    var tz = clamp(Number(state.cfg.tz) || 1, 0.3, 3);
    if (isNarrow()) {
      // Sur GSM la page défile
      el.style.fontSize = (18 * tz) + 'px';
      box.classList.remove('scroll');
      return Infinity;
    }
    var h = box.clientHeight, w = box.clientWidth;
    if (!h || !w || box.offsetParent === null) return Infinity;
    var lo = 6, hi = Math.max(lo, maxPx), best = lo;
    for (var i = 0; i < 14 && hi - lo > 0.5; i++) {
      var mid = (lo + hi) / 2;
      el.style.fontSize = mid + 'px';
      if (el.scrollHeight <= h && el.scrollWidth <= w) { best = mid; lo = mid; } else { hi = mid; }
    }
    el.style.fontSize = (best * tz) + 'px';
    // Zoom > 1 : le texte peut dépasser
    box.classList.toggle('scroll', el.scrollHeight > h + 1);
    return best;
  }

  function fitAll() {
    if (!state.cfg) return;
    screenEl.classList.remove('compact');
    // Texte trop petit (< 1.6 u) : on compacte la bannière et le chrono, puis on recalcule.
    if (fitPass() < 1.6 * unitPx()) {
      screenEl.classList.add('compact');
      fitPass();
    }
    setupRotation();   // le nombre de pages a pu changer
  }

  /**
   * Ajuste les consignes puis la FAQ (taille du texte + découpage en pages).
   * Mode "côte à côte" : la FAQ n'est jamais plus grande que les consignes (équilibre).
   * Mode "alterner" : une seule carte est visible à la fois. On mesure quand même LES DEUX
   * (en affichant l'une puis l'autre, sans que l'écran ait le temps de se redessiner) pour
   * que la bannière et le chrono ne changent pas de taille à chaque bascule.
   */
  function fitPass() {
    var u = unitPx();
    var content = $('content');
    var consMax = (cardEl('consignes').classList.contains('cols-2') ? 2.8 : 3.4) * u;
    // Taille minimale avant de passer à plusieurs pages : grande, mais pas énorme (sinon trop de pages).
    var consReadable = Math.min(0.7 * consMax, 1.8 * u);
    if (!content.classList.contains('rotate')) {
      var a = paginate('consignes', consMax, consReadable);
      return Math.min(a, paginate('faq', isFinite(a) ? Math.min(1.9 * u, a * 1.1) : 1.9 * u));
    }
    content.classList.remove('phase-faq');
    content.classList.add('phase-consignes');
    var c = paginate('consignes', consMax, consReadable);
    content.classList.remove('phase-consignes');
    content.classList.add('phase-faq');
    var f = paginate('faq', 2 * u);
    applyPhase();
    return Math.min(c, f);
  }

  /**
   * Taille du texte et découpage en PAGES d'une carte ('consignes' ou 'faq').
   *  1) Si tout tient sur UNE page avec un texte encore bien lisible (≥ readablePx, par défaut
   *     70 % de la taille confortable maxPx), une seule page.
   *  2) Sinon : taille "lisible" (réduite seulement si UN morceau seul est trop long), puis on
   *     remplit : on ajoute les morceaux un par un ; quand ça déborde, nouvelle page.
   * Renvoie la taille trouvée (sert à décider du mode compact).
   */
  function paginate(s, maxPx, readablePx) {
    var isFaq = s === 'faq';
    var box = isFaq ? $('faq-item') : $('consignes');
    var holder = box.parentNode;
    var render = isFaq ? pageHtml : consHtml;
    var count = isFaq ? state.faqItems.length : state.consUnits.length;
    var tz = clamp(Number(state.cfg.tz) || 1, 0.3, 3);
    var all = allIndices(count);
    if (!count) { state.pages[s] = []; box.innerHTML = ''; renderNav(s); return Infinity; }

    // GSM (la page défile) ou carte invisible : une seule page avec tout.
    if (isNarrow() || !holder.clientHeight || holder.offsetParent === null) {
      if (isNarrow()) resetFlow(box);
      if (isNarrow()) { state.pages[s] = [all]; box.style.fontSize = (18 * tz) + 'px'; }
      if (!state.pages[s].length) state.pages[s] = [all];
      renderPage(s);
      return Infinity;
    }

    var readable = readablePx || 0.7 * maxPx;
    if (!isFaq) return paginateFlow(box, holder, maxPx, readable, tz);
    box.style.height = holder.clientHeight + 'px';   // hauteur fixe : les colonnes se remplissent de haut en bas
    box.innerHTML = render(all);
    var sAll = fitOne(box, maxPx);
    if (sAll >= readable) {
      state.pages[s] = [all];
      state.page[s] = 0;
      if (isFaq) state.faqFocus = null;
      renderPage(s);
      box.style.fontSize = (sAll * tz) + 'px';
      holder.classList.toggle('scroll', box.scrollHeight > holder.clientHeight + 1);
      return sAll;
    }

    var size = readable;
    all.forEach(function (i) {
      box.innerHTML = render([i]);
      size = Math.min(size, fitOne(box, readable));
    });
    box.style.fontSize = (size * tz) + 'px';

    var H = holder.clientHeight, W = holder.clientWidth;
    var pages = [];
    var cur = [];
    all.forEach(function (i) {
      var trial = cur.concat(i);
      box.innerHTML = render(trial);
      if ((box.scrollHeight > H + 1 || box.scrollWidth > W + 1) && cur.length) { pages.push(cur); cur = [i]; }
      else cur = trial;
    });
    if (cur.length) pages.push(cur);
    // Un titre ne reste jamais seul en bas d'une page : il passe sur la page suivante.
    if (!isFaq) {
      for (var p = 0; p < pages.length - 1; p++) {
        var last = pages[p][pages[p].length - 1];
        if (pages[p].length > 1 && state.consUnits[last].heading) pages[p + 1].unshift(pages[p].pop());
      }
    }
    state.pages[s] = pages;
    if (isFaq && state.faqFocus !== null && state.faqFocus !== undefined) {
      var fp = pageOf(state.faqFocus);
      if (fp >= 0) state.page.faq = fp;
      state.faqFocus = null;
    }
    if (state.page[s] >= pages.length) state.page[s] = 0;
    renderPage(s);
    holder.classList.toggle('scroll', box.scrollHeight > H + 1);
    return size;
  }

  /**
   * Consignes : le texte COULE de colonne en colonne, comme dans un journal.
   * La boîte a une hauteur fixe (celle de l'écran) : la colonne 1 se remplit jusqu'en bas, puis la
   * colonne 2, puis le texte continue dans des colonnes "hors écran" à droite. Une page = 2 colonnes
   * (ou 1) ; changer de page = décaler la boîte vers la gauche (translateX). Un paragraphe peut donc
   * continuer d'une colonne / d'une page à l'autre : aucune place perdue.
   *  1) Si tout tient sur une page avec un texte bien lisible (≥ readablePx) : une page, texte le plus grand possible.
   *  2) Sinon : taille lisible, et autant de pages que nécessaire.
   */
  function paginateFlow(box, holder, maxPx, readable, tz) {
    var twoCols = cardEl('consignes').classList.contains('cols-2');
    holder.classList.remove('scroll');
    box.innerHTML = consHtml(allIndices(state.consUnits.length));
    box.style.transform = '';
    var W = box.getBoundingClientRect().width, H = holder.clientHeight;
    var gapEm = twoCols ? 2.4 : 1;
    var cols = twoCols ? 2 : 1;
    var layout = function (px) {
      var gap = gapEm * px;
      box.style.fontSize = px + 'px';
      box.style.height = H + 'px';
      box.style.columnGap = gap + 'px';
      // Nombre de colonnes FIXE (pas une largeur) : pas d'erreur d'arrondi qui ferait passer à 1 colonne.
      box.style.columnWidth = 'auto';
      box.style.columnCount = String(cols);
      var stepPx = W + gap;
      return { gap: gap, step: stepPx, pages: Math.max(1, Math.ceil((box.scrollWidth + gap) / stepPx - 0.02)) };
    };
    box.classList.add('flow');
    // Plus grande taille (≤ maxPx) pour laquelle tout tient sur une page.
    var lo = 6, hi = Math.max(lo, maxPx), best = lo;
    for (var i = 0; i < 14 && hi - lo > 0.5; i++) {
      var mid = (lo + hi) / 2;
      if (layout(mid).pages === 1) { best = mid; lo = mid; } else { hi = mid; }
    }
    var size = best >= readable ? best : readable;
    var res = layout(size * tz);
    state.consStep = res.step;
    state.pages.consignes = [];
    for (var p = 0; p < res.pages; p++) state.pages.consignes.push([p]);
    if (state.page.consignes >= res.pages) state.page.consignes = 0;
    renderPage('consignes');
    return size;
  }
  /** Retour à l'affichage normal (GSM : la page défile). */
  function resetFlow(box) {
    box.classList.remove('flow');
    ['height', 'columnGap', 'columnWidth', 'columnCount', 'transform'].forEach(function (k) { box.style[k] = ''; });
  }

  /* 7. FAQ */
  /*
   * La FAQ est découpée en PAGES (voir paginate()), comme les consignes.
   * Nouvelle question : affichée tout de suite (sauf en pause), en rouge avec « NOUVEAU »
   * pendant faqNew secondes.
   */

  /* ---- Nouvelles questions ---- */
  // Pour chaque question : la date à laquelle cet ordinateur l'a vue pour la première fois.
  // Gardé dans le navigateur : un F5 ne fait pas "redevenir nouvelle" une question.
  function seenKey() { return state.storageKey + ':faqseen'; }
  function loadSeen() {
    if (state.faqSeen) return state.faqSeen;
    try { state.faqSeen = JSON.parse(storageGet('localStorage', seenKey()) || 'null'); } catch (e) { state.faqSeen = null; }
    return state.faqSeen;
  }

  /**
   * On ne signale une question comme nouvelle que si la page "surveille" déjà la FAQ :
   * pas pendant les premières secondes ni avant la première lecture du pad (sinon, au démarrage,
   * toutes les questions du pad seraient "nouvelles").
   */
  function faqWatching() {
    if (Date.now() - state.startedAt < 4000) return false;
    return REMOTE_ORDER.every(function (n) { return !remotes[n].url || remotes[n].fetchedOnce; });
  }

  /** Met à jour la liste des questions vues ; renvoie les questions qui viennent d'apparaître. */
  function trackNewQuestions() {
    var seen = loadSeen();
    var first = !seen;
    seen = seen || {};
    var watching = !first && faqWatching();
    var t = Date.now();
    var kept = {};
    var added = [];
    state.faqItems.forEach(function (it, i) {
      if (it.q in seen) kept[it.q] = seen[it.q];
      else {
        kept[it.q] = watching ? t : 0;              // 0 = déjà là au démarrage : pas "nouvelle"
        if (watching) added.push(i);
      }
    });
    state.faqSeen = kept;
    storageSet('localStorage', seenKey(), JSON.stringify(kept));
    return added;
  }

  function isNewQuestion(it) {
    var secs = Number(state.cfg.faqNew) || 0;
    if (secs <= 0) return false;
    var seen = loadSeen() || {};
    var t = seen[it.q];
    return !!t && Date.now() - t < secs * 1000;
  }

  function newQuestionsSig() {
    return state.faqItems.filter(isNewQuestion).map(function (it) { return it.q; }).join('\n');
  }

  /**
   * Une question vient d'être ajoutée : on montre tout de suite la FAQ, à la bonne page.
   * En pause, l'écran ne bouge pas : seul le bandeau « Nouvelle question » s'affiche.
   */
  function announceNewQuestion(index) {
    if (state.paused) return;
    state.faqFocus = index;                         // paginate() ouvrira la page qui contient cette question
    if ($('content').classList.contains('rotate')) {
      state.section = 'faq';
      applyPhase();
    }
    scheduleFit();
    setupRotation(true);                            // la page reste affichée sa durée complète
  }

  function pageOf(index) {
    var pages = state.pages.faq;
    for (var p = 0; p < pages.length; p++) if (pages[p].indexOf(index) >= 0) return p;
    return -1;
  }

  /* ---- Affichage ---- */
  function faqEntry(it) {
    var isNew = isNewQuestion(it);
    return '<div class="faq-entry' + (isNew ? ' new' : '') + '"><div class="q">' +
      (isNew ? '<span class="badge-new">NOUVEAU</span>' : '') + MD.inline(it.q) +
      '</div><div class="a">' + MD.render(it.a) + '</div></div>';
  }
  function pageHtml(indices) {
    return indices.filter(function (i) { return i < state.faqItems.length; })
      .map(function (i) { return faqEntry(state.faqItems[i]); }).join('');
  }

  /*8. Configuration distante */
  /*
   * ?config=<lien de partage>  (Dropbox, Google Drive/Docs, OneDrive, GitHub, pad...)
   * C.remoteSource() transforme le lien de partage en adresse qui renvoie le texte
   * brut du fichier. La page le télécharge et l'utilise comme couche de configuration,
   * puis le relit toutes les `sync` secondes : si l'enseignant modifie le fichier,
   * tous les écrans se mettent à jour tout seuls.
   */
  /*
   * Deux sources partagées, indépendantes (un cadre chacune dans le panneau) :
   *   - "config" : lien vers un fichier (Dropbox, Google Drive/Docs, OneDrive, GitHub, JSON…)
   *   - "pad"    : lien vers un Framapad / Etherpad
   * Chacune donne une couche ; si les deux définissent le même paramètre, le pad l'emporte.
   * Chaque source est relue toutes les `sync` secondes : si l'enseignant la modifie,
   * tous les écrans se mettent à jour tout seuls.
   */
  var REMOTE_ORDER = ['config', 'pad'];           // ordre d'application (le dernier gagne)
  var REMOTE_KINDS = {
    config: { resolve: C.remoteSource, detect: 'remote-detect', status: 'remote-status', label: 'Fichier' },
    pad: { resolve: C.padSource, detect: 'pad-detect', status: 'pad-status', label: 'Pad' }
  };
  var remotes = {};
  REMOTE_ORDER.forEach(function (name) {
    remotes[name] = { key: null, timer: null, url: '', provider: '', layer: {}, statusKind: '', statusText: '' };
  });

  /** Recalcule state.remoteLayer à partir des deux sources. Renvoie true si ça a changé. */
  function refreshRemoteLayer() {
    var out = {};
    REMOTE_ORDER.forEach(function (name) {
      var l = remotes[name].layer;
      Object.keys(l).forEach(function (k) { out[k] = l[k]; });
    });
    if (JSON.stringify(out) === JSON.stringify(state.remoteLayer)) return false;
    state.remoteLayer = out;
    return true;
  }

  /** Sous chaque champ : quel service a été reconnu, et quelle adresse est réellement lue. */
  function showDetected(name, src, raw) {
    var el = $(REMOTE_KINDS[name].detect);
    if (!el) return;
    if (!raw) { el.textContent = ''; return; }
    if (name === 'pad') {
      el.textContent = src.url ? 'Adresse lue : ' + src.url : '';
      return;
    }
    el.textContent = (src.provider ? 'Service reconnu : ' + src.provider + '.' : 'Lien direct (lu tel quel).') +
      (src.url !== raw ? ' Adresse lue : ' + src.url : '') +
      (src.provider === 'Etherpad' ? ' (Conseil : mettez plutôt ce lien dans le cadre « Framapad / Etherpad ».)' : '');
  }

  function setupRemote() {
    var sync = Number(state.cfg.sync) || 0;
    var changed = false;
    REMOTE_ORDER.forEach(function (name) { if (setupOne(name, sync)) changed = true; });
    if (changed && refreshRemoteLayer()) recompute();
  }

  /** (Re)configure une source. Renvoie true si sa couche a changé. */
  function setupOne(name, sync) {
    var R = remotes[name];
    var raw = String(state.cfg[name] || '').trim();
    var src = REMOTE_KINDS[name].resolve(raw);
    showDetected(name, src, raw);
    var key = src.url + '|' + sync + '|' + (src.invalid ? 'x' : '');
    if (key === R.key) return false;
    R.key = key;
    clearInterval(R.timer);
    clearTimeout(R.pending);
    R.timer = null;
    R.url = src.url;
    R.provider = src.provider;
    var had = Object.keys(R.layer).length > 0;

    if (!src.url) {
      if (src.invalid) {
        setRemoteStatus(name, 'error', 'Ce n\'est pas un lien de pad (il doit contenir « /p/nom-du-pad »). ' +
          'Pour Dropbox, Drive, OneDrive, GitHub… utilisez le cadre « Fichier partagé ».');
      } else setRemoteStatus(name, '', '');
      R.layer = {};
      return had;
    }
    // Version en cache (si le réseau ne répond pas au démarrage)
    var cached = storageGet('localStorage', 'screen-timer:remote:' + src.url);
    R.layer = {};
    if (cached) { try { R.layer = JSON.parse(cached) || {}; } catch (e) { R.layer = {}; } }
    // On attend 0,8 s avant de lire : si l'adresse est en train d'être tapée lettre par lettre,
    // on ne lit qu'une fois à la fin (Framapad limite à ~10 lectures par minute et demie).
    setRemoteStatus(name, 'loading', 'Lecture dans un instant…');
    R.fetchedOnce = false;
    R.pending = setTimeout(function () {
      fetchRemote(name);
      if (sync > 0) R.timer = setInterval(function () { fetchRemote(name); }, Math.max(5, sync) * 1000);
    }, 800);
    return had || Object.keys(R.layer).length > 0;
  }

  /*
   * Aide affichée quand le navigateur n'arrive pas à lire le lien
   * (le plus souvent : le service interdit la lecture depuis une autre page = CORS).
   */
  var CORS_HINTS = {
    'Google Drive': 'Google Drive refuse souvent la lecture directe depuis une autre page (CORS). ' +
      'Utilisez plutôt un Google Docs partagé, Dropbox, un Gist GitHub ou un pad',
    'Google Docs': 'le document n\'est pas public ou Google refuse la lecture (CORS). ' +
      'Partagez-le en « Tous les utilisateurs disposant du lien », sinon utilisez Dropbox, un Gist GitHub ou un pad',
    'OneDrive / SharePoint': 'un OneDrive d\'école/entreprise exige souvent d\'être connecté. ' +
      'Créez un lien « Toute personne disposant du lien » ou utilisez un autre service',
    'Pastebin': 'Pastebin interdit la lecture depuis une autre page (CORS) : utilisez plutôt un Gist GitHub',
    'Framapad / Etherpad': 'ce serveur de pad refuse la lecture depuis une autre page (CORS) ou pas de connexion Internet'
  };

  function fetchRemote(name) {
    var R = remotes[name];
    var url = R.url;
    if (!url) return;
    var provider = R.provider;
    var isPad = name === 'pad';
    setRemoteStatus(name, 'loading', isPad ? 'Chargement du pad…' : 'Chargement du fichier partagé…');
    fetch(url, { cache: 'no-store' })
      .then(function (r) {
        if (r.status === 404) {
          throw new Error(isPad ? 'ce pad n\'existe pas (erreur 404) : créez-le d\'abord, puis copiez son adresse exacte'
            : 'fichier introuvable (erreur 404) : vérifiez le lien');
        }
        if (r.status === 401 || r.status === 403) throw new Error('accès refusé (erreur ' + r.status + ') : partagez-le en « toute personne disposant du lien »');
        if (!r.ok) throw new Error('erreur HTTP ' + r.status);
        return r.text();
      })
      .then(function (text) {
        if (url !== R.url) return; // l'URL a changé entre-temps
        var head = String(text).replace(/^﻿/, '').slice(0, 512).trim();
        if (/^PK\u0003\u0004/.test(head) || /^%PDF/.test(head)) {
          throw new Error('le lien pointe vers un document Word / PDF : utilisez un simple fichier texte (.txt) ou JSON');
        }
        if (/^<(!doctype\s+html|html|head|body)\b/i.test(head)) {
          throw new Error('le lien renvoie une page web et pas le contenu : vérifiez qu\'il est partagé en « toute personne disposant du lien »');
        }
        var layer = C.parseRemote(text);
        delete layer.config; // une source partagée ne peut pas pointer vers une autre source
        delete layer.pad;
        var n = Object.keys(layer).length;
        if (JSON.stringify(layer) !== JSON.stringify(R.layer)) {
          // « Forcer les modifications » : un paramètre que l'enseignant vient de CHANGER dans le pad
          // remplace la modification locale de ce PC (sauf partie mise sur OFF = figée volontairement).
          // Au tout premier branchement du pad (rien de connu avant), on ne force rien.
          var prev = R.layer;
          var known = R.fetchedOnce || Object.keys(prev).length > 0;
          var forced = [];
          if (known) {
            Object.keys(layer).forEach(function (k) {
              if (k in prev && C.sameValue(k, prev[k], layer[k])) return;   // pas changé dans le pad
              if (k in state.local && !isPinned(k)) { delete state.local[k]; forced.push(k); }
            });
          }
          R.layer = layer;
          storageSet('localStorage', 'screen-timer:remote:' + url, JSON.stringify(layer));
          if (forced.length) { saveLocal(); toast('Modification du pad appliquée sur ce PC : ' + forced.join(', ')); }
          if (refreshRemoteLayer() || forced.length) recompute();
        }
        R.fetchedOnce = true;
        if (n === 0) {
          setRemoteStatus(name, 'error', (isPad ? 'Pad lu' : 'Fichier lu') + ', mais aucun paramètre reconnu. ' +
            'Vérifiez le JSON : il doit commencer par { et contenir par ex. "title", "consignes" ou "faq".');
        } else {
          var every = Number(state.cfg.sync) > 0 ? ' Relu automatiquement toutes les ' + Math.max(5, Number(state.cfg.sync)) + ' s.' : '';
          // Champs du pad "cachés" par une modification locale sur ce PC : on le dit clairement.
          var hiddenHere = Object.keys(layer).filter(function (k) { return k in state.local && !isPinned(k); });
          setRemoteStatus(name, hiddenHere.length ? 'warn' : 'ok', 'Synchronisé à ' + T.formatClock(new Date(), true) +
            (provider && !isPad ? ' (' + provider + ')' : '') + ' — ' + n + ' paramètre(s) lu(s) : ' + Object.keys(layer).join(', ') + '.' + every +
            (hiddenHere.length ? ' Sur ce PC, votre valeur locale est gardée pour : ' + hiddenHere.join(', ') +
              ' (elle sera remplacée dès que le pad modifie ce champ ; bouton « Suivre le pad » pour le suivre tout de suite).' : ''));
        }
      })
      .catch(function (err) {
        if (url !== R.url) return;
        R.fetchedOnce = true;
        var why = err.message || String(err);
        // "Failed to fetch" (Chrome), "NetworkError…" (Firefox), "Load failed" (Safari) :
        // le site refuse l'accès depuis une autre page (CORS) ou il n'y a pas de réseau.
        if (/failed to fetch|networkerror|load failed/i.test(why)) {
          why = CORS_HINTS[provider] || 'le site refuse la lecture depuis une autre page (CORS) ou pas de connexion Internet';
        }
        setRemoteStatus(name, 'error', 'Impossible de lire ' + (isPad ? 'le pad' : 'le fichier partagé') + ' : ' + why +
          '. La dernière version reçue reste affichée.');
      });
  }

  /** Met à jour la ligne d'état d'une source, et le point de couleur (résumé des deux). */
  function setRemoteStatus(name, kind, text) {
    var R = remotes[name];
    R.statusKind = kind;
    R.statusText = text;
    var line = $(REMOTE_KINDS[name].status);
    line.className = 'status-line ' + kind;
    line.textContent = text;

    var kinds = REMOTE_ORDER.map(function (n) { return remotes[n].statusKind; });
    var summary = kinds.indexOf('error') >= 0 ? 'error' : kinds.indexOf('loading') >= 0 ? 'loading' :
      (kinds.indexOf('ok') >= 0 || kinds.indexOf('warn') >= 0) ? 'ok' : '';
    var titles = REMOTE_ORDER.filter(function (n) { return remotes[n].statusText; })
      .map(function (n) { return REMOTE_KINDS[n].label + ' : ' + remotes[n].statusText; });
    var dot = $('sync-dot');
    dot.className = 'sync-dot ' + summary;
    dot.title = titles.join('\n') || 'Pas de configuration partagée';
  }

  /* 9. Panneau de configuration */
  var SHOW_LABELS = {
    logo: 'Logo', mnemo: 'Mnémonique', title: 'Titre', clock: 'Heure actuelle', start: 'Début',
    end: 'Fin', leave: 'Sortie', consignes: 'Consignes', faq: 'FAQ'
  };

  function buildForm() {
    // Cases à cocher "Éléments affichés" (générées à partir de la liste HIDEABLE)
    var list = $('show-list');
    C.HIDEABLE.forEach(function (part) {
      var l = document.createElement('label');
      l.innerHTML = '<input type="checkbox" data-show="' + part + '"> ' + SHOW_LABELS[part];
      list.appendChild(l);
    });

    // Barre de mise en forme sur les zones de texte
    window.TimerEditor.attach(form.elements.consignes);
    window.TimerEditor.attach(form.elements.faq);

    // Petit bouton ↺ "revenir à la valeur partagée" dans chaque champ
    Array.prototype.forEach.call(form.querySelectorAll('.field[data-key]'), function (field) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'reset-one';
      btn.textContent = '↺';
      btn.title = 'Revenir à la valeur du lien partagé';
      btn.addEventListener('click', function (e) {
        e.preventDefault();
        resetLocal(field.getAttribute('data-key'));
      });
      (field.querySelector(':scope > span') || field).appendChild(btn);
    });

    form.addEventListener('input', onFormInput);
    buildJsonGuide();
  }

  function onFormInput(e) {
    var el = e.target;
    if (el.dataset.pin) { setPin(el.dataset.pin, !el.checked); return; }  // coché = ON = suit le pad
    if (el.dataset.show) {
      // Recalcule la liste hide=... à partir des cases décochées
      var hide = [];
      Array.prototype.forEach.call(form.querySelectorAll('[data-show]'), function (cb) {
        if (!cb.checked) hide.push(cb.dataset.show);
      });
      setLocal('hide', hide.join(','));
      return;
    }
    if (!el.name || !(el.name in C.DEFAULTS)) return;
    var value = el.type === 'checkbox' ? el.checked : el.value;
    if (el.name === 'logo') {
      value = String(value).trim() || 'esi';   // champ vidé = logo ESI
      delete $('logo').dataset.broken;         // nouveau lien : on réessaie
    }
    setLocal(el.name, value);
  }

  /*
   * Logo : cfg.logo peut valoir
   *   "esi"               -> logo ESI intégré (par défaut)
   *   "none" / "aucun"    -> pas de logo
   *   "data:image/…"      -> image importée depuis un fichier (gardée sur CET ordinateur)
   *   un lien https://…   -> image en ligne ; un lien de partage Dropbox / Drive / OneDrive /
   *                          GitHub… est converti en lien direct vers l'image.
   */
  function isDataLogo(v) { return /^data:image\//i.test(String(v || '')); }

  function logoUrl(value) {
    var v = String(value || '').trim();
    if (v === 'esi') return ASSETS.esiLogo;
    if (!v || /^(none|aucun|non|0)$/i.test(v)) return '';
    if (isDataLogo(v)) return v;
    // Google Drive : l'adresse "miniature" s'affiche bien dans une page (le téléchargement direct, pas toujours).
    var drive = v.match(/^https?:\/\/drive\.google\.com\/(?:file\/(?:u\/\d+\/)?d\/([\w-]+)|(?:open|uc)\?(?:.*&)?id=([\w-]+))/);
    if (drive) return 'https://drive.google.com/thumbnail?id=' + (drive[1] || drive[2]) + '&sz=w1000';
    var src = C.remoteSource(v);
    if (src.provider && src.provider !== 'Etherpad' && src.provider !== 'Google Docs') return src.url;
    return src.url || v;
  }

  /** Met à jour le bloc "Logo" du panneau (champ, aperçu, message). */
  function updateLogoField() {
    var v = String(state.cfg.logo || '').trim();
    var src = logoUrl(v);
    var input = form.elements.logo;
    var info = $('logo-info');
    var prev = $('logo-preview');
    var isUrl = !!src && v !== 'esi' && !isDataLogo(v);

    if (input !== document.activeElement) {
      var shown = isUrl ? v : '';
      if (input.value !== shown) input.value = shown;
    }
    input.placeholder = v === 'esi' ? 'Logo ESI (par défaut) — ou collez le lien d\'une image'
      : !src ? 'Aucun logo — ou collez le lien d\'une image'
      : isDataLogo(v) ? 'Image importée depuis un fichier'
      : 'Lien d\'une image (https://…)';

    if (src) { if (prev.getAttribute('src') !== src) prev.setAttribute('src', src); }
    else prev.removeAttribute('src');
    $('logo-drop').classList.toggle('empty', !src);

    var broken = src && $('logo').dataset.broken === src;
    var text = '';
    if (broken) {
      text = '⚠ Impossible d\'afficher cette image : le lien doit être public et pointer vers une image (PNG, JPG, SVG…).';
    } else if (isDataLogo(v)) {
      text = 'Image importée (' + Math.round(v.length * 0.75 / 1024) + ' Ko). Elle est gardée sur cet ordinateur uniquement : ' +
        'elle n\'est pas incluse dans le lien partagé. Pour les autres locaux, utilisez un lien d\'image (Dropbox, Drive, site…).';
    } else if (isUrl && src !== v) {
      var p = C.remoteSource(v).provider || (/drive\.google\.com/.test(v) ? 'Google Drive' : '');
      text = (p ? 'Service reconnu : ' + p + '. ' : '') + 'Image lue depuis : ' + src;
    }
    info.textContent = text;
    info.classList.toggle('error', !!broken);
  }

  /**
   * Importe une image (PNG, JPG…) depuis l'ordinateur.
   * Elle est réduite (800 px max) pour rester légère, puis gardée comme modification locale.
   */
  function importLogo(file) {
    if (!file) return;
    if (!/^image\//.test(file.type)) { toast('Choisissez une image PNG ou JPG.'); return; }
    var reader = new FileReader();
    reader.onerror = function () { toast('Impossible de lire ce fichier.'); };
    reader.onload = function () {
      var img = new Image();
      img.onerror = function () { toast('Cette image est illisible.'); };
      img.onload = function () {
        var w = img.naturalWidth || 800, h = img.naturalHeight || 400;
        var jpeg = /jpe?g/i.test(file.type);
        var data = '';
        [800, 500, 300].some(function (max) {
          var s = Math.min(1, max / Math.max(w, h));
          var c = document.createElement('canvas');
          c.width = Math.max(1, Math.round(w * s));
          c.height = Math.max(1, Math.round(h * s));
          c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
          // JPG -> JPG (plus léger) ; PNG/SVG/WebP -> PNG (garde la transparence)
          data = c.toDataURL(jpeg ? 'image/jpeg' : 'image/png', 0.9);
          return data.length < 600 * 1024;
        });
        delete $('logo').dataset.broken;
        setLocal('logo', data);
        toast('Logo importé : ' + file.name);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  }

  /** Remplit le formulaire avec la configuration actuelle. */
  function fillForm() {
    var cfg = state.cfg;
    Object.keys(C.DEFAULTS).forEach(function (key) {
      var el = form.elements[key];
      if (!el || el === document.activeElement) return; // ne pas déranger la saisie en cours
      if (key === 'logo') return;           // géré par updateLogoField()
      var v = cfg[key];
      if (el.type === 'checkbox') el.checked = !!v;
      else if (el.type === 'time') {
        var m = T.parseHM(v);
        el.value = m === null ? '' : T.formatHM(m);
      } else if (el.type === 'color') el.value = /^#[0-9a-fA-F]{6}$/.test(v) ? v : '#1f8fb0';
      else if (String(el.value) !== String(v)) el.value = v;
    });
    Array.prototype.forEach.call(form.querySelectorAll('output[data-for]'), function (o) {
      o.textContent = Number(cfg[o.dataset.for]).toFixed(2) + '×';
    });
    var hidden = C.hiddenSet(cfg.hide);
    Array.prototype.forEach.call(form.querySelectorAll('[data-show]'), function (cb) {
      cb.checked = !hidden[cb.dataset.show];
    });
    // Marqueurs "modifié localement"
    Array.prototype.forEach.call(form.querySelectorAll('.field[data-key]'), function (field) {
      field.classList.toggle('local', field.getAttribute('data-key') in state.local);
    });
    // Avertissement : une modif locale "cache" la valeur venant du fichier partagé sur CE PC.
    Array.prototype.forEach.call(form.querySelectorAll('[data-pin]'), function (cb) {
      cb.checked = !state.pins[cb.dataset.pin];
    });
    var shadowed = Object.keys(state.local).filter(function (k) { return k in state.remoteLayer && !isPinned(k); });
    var sh = $('remote-shadow');
    sh.hidden = shadowed.length === 0;
    $('remote-shadow-text').textContent = shadowed.length
      ? '⚠ Sur cet ordinateur, vos modifications locales remplacent le pad / fichier partagé pour : ' + shadowed.join(', ') +
        '. Les changements faits dans le pad pour ces champs ne s\'affichent donc pas ici.'
      : '';
    var n = Object.keys(state.local).length;
    $('override-count').textContent = n
      ? n + ' valeur(s) modifiée(s) sur cet ordinateur : ' + Object.keys(state.local).join(', ')
      : 'Aucune modification locale : l\'affichage correspond exactement au lien partagé.';
    updateLogoField();
    updateShare();
  }

  /* 10. Partage */
  function pageBaseUrl() { return location.href.split('#')[0].split('?')[0]; }

  function shareObject() {
    var includeLocal = $('share-local').checked;
    var cfg = C.merge([state.urlLayer, includeLocal ? state.local : {}]);
    var obj = C.diffFromDefaults(cfg);
    if (isDataLogo(obj.logo)) delete obj.logo; // image importée : trop lourde pour un lien
    return obj;
  }

  function shareUrl() {
    var q = C.toQuery(shareObject());
    return pageBaseUrl() + (q ? '?' + q : '');
  }

  function updateShare() {
    var url = shareUrl();
    $('share-url').value = url;
    var info = url.length + ' caractères.';
    if (location.protocol === 'file:') {
      info += ' ⚠ Page ouverte depuis un fichier local : ce lien ne marche que sur cet ordinateur. ' +
        'Pour partager, utilisez la version hébergée (GitHub/GitLab Pages).';
    } else if (url.length > 6000) {
      info += ' Lien très long : pensez à mettre les consignes dans un fichier partagé — Dropbox, Drive, pad… (section « Configuration partagée »).';
    }
    if ($('share-local').checked && isDataLogo(state.local.logo)) {
      info += ' Le logo importé depuis un fichier n\'est pas dans le lien : pour le partager, utilisez un lien d\'image.';
    }
    $('share-info').textContent = info;
  }

  function copyText(text, okMsg) {
    var done = function () { toast(okMsg); };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else { fallbackCopy(text); done(); }
  }
  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {  }
    document.body.removeChild(ta);
  }

  function exportObject() {
    var obj = C.diffFromDefaults(state.cfg);
    delete obj.config;
    delete obj.pad;
    if (isDataLogo(obj.logo)) delete obj.logo;
    return obj;
  }

  /*
   * ---------- Guide JSON : « Vérifier mon JSON » ----------
   * Lit le texte collé exactement comme le ferait la lecture du pad, et dit en français
   * ce qui est reconnu, ce qui est ignoré (clé mal écrite) et où est l'erreur.
   */
  function checkJson() {
    var text = $('json-check').value.trim();
    var out = $('json-check-result');
    var show = function (kind, msg) { out.className = 'status-line ' + kind; out.textContent = msg; };
    if (!text) { show('error', 'Collez d\'abord votre JSON dans la zone ci-dessus.'); return; }
    if (text.charAt(0) !== '{') { show('error', 'Le JSON doit commencer par { (accolade ouvrante) et finir par }.'); return; }
    var raw;
    try { raw = C.parseJson(text); } catch (e) { show('error', '✘ ' + e.message); return; }
    var repaired = false;
    try { JSON.parse(text); } catch (e) { repaired = true; }
    var layer = C.cleanObject(raw);
    var keys = Object.keys(layer);
    var problems = [];
    var unknown = C.unknownKeys(raw);
    if (unknown.length) problems.push('clé(s) inconnue(s), ignorée(s) : ' + unknown.join(', ') + ' — vérifiez l\'orthographe dans le tableau');
    ['start', 'end'].forEach(function (k) {
      if (layer[k] && T.parseHM(layer[k]) === null) problems.push('« ' + k + ' » : heure non comprise (' + layer[k] + '), écrivez par ex. "08:30"');
    });
    if (raw.faq !== undefined && !Array.isArray(raw.faq) && typeof raw.faq !== 'string') problems.push('« faq » doit être une liste entre [ ]');
    var msg = (keys.length ? '✔ JSON valide : ' + keys.length + ' paramètre(s) reconnu(s) : ' + keys.join(', ') + '.' : 'JSON lisible, mais aucun paramètre reconnu.') +
      (repaired ? ' (Petites erreurs corrigées automatiquement : guillemets “ ”, virgule oubliée ou en trop.)' : '') +
      (problems.length ? ' ⚠ ' + problems.join(' ; ') + '.' : '');
    show(problems.length || !keys.length ? 'warn' : 'ok', msg);
  }

  /** Tableau des clés du guide JSON (généré depuis C.KEY_DOCS : une seule liste à maintenir). */
  function buildJsonGuide() {
    var esc = MD.escapeHtml;
    $('key-table').innerHTML = '<thead><tr><th>Clé</th><th>À quoi ça sert</th><th>Exemple à recopier</th></tr></thead><tbody>' +
      C.KEY_DOCS.map(function (r) {
        return '<tr><td><code>' + esc(r[0]) + '</code></td><td>' + esc(r[1]) + '</td><td><code>' + esc(r[2]) + '</code></td></tr>';
      }).join('') + '</tbody>';
    $('json-example').textContent = C.jsonTemplate();
  }

  var toastTimer = null;
  function toast(text) {
    var t = $('toast');
    t.textContent = text;
    t.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('on'); }, 2600);
  }

  /* 11. Plein écran, clavier, souris */
  function toggleFullscreen() {
    var d = document, el = d.documentElement;
    if (d.fullscreenElement || d.webkitFullscreenElement) {
      (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    } else {
      var req = el.requestFullscreen || el.webkitRequestFullscreen;
      if (req) req.call(el);
      else toast('Plein écran non disponible : utilisez F11.');
    }
  }

  function openDrawer(open) {
    var d = $('drawer');
    if (open === undefined) open = d.hidden;
    d.hidden = !open;
    document.body.classList.toggle('drawer-open', open);
    if (open) updateShare();
    scheduleFit();
  }
  function openHelp(open) {
    $('help').hidden = !open;
  }

  function changeTextZoom(delta) {
    var tz = delta === 0 ? 1 : clamp(Math.round(((Number(state.cfg.tz) || 1) + delta) * 100) / 100, 0.5, 2);
    setLocal('tz', tz);
    toast('Zoom du texte : ' + tz.toFixed(2) + '×');
  }

  var ACTIONS = {
    'config': function () { openDrawer(); },
    'close': function () { openDrawer(false); },
    'help': function () { openHelp(true); },
    'close-help': function () { openHelp(false); },
    'fullscreen': toggleFullscreen,
    'text+': function () { changeTextZoom(0.1); },
    'text-': function () { changeTextZoom(-0.1); },
    'share': function () { copyText(shareUrl(), 'Lien copié ! Collez-le dans un mail aux surveillants.'); },
    'copy-link': function () { copyText(shareUrl(), 'Lien copié !'); },
    'follow-remote': followRemote,
    'pause': togglePause,
    'faq-pause': togglePause,
    'next': function () { step(1); },
    'prev': function () { step(-1); },
    'copy-template': function () { copyText(C.jsonTemplate(), 'Modèle JSON copié : collez-le dans le pad, puis modifiez les textes.'); },
    'check-json': checkJson,
    'copy-json': function () { copyText(C.toJsonText(exportObject()), 'JSON copié : collez-le dans le pad ou le fichier partagé.'); },
    'logo-file': function () { $('logo-file').value = ''; $('logo-file').click(); },
    'logo-esi': function () { setLocal('logo', 'esi'); },
    'logo-none': function () { setLocal('logo', 'none'); },
    'reload-remote': function () {
      var any = REMOTE_ORDER.filter(function (n) { return remotes[n].url; });
      if (any.length) any.forEach(fetchRemote); else toast('Aucun fichier ni pad configuré.');
    },
    'reset-all': function () {
      if (window.confirm('Annuler toutes les modifications faites sur cet ordinateur ?')) resetLocal();
    },
    'start-now': function () {
      var n = now();
      // En mode pause, "Commencer maintenant" = la pause dure "dur" minutes à partir de maintenant.
      if (state.cfg.mode === 'break') {
        if (sharedCfg().end) state.local.end = ''; else delete state.local.end;
      }
      setLocal('start', T.formatClock(n));
      toast('Début fixé à ' + T.formatClock(n));
    },
    'end+5': function () { shiftEnd(5); },
    'end-5': function () { shiftEnd(-5); }
  };

  function shiftEnd(minutes) {
    var sched = T.computeSchedule(state.cfg, now(), state.loadTime);
    var end = new Date(sched.end.getTime() + minutes * 60000);
    setLocal('end', T.formatClock(end));
  }

  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-action]');
    if (btn && ACTIONS[btn.dataset.action]) { e.preventDefault(); ACTIONS[btn.dataset.action](); }
  });
  $('share-local').addEventListener('change', updateShare);
  $('content').addEventListener('click', function (e) {
    if (e.target.closest('a')) return;
    step(1);                                       // clic sur une carte = page suivante
  });
  $('help').addEventListener('click', function (e) { if (e.target === this) openHelp(false); });
  screenEl.addEventListener('dblclick', toggleFullscreen);
  $('logo').addEventListener('error', function () {
    this.dataset.broken = this.getAttribute('src');
    this.classList.add('off');
    if (state.cfg) updateLogoField();
  });
  $('logo-file').addEventListener('change', function () { importLogo(this.files && this.files[0]); });
  (function () {
    var drop = $('logo-drop');
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('drag'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function () { drop.classList.remove('drag'); });
    });
    drop.addEventListener('drop', function (e) {
      e.preventDefault();
      var dt = e.dataTransfer;
      if (dt.files && dt.files[0]) return importLogo(dt.files[0]);
      var link = (dt.getData('text/uri-list') || dt.getData('text/plain') || '').split('\n')[0].trim();
      if (/^https?:\/\//.test(link)) { delete $('logo').dataset.broken; setLocal('logo', link); }
    });
    drop.addEventListener('click', function () { $('logo-file').value = ''; $('logo-file').click(); });
  })();

  document.addEventListener('keydown', function (e) {
    var tag = (e.target.tagName || '').toLowerCase();
    if (e.key === 'Escape') { openHelp(false); openDrawer(false); return; }
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key.toLowerCase()) {
      case 'f': toggleFullscreen(); break;
      case 'c': case 'e': openDrawer(); break;
      case 'h': case '?': openHelp($('help').hidden); break;
      case 'n': case 'arrowright': step(1); break;
      case 'arrowleft': step(-1); break;
      case 'p': case ' ': togglePause(); break;
      case '+': case '=': changeTextZoom(0.1); break;
      case '-': case '_': changeTextZoom(-0.1); break;
      case '0': changeTextZoom(0); break;
      default: return;
    }
    e.preventDefault();
  });

  // Les boutons n'apparaissent que quand on bouge la souris (écran propre pendant l'examen).
  var idleTimer = null;
  function wake() {
    document.body.classList.add('show-controls');
    document.body.classList.remove('idle');
    clearTimeout(idleTimer);
    idleTimer = setTimeout(function () {
      if (document.querySelector('.controls:hover')) return wake();
      document.body.classList.remove('show-controls');
      if ($('drawer').hidden && $('help').hidden) document.body.classList.add('idle');
    }, 2500);
  }
  ['mousemove', 'touchstart', 'keydown'].forEach(function (ev) {
    document.addEventListener(ev, wake, { passive: true });
  });

  // Empêche l'écran de se mettre en veille pendant l'examen (si le navigateur le permet).
  var wakeLock = null;
  function requestWakeLock() {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    navigator.wakeLock.request('screen').then(function (l) { wakeLock = l; }).catch(function () { /* pas grave */ });
  }
  document.addEventListener('visibilitychange', requestWakeLock);

  // Un autre onglet du même PC modifie les réglages locaux -> on suit.
  window.addEventListener('storage', function (e) {
    if (e.key === state.storageKey || e.key === state.storageKey + ':pins') { state.local = loadLocal(); loadPins(); recompute(); }
  });

  // Toute modification de taille (fenêtre, plein écran, panneau) -> on réajuste le texte.
  if (window.ResizeObserver) new ResizeObserver(scheduleFit).observe($('content'));
  window.addEventListener('resize', scheduleFit);
  if (window.matchMedia) {
    var mq = matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) mq.addEventListener('change', function () { if (state.cfg.theme === 'auto') applyStatic(); });
  }

  /* 12. Démarrage */
  initLoadTime();
  state.paused = storageGet('sessionStorage', state.storageKey + ':paused') === '1';
  state.local = loadLocal();
  loadPins();
  buildForm();
  recompute();
  setInterval(tick, 250);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(scheduleFit);
  requestWakeLock();
  wake();
  if (!location.search && !Object.keys(state.local).length) {
    setTimeout(function () { toast('Appuyez sur C (ou le bouton ⚙) pour configurer l\'affichage.'); }, 600);
  }

  // Accès depuis la console du navigateur (pratique pour déboguer)
  window.ScreenTimer = { state: state, remotes: remotes, recompute: recompute, fitAll: fitAll };
})();
