import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { getLang, tx } from '../i18n.ts';

/**
 * Lo que ve un dispositivo sin emparejar al abrir la dirección del PC: teclear el código de 6 dígitos que enseña la
 * ventana de CommandGlass. Va suelta, sin la interfaz: hasta emparejarse no se sirve nada más que su letra y el icono.
 */

/** Lo que se sirve sin emparejar. */
export const PAIR_PUBLIC = /^\/(?:icon-192\.png|apple-touch-icon\.png|assets\/[\w-]+\.woff2)$/;

/** Las tipografías llevan un hash en el nombre: se buscan en la interfaz compilada. */
function fontFaces(clientDist: string): string {
  const dir = join(clientDist, 'assets');
  const files = existsSync(dir) ? readdirSync(dir) : [];
  return [
    ['Rajdhani', 600, 'rajdhani-latin-600-normal-'],
    ['Saira Semi Condensed', 400, 'saira-semi-condensed-latin-400-normal-'],
  ]
    .map(([family, weight, start]) => {
      const f = files.find((n) => n.startsWith(String(start)) && PAIR_PUBLIC.test(`/assets/${n}`));
      return f ? `@font-face{font-family:"${family}";font-weight:${weight};font-display:swap;src:url("/assets/${f}") format("woff2")}` : '';
    })
    .join('');
}

export function pairCodePage(clientDist: string): string {
  const text = {
    checking: tx('Comprobando…', 'Checking…'),
    ok: tx('Emparejado. Abriendo CommandGlass…', 'Paired. Opening CommandGlass…'),
    wrong: tx('Ese código no es. Mira el que sale ahora en el PC.', "That code isn't right. Check the one on the PC now."),
    expired: tx('Ese código ha caducado. Escribe el nuevo que sale en el PC.', 'That code has expired. Type the new one on the PC.'),
    blocked: tx('Demasiados intentos. En el PC, pulsa «Crear otro código» y escríbelo aquí.', 'Too many attempts. On the PC, press “Create another code” and type it here.'),
    closed: tx('Abre la ventana de CommandGlass en el PC para ver el código.', 'Open the CommandGlass window on the PC to see the code.'),
    offline: tx('No llego al PC. Comprueba que CommandGlass está abierto y vuelve a probar.', "Can't reach the PC. Check that CommandGlass is open and try again."),
  };
  return `<!doctype html>
<html lang="${getLang()}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#04070b">
<link rel="icon" href="/icon-192.png">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<title>CommandGlass</title>
<style>${fontFaces(clientDist)}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;min-height:100dvh;display:grid;place-items:center;padding:24px;background:radial-gradient(900px 600px at 50% -10%,rgba(77,176,255,.12),transparent 65%),#04070b;color:#cdd7e0;font:400 18px/1.45 "Saira Semi Condensed",-apple-system,"Segoe UI",system-ui,sans-serif}
main{width:min(560px,100%);display:grid;justify-items:center;gap:18px;padding:clamp(24px,5vw,44px);border:1px solid #2a3c4e;border-radius:6px;background:linear-gradient(#0d1621,#0a1119);text-align:center}
img{width:84px;height:84px;border-radius:18px}
h1{margin:0;font:600 clamp(28px,5vw,36px)/1.1 Rajdhani,"Saira Semi Condensed",system-ui,sans-serif;letter-spacing:.04em;color:#e3eaf0}
p{margin:0;max-width:42ch}
form{display:grid;gap:10px;width:100%}
label{font:600 16px/1.2 Rajdhani,"Saira Semi Condensed",system-ui,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:#8194a5}
input{width:100%;height:96px;padding:0 12px;border:1px solid #2a3c4e;border-radius:4px;background:#060a10;color:#e3eaf0;font:600 clamp(44px,11vw,60px)/1 Rajdhani,"Saira Semi Condensed",system-ui,sans-serif;letter-spacing:.18em;text-indent:.18em;text-align:center;font-variant-numeric:tabular-nums;caret-color:#4db0ff;outline:0}
input:focus{border-color:#4db0ff;box-shadow:0 0 0 3px rgba(77,176,255,.25)}
input[aria-invalid=true]{border-color:#f08a8a}
#msg{min-height:2.9em;display:grid;place-items:center;color:#8194a5}
#msg.bad{color:#f08a8a}#msg.ok{color:#6fd18a}
.alt{padding-top:16px;border-top:1px solid #17232f;width:100%;max-width:none;font-size:16px;color:#8194a5}
@media (max-height:560px){img{display:none}main{gap:10px;padding:18px}input{height:68px;font-size:40px}}
</style>
</head>
<body>
<main>
<img src="/icon-192.png" alt="">
<h1>${tx('Empareja este dispositivo', 'Pair this device')}</h1>
<p>${tx('Escribe el código de 6 dígitos que sale en la ventana de CommandGlass del PC.', 'Type the 6-digit code shown in the CommandGlass window on the PC.')}</p>
<form id="form" novalidate>
<label for="code">${tx('Código', 'Code')}</label>
<input id="code" inputmode="numeric" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" aria-describedby="msg" autofocus>
<div id="msg" role="status"></div>
</form>
<p class="alt">${tx('¿Tienes cámara? También puedes escanear el QR de esa misma ventana.', 'Got a camera? You can also scan the QR code in that same window.')}</p>
</main>
<script>
const T = ${JSON.stringify(text).replace(/</g, '\\u003c')};
const input = document.getElementById('code'), msg = document.getElementById('msg');
let busy = false;
const digits = () => input.value.replace(/\\D/g, '').slice(0, 6);
const say = (text, tone) => { msg.textContent = text; msg.className = tone || ''; input.setAttribute('aria-invalid', tone === 'bad'); };
async function send() {
  const code = digits();
  if (busy || code.length !== 6) return;
  busy = true;
  say(T.checking);
  try {
    const r = await fetch('/api/pair/claim', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    const j = await r.json();
    if (r.ok) { say(T.ok, 'ok'); input.blur(); location.replace(j.url + location.hash); return; }
    say(T[j.reason] || T.wrong, 'bad');
    input.value = '';
  } catch {
    say(T.offline, 'bad');
  }
  busy = false;
  input.focus();
}
input.addEventListener('input', () => {
  const d = digits();
  input.value = d.length > 3 ? d.slice(0, 3) + ' ' + d.slice(3) : d;
  if (d.length === 6) void send();
  else if (d) say('');
});
document.getElementById('form').addEventListener('submit', (e) => { e.preventDefault(); void send(); });
</script>
</body>
</html>`;
}
