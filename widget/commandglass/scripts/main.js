// CommandGlass Cockpit for iCUE: shows the cockpit that the CommandGlass app serves on this PC.
// The widget itself is only a frame. Everything (Game.log, telemetry, Controls) lives in the app, so the
// page inside the iframe is the same cockpit the app opens on the Xeneon Edge, served from its own origin.
// While the app is closed it shows how to open it and keeps checking every few seconds.

// ?port= only exists for testing in a browser (scripts/serve-widget.mjs) against a second server; iCUE never
// passes it, and the manifest only grants localhost:8777.
var DEV_PORT = /[?&]port=(\d{4,5})\b/.exec(location.search);
var APP = DEV_PORT ? 'http://localhost:' + DEV_PORT[1] : 'http://localhost:8777';
// device=xeneon-edge is what the app (0.1.10+) already answers with the cockpit; via=icue only labels the
// diagnostic report.
var COCKPIT = APP + '/?device=xeneon-edge&via=icue';
var CHECK_MS = 4000;
var FAILS_TO_OFFLINE = 2; // one missed check can be the app restarting its server

var frame = document.getElementById('cabina');
var offline = document.getElementById('offline');
var statusEl = document.getElementById('offline-status');

var online = false;
var fails = 0;

function spanish() {
  var lang = (typeof iCUE === 'object' && iCUE.iCUELanguage) || navigator.language || '';
  return /^es/i.test(String(lang));
}

function texts() {
  var es = spanish();
  document.documentElement.lang = es ? 'es' : 'en';
  document.getElementById('offline-title').textContent = es ? 'Abre CommandGlass en este PC' : 'Open CommandGlass on this PC';
  document.getElementById('offline-text').textContent = es
    ? 'La cabina aparece sola en cuanto la app está abierta.'
    : 'The cockpit shows up by itself as soon as the app is running.';
}

function setStatus(es, en) {
  statusEl.textContent = spanish() ? es : en;
}

function showCockpit() {
  online = true;
  fails = 0;
  frame.src = COCKPIT;
  frame.hidden = false;
  offline.hidden = true;
}

function showOffline() {
  online = false;
  frame.hidden = true;
  frame.removeAttribute('src');
  offline.hidden = false;
  setStatus('Buscando CommandGlass…', 'Looking for CommandGlass…');
}

// no-cors: the answer can't be read from here (other origin), but it resolving means the app is listening.
function check() {
  fetch(APP + '/api/settings', { mode: 'no-cors', cache: 'no-store' })
    .then(function () {
      if (!online) showCockpit();
      fails = 0;
    })
    .catch(function () {
      fails += 1;
      if (online && fails >= FAILS_TO_OFFLINE) showOffline();
      else if (!online) setStatus('Buscando CommandGlass…', 'Looking for CommandGlass…');
    });
}

icueEvents = {
  onICUEInitialized: function () { texts(); },
  onDataUpdated: function () {},
};

texts();
showOffline();
check();
setInterval(check, CHECK_MS);
