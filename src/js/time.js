/*
 * time.js — Tout ce qui concerne le calcul des heures.
 *
 * Ce fichier ne touche PAS à la page (pas de DOM) : il reçoit des valeurs,
 * il renvoie des valeurs. C'est pour ça qu'on peut le tester avec Node
 * (voir tests/time.test.js).
 *
 * Vocabulaire :
 *  - "HH:MM"      : une heure écrite comme sur une horloge, ex. "08:30"
 *  - minutes      : nombre de minutes depuis minuit, ex. 08:30 -> 510
 *  - Date         : objet Date JavaScript (date + heure précise)
 */
(function (root) {
  'use strict';

  var MINUTE = 60 * 1000;          // 1 minute en millisecondes
  var DAY = 24 * 60 * MINUTE;      // 1 jour en millisecondes

  /**
   * Transforme "8:30", "08:30", "08h30" ou "0830" en minutes depuis minuit.
   * Renvoie null si le texte n'est pas une heure valide.
   */
  function parseHM(text) {
    if (text === null || text === undefined) return null;
    var s = String(text).trim().toLowerCase();
    var m = s.match(/^(\d{1,2})\s*[:h.]\s*(\d{2})$/) || s.match(/^(\d{2})(\d{2})$/) || s.match(/^(\d{1,2})\s*h$/);
    if (!m) return null;
    var h = parseInt(m[1], 10);
    var min = m[2] !== undefined ? parseInt(m[2], 10) : 0;
    if (h > 23 || min > 59) return null;
    return h * 60 + min;
  }

  /** 510 -> "08:30" */
  function formatHM(minutes) {
    var m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    return pad(Math.floor(m / 60)) + ':' + pad(m % 60);
  }

  /** Date -> "08:30" (ou "08:30:15" si withSeconds) */
  function formatClock(date, withSeconds) {
    var s = pad(date.getHours()) + ':' + pad(date.getMinutes());
    return withSeconds ? s + ':' + pad(date.getSeconds()) : s;
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  /** Date du jour de `ref` à l'heure donnée (en minutes depuis minuit). */
  function atMinutes(ref, minutes) {
    var d = new Date(ref.getTime());
    d.setHours(0, 0, 0, 0);
    return new Date(d.getTime() + minutes * MINUTE);
  }

  /**
   * Calcule les 3 moments importants : début, fin et sortie autorisée.
   *
   * cfg.start : "HH:MM" ou vide (vide = heure d'ouverture de la page, fournie dans loadTime)
   * cfg.end   : "HH:MM" ou vide (vide = début + cfg.dur minutes)
   * cfg.dur   : durée en minutes (utilisée seulement si end est vide)
   * cfg.leave : "+30" (30 min après le début), "HH:MM", ou vide/"non" (pas de message)
   *
   * `now` sert à savoir "quel jour" on est. `loadTime` = heure d'ouverture de la page.
   */
  function computeSchedule(cfg, now, loadTime) {
    var startMin = parseHM(cfg.start);
    var start;
    if (startMin === null) {
      // Pas d'heure de début : on prend l'heure d'ouverture de la page (arrondie à la minute).
      start = new Date(loadTime.getTime());
      start.setSeconds(0, 0);
    } else {
      start = atMinutes(now, startMin);
      // Autour de minuit : "23:00" vu à 00:30 = hier ; "00:15" vu à 23:50 = demain.
      if (start.getTime() - now.getTime() > DAY / 2) start = new Date(start.getTime() - DAY);
      else if (now.getTime() - start.getTime() > DAY / 2) start = new Date(start.getTime() + DAY);
    }

    var endMin = parseHM(cfg.end);
    var end;
    if (endMin === null) {
      var dur = Number(cfg.dur);
      if (!isFinite(dur) || dur <= 0) dur = 120;
      end = new Date(start.getTime() + dur * MINUTE);
    } else {
      end = atMinutes(start, endMin);
      // Fin avant le début ? L'épreuve passe minuit : la fin est le lendemain.
      if (end.getTime() <= start.getTime()) end = new Date(end.getTime() + DAY);
    }

    var leave = null;
    var lv = cfg.leave === undefined || cfg.leave === null ? '' : String(cfg.leave).trim();
    if (/^\+\s*\d+$/.test(lv)) {
      leave = new Date(start.getTime() + parseInt(lv.replace(/\D/g, ''), 10) * MINUTE);
    } else {
      var leaveMin = parseHM(lv);
      if (leaveMin !== null) {
        leave = atMinutes(start, leaveMin);
        if (leave.getTime() < start.getTime()) leave = new Date(leave.getTime() + DAY);
      }
    }
    // Une sortie après la fin n'a aucun sens : on l'ignore.
    if (leave && leave.getTime() >= end.getTime()) leave = null;

    return { start: start, end: end, leave: leave };
  }

  /**
   * Donne l'état du timer à l'instant `now`.
   *  phase : "before" (pas encore commencé), "running" (en cours), "finished" (terminé)
   */
  function getState(schedule, now) {
    var t = now.getTime();
    var s = schedule.start.getTime();
    var e = schedule.end.getTime();
    var phase = t < s ? 'before' : (t < e ? 'running' : 'finished');
    var total = e - s;
    var progress = phase === 'before' ? 0 : (phase === 'finished' ? 1 : (t - s) / total);
    return {
      phase: phase,
      untilStartMs: Math.max(0, s - t),
      remainingMs: Math.max(0, e - t),
      progress: progress,
      canLeave: !!schedule.leave && t >= schedule.leave.getTime() && phase === 'running'
    };
  }

  /**
   * Durée en millisecondes -> texte affiché.
   *  sans secondes : "1:05"  (heures:minutes, arrondi à la minute SUPÉRIEURE,
   *                           pour ne jamais afficher 0:00 alors qu'il reste 40 s)
   *  avec secondes : "1:05:09" ou "05:09" si moins d'une heure
   */
  function formatDuration(ms, withSeconds) {
    if (withSeconds) {
      var totalS = Math.ceil(ms / 1000);
      var h = Math.floor(totalS / 3600);
      var m = Math.floor((totalS % 3600) / 60);
      var sec = totalS % 60;
      return h > 0 ? h + ':' + pad(m) + ':' + pad(sec) : pad(m) + ':' + pad(sec);
    }
    var totalM = Math.ceil(ms / MINUTE);
    return Math.floor(totalM / 60) + ':' + pad(totalM % 60);
  }

  var api = {
    parseHM: parseHM,
    formatHM: formatHM,
    formatClock: formatClock,
    computeSchedule: computeSchedule,
    getState: getState,
    formatDuration: formatDuration
  };

  // Fonctionne dans le navigateur (window.TimerTime) ET dans Node (require).
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TimerTime = api;
})(this);
