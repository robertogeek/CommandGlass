import '@fontsource/rajdhani/500.css';
import '@fontsource/rajdhani/600.css';
import '@fontsource/rajdhani/700.css';
import '@fontsource/saira-semi-condensed/400.css';
import '@fontsource/saira-semi-condensed/500.css';
import './styles.css';
import './desktop.css';
import { Activity, CheckCircle2, Coffee, Copy, Download, ExternalLink, FileDown, FolderOpen, FolderSearch, KeyRound, LayoutGrid, LifeBuoy, MessagesSquare, Monitor, Power, Radio, RefreshCw, Tablet, TriangleAlert } from 'lucide-react';
import { StrictMode, useEffect, useState, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import logo from './assets/space-cowboys.png';
import madeByCommunity from './assets/made-by-the-community.png';
import { hhmm } from './format.ts';
import { LangProvider, LangSwitch, useLang } from './lang.tsx';
import { startClientLog } from './clientLog.ts';
import { NetworkPicker } from './netcheck/NetworkPicker.tsx';
import { WhatsNew } from './whatsNew.tsx';

startClientLog('ventana del PC');

/**
 * Ventana de la app de escritorio: lo que ven tus compis al abrir CommandGlass en el PC.
 * QR para emparejar el tablet, estado del juego y de los dispositivos, y ajustes básicos.
 * Las acciones nativas (elegir carpeta, iniciar con Windows) llegan por window.commandglass (preload de Electron).
 */

interface PairCodeView { code: string | null; expiresAt: string | null }

interface DesktopInfo {
  version: string;
  pairUrl: string;
  lanUrl: string;
  qrSvg: string;
  /** El código de 6 dígitos (desde la 0.1.14). code null = anulado por demasiados fallos. */
  pairCode?: PairCodeView;
  gameDir: string;
  gameDirFound: boolean;
  dataDir: string;
  devices: { remote: boolean; since: string; agent: string }[];
  status: { found: boolean; active: boolean; lastWriteAt: string | null };
  /** Sin token de UEX la ventana muestra la configuración inicial y no deja emparejar el tablet. */
  uexConfigured: boolean;
  /** ¿El juego abierto envía telemetría? null = no hay juego abierto o aún no se sabe. */
  telemetry?: boolean | null;
  /** Estado de la conexión con la telemetría (desde la 0.1.15). */
  telemetryStatus?: TelemetryStatus;
}

interface Bridge {
  chooseGameDir(): Promise<{ ok: boolean; canceled?: boolean; gameDir?: string; message?: string }>;
  /** null en la versión de la Microsoft Store: el inicio con Windows se activa en la configuración de Windows. */
  getOpenAtLogin(): Promise<boolean | null>;
  setOpenAtLogin(on: boolean): Promise<boolean | null>;
  openDataDir(): Promise<void>;
  getChannels(): Promise<{ current: string; available: string[] } | null>;
  setChannel(ch: string): Promise<boolean>;
  /** Variable de la 4.10 (desde la 0.1.13): solo se lee y se quita. canSet = false en la versión de la Microsoft Store. */
  getTelemetryAlways?(): Promise<TelemetryAlways | null>;
  setTelemetryAlways?(on: boolean): Promise<(TelemetryAlways & { launcherRunning: boolean }) | null>;
  /** Estado de la actualización; null si no aplica (Store o desarrollo). No existe en versiones antiguas de la app. */
  getUpdate?(): Promise<UpdateState | null>;
  installUpdate?(): Promise<void>;
  /** Mirar ahora si hay versión nueva (desde la 0.1.7). */
  checkUpdate?(): Promise<void>;
  /** Pantallas de este PC (desde la 0.1.8). */
  getScreens?(): Promise<{ screens: ScreenInfo[]; max: number } | null>;
  toggleScreen?(id: number): Promise<{ ok: boolean; message?: string }>;
  onScreens?(cb: (s: ScreenInfo[]) => void): () => void;
  onUpdate?(cb: (s: UpdateState) => void): () => void;
  /** Widget de iCUE para la Xeneon Edge, que trae la app (desde la 0.1.11). */
  getWidget?(): Promise<WidgetState | null>;
  installWidget?(): Promise<{ ok: boolean; message?: string }>;
  /** Ajustes de red de Windows, para marcar la red como privada (desde la 0.1.9). */
  openNetworkSettings?(kind: 'wifi' | 'ethernet' | 'other'): Promise<void>;
}

type UpdateState =
  | { state: 'idle' | 'checking' }
  | { state: 'none'; version: string }
  | { state: 'downloading'; version: string; percent: number }
  | { state: 'ready' | 'installing'; version: string }
  | { state: 'error'; message: string };

interface TelemetryAlways { on: boolean; canSet: boolean }

declare global {
  interface Window {
    commandglass?: Bridge;
  }
}

const bridge = window.commandglass;
/** Enlace de PayPal de robertogeek para que quien quiera le invite a un café. Vacío = no se muestra. */
const DONATE_URL = 'https://paypal.me/robertogeek';
/** Donde UEX enseña el token de cada usuario («Bearer Token»): no hay que crear ninguna aplicación. */
const UEX_TOKEN_URL = 'https://uexcorp.space/api/apps';
/**
 * Comentarios en el Discord de la comunidad. Pasa por la web para poder cambiar la invitación sin sacar versión:
 * robertogeek.com/CommandGlass/discord redirige a la invitación que da el rol de CommandGlass.
 */
const DISCORD_URL = 'https://robertogeek.com/CommandGlass/discord';
/** Qué datos usa CommandGlass y adónde van (lo pide la licencia de la telemetría de CIG). */
const PRIVACY_URL = 'https://github.com/robertogeek/CommandGlass#privacidad-y-datos--privacy';

interface ScreenInfo {
  id: number;
  label: string;
  width: number;
  height: number;
  primary: boolean;
  open: boolean;
}

/**
 * Sin tablet: CommandGlass a pantalla completa en un monitor de este PC (hasta dos). Esas ventanas no se activan al
 * tocarlas, así que el juego sigue en primer plano y Mandos funciona como desde el tablet.
 */
function LocalScreens() {
  const { t } = useLang();
  const [list, setList] = useState<ScreenInfo[] | null>(null);
  const [max, setMax] = useState(2);
  const [msg, setMsg] = useState<string | null>(null);
  useEffect(() => {
    if (!bridge?.getScreens) return;
    bridge
      .getScreens()
      .then((r) => r && (setList(r.screens), setMax(r.max)))
      .catch(() => setList(null));
    return bridge.onScreens?.((s) => setList(s));
  }, []);
  if (!list || !bridge?.toggleScreen) return null;
  const openCount = list.filter((s) => s.open).length;
  const toggle = async (id: number) => {
    setMsg(null);
    const r = await bridge?.toggleScreen?.(id);
    if (r && !r.ok && r.message) setMsg(r.message);
  };
  return (
    <div className="desk-conn desk-screens" aria-label={t('En una pantalla táctil de este PC', 'On a touchscreen of this PC')}>
      <div className="desk-sublabel">
        {t('O en una pantalla táctil de este PC', 'Or on a touchscreen of this PC')} <span className="desk-experimental">{t('Experimental', 'Experimental')}</span>
      </div>
      <div className="sub">
        {t(
          `A pantalla completa en otro monitor, hasta ${max}. Mandos solo funciona tocando la pantalla: con el ratón, el juego deja de estar en primer plano.`,
          `Full screen on another monitor, up to ${max}. Controls only work by touching the screen: with the mouse, the game leaves the foreground.`,
        )}
      </div>
      <div className="desk-screen-list">
        {list.map((s) => (
          <button
            key={s.id}
            className={`chip ${s.open ? 'on' : ''}`}
            onClick={() => void toggle(s.id)}
            disabled={!s.open && openCount >= max}
            aria-pressed={s.open}
            title={`${s.width}×${s.height}${s.primary ? t(' · pantalla principal', ' · main display') : ''}`}
          >
            <Monitor size={15} aria-hidden /> {s.label}
            {s.primary ? t(' (principal)', ' (main)') : ''}
          </button>
        ))}
      </div>
      {msg && <div className="sub" role="status">{msg}</div>}
    </div>
  );
}

interface WidgetState {
  bundled: boolean;
  version: string;
  icue: boolean;
  installed: string | null;
  outdated: boolean;
}

/**
 * La cabina en la Xeneon Edge como widget de iCUE: el .icuewidget viene dentro de la app y se instala con un clic
 * (iCUE pregunta si añadirlo). Se vuelve a mirar al volver a la ventana, por si se acaba de aceptar en iCUE.
 */
function XeneonWidget() {
  const { t } = useLang();
  const [w, setW] = useState<WidgetState | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!bridge?.getWidget) return;
    const load = () => void bridge.getWidget?.().then(setW).catch(() => setW(null));
    load();
    window.addEventListener('focus', load);
    const id = window.setInterval(load, 5000);
    return () => (window.removeEventListener('focus', load), window.clearInterval(id));
  }, []);
  if (!w?.bundled || !bridge?.installWidget) return null;
  const install = async () => {
    setMsg(null);
    const r = await bridge.installWidget?.();
    if (r?.ok) setAsked(true);
    else setMsg(r?.message ?? t('No se ha podido abrir en iCUE.', "Couldn't open it in iCUE."));
  };
  const ready = w.installed !== null && !w.outdated;
  return (
    <div className="desk-conn desk-widget" aria-label={t('En tu Xeneon Edge', 'On your Xeneon Edge')}>
      <div className="desk-sublabel">{t('O en tu Xeneon Edge, con iCUE', 'Or on your Xeneon Edge, with iCUE')}</div>
      <div className="sub">
        {!w.icue
          ? t('Hace falta iCUE de Corsair 5.54 o posterior.', 'Needs Corsair iCUE 5.54 or later.')
          : ready
            ? t('En iCUE: XENEON EDGE → Widgets → CommandGlass Cockpit, tamaño Extra Large.', 'In iCUE: XENEON EDGE → Widgets → CommandGlass Cockpit, Extra Large size.')
            : asked
              ? t('Acepta en la ventana de iCUE.', 'Accept in the iCUE window.')
              : t('La cabina en la Edge junto a tus otros widgets. Necesita esta app abierta.', 'The cockpit on the Edge next to your other widgets. Needs this app running.')}
      </div>
      <div className="desk-screen-list">
        {ready && (
          <span className="desk-ok">
            <CheckCircle2 size={16} aria-hidden /> {t(`Instalado (${w.installed})`, `Installed (${w.installed})`)}
          </span>
        )}
        <button className={`chip ${ready ? '' : 'on'}`} onClick={() => void install()}>
          <LayoutGrid size={15} aria-hidden />{' '}
          {w.outdated
            ? t(`Actualizar a la ${w.version}`, `Update to ${w.version}`)
            : ready
              ? t('Reinstalar', 'Reinstall')
              : t('Instalar en iCUE', 'Install in iCUE')}
        </button>
      </div>
      {msg && <div className="sub" role="status">{msg}</div>}
    </div>
  );
}

/** "0.1.6-beta" → "0.1.6 beta". */
const prettyVersion = (v: string) => v.replace('-', ' ');

/**
 * Actualización de la versión de GitHub: se descarga sola al abrir la app y se instala si no estás jugando.
 * Mientras pasa algo se ve el progreso; si no, «Al día» con «Buscar ahora» para mirarlo a mano.
 * En la versión de la Microsoft Store no sale nada: la actualiza la Store.
 */
function UpdateNotice() {
  const { t } = useLang();
  const [u, setU] = useState<UpdateState | null>(null);
  useEffect(() => {
    if (!bridge?.getUpdate) return;
    bridge.getUpdate().then(setU).catch(() => setU(null));
    return bridge.onUpdate?.(setU);
  }, []);
  if (!u) return null;
  if (u.state === 'downloading') {
    return (
      <div className="desk-update" role="status">
        <Download size={16} aria-hidden /> {t(`Descargando la ${prettyVersion(u.version)}… ${u.percent} %`, `Downloading ${prettyVersion(u.version)}… ${u.percent}%`)}
      </div>
    );
  }
  if (u.state === 'ready') {
    return (
      <button className="chip on desk-update-go" onClick={() => void bridge?.installUpdate?.()} title={t('Se instalará al salir de la app si no lo haces ahora.', "It will install when you quit the app if you don't do it now.")}>
        <Download size={16} aria-hidden /> {t(`Instalar la ${prettyVersion(u.version)} y reiniciar`, `Install ${prettyVersion(u.version)} and restart`)}
      </button>
    );
  }
  if (u.state === 'installing') {
    return (
      <div className="desk-update" role="status">
        <Download size={16} aria-hidden /> {t(`Instalando la ${prettyVersion(u.version)}…`, `Installing ${prettyVersion(u.version)}…`)}
      </div>
    );
  }
  if (u.state === 'checking') {
    return (
      <div className="desk-update" role="status">
        <RefreshCw size={16} aria-hidden className="spin" /> {t('Buscando versión nueva…', 'Checking for updates…')}
      </div>
    );
  }
  // Al día, sin mirar todavía o sin poder mirar (sin red): se puede buscar a mano.
  const label =
    u.state === 'none' ? t('Al día', 'Up to date') : u.state === 'error' ? t('No se ha podido comprobar', "Couldn't check") : null;
  if (!bridge?.checkUpdate) return null;
  return (
    <div className="desk-update" role="status">
      {u.state === 'none' && <CheckCircle2 size={16} aria-hidden className="ok" />}
      {u.state === 'error' && <TriangleAlert size={16} aria-hidden />}
      {label}
      <button className="desk-update-check" onClick={() => void bridge?.checkUpdate?.()}>
        <RefreshCw size={14} aria-hidden /> {t('Buscar ahora', 'Check now')}
      </button>
    </div>
  );
}

function useDesktopInfo() {
  const [info, setInfo] = useState<DesktopInfo | null>(null);
  const [error, setError] = useState(false);
  useEffect(() => {
    let alive = true;
    const tick = () =>
      fetch('/api/desktop', { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d: DesktopInfo) => alive && (setInfo(d), setError(false)))
        .catch(() => alive && setError(true));
    tick();
    // Cerrar la ventana solo la esconde. Escondida no pregunta: así el código de 6 dígitos deja de valer (pairing.ts).
    const ifSeen = () => void (!document.hidden && tick());
    const t = window.setInterval(ifSeen, 3000);
    document.addEventListener('visibilitychange', ifSeen);
    return () => {
      alive = false;
      window.clearInterval(t);
      document.removeEventListener('visibilitychange', ifSeen);
    };
  }, []);
  return { info, error };
}

/** Emparejar sin cámara: la dirección de este PC y un código de 6 dígitos que se teclean en el tablet. */
function PairByCode({ lanUrl, pair }: { lanUrl: string; pair: PairCodeView }) {
  const { t } = useLang();
  const [fresh, setFresh] = useState<PairCodeView | null>(null);
  const [now, setNow] = useState(Date.now);
  // El que llega del servidor cada 3 s manda; `fresh` solo adelanta el que se acaba de pedir.
  useEffect(() => setFresh(null), [pair.code]);
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);
  const renew = async () => {
    const r = await fetch('/api/pair/code', { method: 'POST' }).catch(() => null);
    if (r?.ok) setFresh((await r.json()) as PairCodeView);
  };
  const { code, expiresAt } = fresh ?? pair;
  // El reloj de aquí va a golpes de un segundo: recién creado no puede pasar de 5:00.
  const left = expiresAt ? Math.min(300, Math.max(0, Math.ceil((Date.parse(expiresAt) - now) / 1000))) : 0;
  return (
    <div className="desk-code">
      <div className="desk-code-how">
        <strong>{t('¿Sin cámara?', 'No camera?')}</strong>
        {code ? (
          <span>
            {t('Abre', 'Open')} <b className="desk-code-url">{lanUrl.replace(/^https?:\/\//, '')}</b> {t('en el navegador del tablet y escribe este código.', 'in the tablet\'s browser and type this code.')}
          </span>
        ) : (
          <span>{t('Demasiados intentos con un código equivocado. Crea otro para seguir.', 'Too many tries with a wrong code. Create another one to continue.')}</span>
        )}
      </div>
      {code ? (
        <div className="desk-code-num">
          <output aria-label={t(`Código: ${code.split('').join(' ')}`, `Code: ${code.split('').join(' ')}`)}>
            {code.slice(0, 3)} {code.slice(3)}
          </output>
          <span className="faint">{t('Cambia en', 'Changes in')} {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</span>
        </div>
      ) : (
        <button className="chip on" onClick={() => void renew()}>
          <RefreshCw size={15} aria-hidden /> {t('Crear otro código', 'Create another code')}
        </button>
      )}
    </div>
  );
}

function Desktop() {
  const { t } = useLang();
  const { info, error } = useDesktopInfo();
  const [copied, setCopied] = useState(false);
  const [atLogin, setAtLogin] = useState<boolean | null>(null);
  const [storeLogin, setStoreLogin] = useState(false);
  const [dirMsg, setDirMsg] = useState<string | null>(null);
  const [choosing, setChoosing] = useState(false);

  const [channels, setChannels] = useState<{ current: string; available: string[] } | null>(null);
  useEffect(() => {
    bridge
      ?.getOpenAtLogin()
      .then((v) => (v === null ? setStoreLogin(true) : setAtLogin(v)))
      .catch(() => setAtLogin(null));
    bridge?.getChannels().then(setChannels).catch(() => setChannels(null));
  }, []);
  const switchChannel = async (ch: string) => {
    if (!bridge || ch === channels?.current) return;
    setDirMsg(t(`Cambiando a ${ch}…`, `Switching to ${ch}…`));
    await bridge.setChannel(ch);
  };

  const copy = async () => {
    if (!info) return;
    try {
      await navigator.clipboard.writeText(info.pairUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* sin portapapeles */
    }
  };

  const chooseDir = async () => {
    if (!bridge) return;
    setChoosing(true);
    setDirMsg(null);
    const r = await bridge.chooseGameDir();
    setChoosing(false);
    if (r.canceled) return;
    setDirMsg(
      r.ok
        ? t('Carpeta guardada. Reiniciando CommandGlass…', 'Folder saved. Restarting CommandGlass…')
        : (r.message ?? t('No se ha podido usar esa carpeta.', "Couldn't use that folder.")),
    );
  };

  const toggleLogin = async () => {
    if (!bridge || atLogin === null) return;
    const v = await bridge.setOpenAtLogin(!atLogin);
    if (v !== null) setAtLogin(v);
  };

  const devices = info?.devices ?? [];

  if (info && !info.uexConfigured) {
    return <Setup info={info} chooseDir={chooseDir} choosing={choosing} dirMsg={dirMsg} />;
  }

  return (
    <div className="desk">
      {info && <WhatsNew version={info.version} />}
      <header className="desk-head">
        <img className="org-logo" src={logo} alt="Space Cowboys" width={64} height={54} />
        <div>
          <h1>CommandGlass</h1>
          <p className="faint">{t('Tu mobiGlas para Star Citizen', 'Your mobiGlas for Star Citizen')}{info ? ` · ${info.version}` : ''}</p>
        </div>
        <div className="desk-head-tools">
          <UpdateNotice />
          <LangSwitch />
          <MadeByCommunity />
        </div>
      </header>

      {error && !info && (
        <div className="panel warn desk-alert" role="alert">
          <TriangleAlert size={18} aria-hidden />{' '}
          {t(
            'No responde el servidor de CommandGlass. Cierra la app desde la bandeja del sistema y vuelve a abrirla.',
            "The CommandGlass server isn't responding. Quit the app from the system tray and open it again.",
          )}
        </div>
      )}

      <main className="desk-main">
        <section className="panel desk-tablet" aria-label={t('Emparejar el tablet', 'Pair the tablet')}>
          <div className="label"><Tablet size={16} aria-hidden /> {t('Empareja tu tablet', 'Pair your tablet')}</div>
          <div className="desk-scan">
            <div className="desk-qr-wrap">
              {info ? (
                <div
                  className="qr-box"
                  dangerouslySetInnerHTML={{ __html: info.qrSvg }}
                  aria-label={t('Código QR para abrir CommandGlass en el tablet', 'QR code to open CommandGlass on the tablet')}
                  role="img"
                />
              ) : (
                <div className="qr-box qr-loading">{t('Preparando código…', 'Preparing code…')}</div>
              )}
            </div>
            <ol className="desk-howto">
              <li>
                <span className="desk-num" aria-hidden>1</span>
                <span>
                  {t('Abre la', 'Open the tablet')} <strong>{t('cámara', 'camera')}</strong> {t('del tablet y apunta al QR.', 'and point it at the QR code.')}
                </span>
              </li>
              <li>
                <span className="desk-num" aria-hidden>2</span>
                <span>{t('Toca el aviso para abrir CommandGlass en el navegador.', 'Tap the notification to open CommandGlass in the browser.')}</span>
              </li>
              <li>
                <span className="desk-num" aria-hidden>3</span>
                <span>
                  {t('Sigue la guía que sale en el tablet para', 'Follow the guide on the tablet to')} <strong>{t('quitar las barras del navegador', 'hide the browser bars')}</strong>.
                </span>
              </li>
            </ol>
          </div>
          {info?.pairCode && <PairByCode lanUrl={info.lanUrl} pair={info.pairCode} />}
          <NetworkPicker
            devices={devices.length}
            pairUrl={info?.pairUrl}
            openSettings={bridge?.openNetworkSettings ? (kind) => void bridge.openNetworkSettings?.(kind) : undefined}
            copy={
              info && (
                <button className="chip" onClick={copy}>
                  <Copy size={15} aria-hidden /> {copied ? t('Enlace copiado', 'Link copied') : t('Copiar enlace', 'Copy link')}
                </button>
              )
            }
          />
          <div className={`desk-conn ${devices.length ? '' : 'desk-none'}`} aria-label={t('Conectados ahora', 'Connected now')}>
            <div className="desk-sublabel">{t('Conectados ahora', 'Connected now')}</div>
            {devices.length === 0 ? (
              <div className="sub">{t('Ningún tablet todavía. Escanea el QR o escribe el código en el tablet.', 'No tablet yet. Scan the QR code or type the code on the tablet.')}</div>
            ) : (
              devices.map((d, i) => (
                <div key={i} className="desk-device">
                  <span className="desk-ok"><CheckCircle2 size={16} aria-hidden /> {d.agent}</span>
                  <span className="faint">{t(`desde las ${hhmm(d.since)}`, `since ${hhmm(d.since)}`)}</span>
                </div>
              ))
            )}
          </div>
          <LocalScreens />
          <XeneonWidget />
        </section>

        <section className={`panel desk-game ${info && !info.gameDirFound ? 'warn' : ''}`} aria-label="Star Citizen">
          <div className="label"><Radio size={16} aria-hidden /> Star Citizen</div>
          {info?.gameDirFound ? (
            <div className="desk-state">
              <span className={`desk-dot ${info.status.active ? 'live' : ''}`} aria-hidden />
              <div>
                <div className="desk-state-title">{t('Juego encontrado', 'Game found')}</div>
                <div className="sub">
                  {info.status.active
                    ? t('Partida en directo: leyendo el registro del juego.', 'Live session: reading the game log.')
                    : info.status.found
                      ? t('Esperando a que abras el juego.', 'Waiting for you to launch the game.')
                      : t('Aún no hay registro: abre el juego una vez.', 'No log yet: launch the game once.')}
                </div>
              </div>
            </div>
          ) : info ? (
            <div>
              <div className="desk-bad"><TriangleAlert size={18} aria-hidden /> {t('No encuentro Star Citizen', "Can't find Star Citizen")}</div>
              <GameDirHint />
            </div>
          ) : (
            <div className="sub">{t('Comprobando…', 'Checking…')}</div>
          )}
          <div className="desk-field">
            <div className="desk-sublabel">{t('Carpeta del juego', 'Game folder')}</div>
            <div className="desk-folder">
              <div className="desk-path" title={info?.gameDir}>{info?.gameDirFound ? info.gameDir : '—'}</div>
              {bridge && (
                <button className="chip" onClick={chooseDir} disabled={choosing}>
                  <FolderSearch size={15} aria-hidden /> {info?.gameDirFound ? t('Cambiar…', 'Change…') : t('Elegir carpeta…', 'Choose folder…')}
                </button>
              )}
            </div>
          </div>
          {channels && channels.available.length > 1 && (
            <div className="desk-field">
              <div className="desk-sublabel">{t('Versión del juego', 'Game version')}</div>
              <div className="segmented" role="group" aria-label={t('Versión del juego', 'Game version')}>
                {channels.available.map((ch) => (
                  <button key={ch} className={`seg ${ch === channels.current ? 'on' : ''}`} onClick={() => switchChannel(ch)} aria-pressed={ch === channels.current}>
                    {ch}
                  </button>
                ))}
              </div>
            </div>
          )}
          {dirMsg && <div className="sub" role="status">{dirMsg}</div>}
        </section>

        {info?.gameDirFound && <TelemetryPanel status={info.telemetryStatus ?? null} game={info.telemetry ?? null} />}

        <div className="desk-side">
          {bridge && (
            <section className="panel" aria-label={t('Ajustes', 'Settings')}>
              <div className="label"><Power size={16} aria-hidden /> {t('Ajustes', 'Settings')}</div>
              <div className="kv">
                <span>{t('Abrir al iniciar Windows', 'Open when Windows starts')}</span>
                {storeLogin ? (
                  <button className="chip" onClick={() => void bridge.setOpenAtLogin(true)}>
                    <Power size={15} aria-hidden /> {t('Configurar', 'Set up')}
                  </button>
                ) : (
                  <Switch on={atLogin ?? false} label={t('Abrir al iniciar Windows', 'Open when Windows starts')} onClick={toggleLogin} disabled={atLogin === null} />
                )}
              </div>
              <div className="kv">
                <span>{t('Tu historial y ajustes', 'Your history and settings')}</span>
                <button className="chip" onClick={() => bridge.openDataDir()}>
                  <FolderOpen size={15} aria-hidden /> {t('Abrir carpeta', 'Open folder')}
                </button>
              </div>
            </section>
          )}

          <Diagnostics />

          <section className="panel desk-coffee" aria-label={t('Comunidad', 'Community')}>
            <div className="label"><MessagesSquare size={16} aria-hidden /> {t('Cuéntanos qué te parece', 'Tell us what you think')}</div>
            <div className="sub">
              {t(
                'Ideas, fallos y dudas, en el Discord de la comunidad: con este enlace ves el chat y el foro de CommandGlass. Y si te ayuda en tus partidas, puedes invitar a robertogeek a un café: es voluntario, no da ninguna ventaja, y RSI ni lo recibe ni lo respalda.',
                "Ideas, bugs and questions go on the community Discord: this link gives you the CommandGlass chat and forum. And if it helps your sessions, you can buy robertogeek a coffee: it's voluntary, gives no perks, and RSI neither receives nor endorses it.",
              )}
            </div>
            <div className="desk-coffee-actions">
              <a className="chip" href={DISCORD_URL} target="_blank" rel="noreferrer">
                <MessagesSquare size={15} aria-hidden /> {t('Abrir el Discord', 'Open Discord')} <ExternalLink size={13} aria-hidden />
              </a>
              {DONATE_URL && (
                <a className="chip" href={DONATE_URL} target="_blank" rel="noreferrer">
                  <Coffee size={15} aria-hidden /> {t('Invitar con PayPal', 'Tip with PayPal')} <ExternalLink size={13} aria-hidden />
                </a>
              )}
            </div>
          </section>
        </div>
      </main>

      <CommunityFooter>
        {t(
          'Cerrar esta ventana no apaga CommandGlass: sigue en la bandeja del sistema, junto al reloj. Para tenerlo a mano, clic derecho en su icono de la barra de tareas → Anclar a la barra de tareas.',
          "Closing this window doesn't shut down CommandGlass: it keeps running in the system tray, next to the clock. To keep it handy, right-click its taskbar icon → Pin to taskbar.",
        )}
      </CommunityFooter>
    </div>
  );
}

/** Interruptor deslizante: se ve de un vistazo cómo está, sin confundir el estado con lo que hace al pulsarlo. */
function Switch({ on, label, onClick, disabled }: { on: boolean; label: string; onClick: () => void; disabled?: boolean }) {
  const { t } = useLang();
  return (
    <button type="button" className="desk-switch" role="switch" aria-checked={on} aria-label={label} onClick={onClick} disabled={disabled}>
      <span className="desk-switch-text">{on ? t('Sí', 'On') : t('No', 'Off')}</span>
      <span className="desk-switch-track" aria-hidden><i /></span>
    </button>
  );
}

/** Lo que el servidor sabe de la telemetría (nunca trae la clave). */
interface TelemetryStatus {
  link: 'off' | 'waiting' | 'live' | 'stale' | 'auth' | 'nopass';
  authReason: 'missing' | 'rejected' | null;
  passSource: 'manual' | 'game' | null;
  manual: boolean;
  actions: { connected: boolean; actionsOff: boolean; count: number | null };
  debug: boolean;
}

/** Desde la 5.0 ya no hace falta: cómo quitarla en la versión de la Store, donde no se puede desde la app. */
const TELEMETRY_OFF = "[Environment]::SetEnvironmentVariable('GRPC_CLIENT_SERVER_ENABLED', [NullString]::Value, 'User')";

/** Copia un comando para pegarlo en PowerShell. */
function CopyCommand({ command, label }: { command: string; label: string }) {
  const { t } = useLang();
  const [state, setState] = useState<'copied' | 'failed' | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(command);
      setState('copied');
    } catch {
      setState('failed');
    }
    window.setTimeout(() => setState(null), 2500);
  };
  return (
    <button type="button" className="chip" onClick={() => void copy()}>
      <Copy size={15} aria-hidden />
      <span aria-live="polite">{state === 'copied' ? t('Comando copiado', 'Command copied') : state === 'failed' ? t('No se ha podido copiar', "Couldn't copy") : label}</span>
    </button>
  );
}

/**
 * Telemetría oficial de la 5.0: se enciende en las opciones del juego y la clave se lee sola del perfil. Aquí: la luz de
 * estado (siempre con su texto), los pasos si falta algo y, solo si hace falta, el campo para pegar la clave.
 */
function TelemetryPanel({ status, game }: { status: TelemetryStatus | null; game: boolean | null }) {
  const { t } = useLang();
  const link = status?.link ?? 'off';
  const live = link === 'live' || link === 'stale' || link === 'waiting';
  const [pass, setPass] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [envVar, setEnvVar] = useState<TelemetryAlways | null>(null);
  useEffect(() => {
    void bridge?.getTelemetryAlways?.().then(setEnvVar).catch(() => {});
  }, []);

  const savePass = async (value: string | null) => {
    setSaving(true);
    setMsg(null);
    try {
      const r = await fetch('/api/telemetry/passphrase', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ passphrase: value }) });
      const j = (await r.json()) as { ok?: boolean; error?: string };
      if (j.ok) {
        setPass('');
        setMsg(value ? t('Guardada. Conectando…', 'Saved. Connecting…') : t('Vuelvo a usar la clave de tu perfil del juego.', "Using your game profile's passphrase again."));
      } else setMsg(j.error ?? t('No se ha podido guardar.', "Couldn't save it."));
    } catch {
      setMsg(t('No se ha podido guardar.', "Couldn't save it."));
    }
    setSaving(false);
  };
  const removeEnvVar = async () => {
    const r = await bridge?.setTelemetryAlways?.(false).catch(() => null);
    if (r) setEnvVar(r);
  };

  const [tone, title, text] =
    live
      ? status?.actions.actionsOff
        ? ['warn live', t('Recibiendo, sin acciones', 'Receiving, no actions'), t('Los datos llegan, pero los botones necesitan «Game Telemetry Actions» en Yes.', 'Data is arriving, but buttons need "Game Telemetry Actions" set to Yes.')]
        : ['ok live', t('Recibiendo', 'Receiving'), t('El juego envía los datos y acepta los botones del tablet.', 'The game is sending data and accepts the tablet buttons.')]
      : link === 'auth' && status?.authReason === 'rejected'
        ? ['bad', t('Clave rechazada', 'Passphrase rejected'), status.passSource === 'manual' ? t('Pega abajo la clave nueva.', 'Paste the new passphrase below.') : t('Si la regeneraste en el juego, la leo sola en unos segundos.', 'If you regenerated it in the game, I read it by myself in a few seconds.')]
        : link === 'auth'
          ? ['warn', t('Falta la clave', 'Passphrase needed'), t('Enciende «Game Telemetry» en el juego: crea la clave y la leo sola.', 'Turn on "Game Telemetry" in the game: it creates the passphrase and I read it by myself.')]
          : link === 'nopass'
            ? ['warn', t('El juego aún no tiene clave', "The game doesn't have a passphrase yet"), t('Espera unos segundos tras encender «Game Telemetry».', 'Wait a few seconds after turning on "Game Telemetry".')]
            : game === false
              ? ['bad', t('Apagada en el juego', 'Off in the game'), t('El juego está abierto sin telemetría: actívala en sus opciones.', 'The game is running without telemetry: turn it on in its options.')]
              : ['idle', t('Sin juego abierto', 'No game running'), t('Se conecta sola cuando abres Star Citizen con la telemetría activada.', 'It connects by itself when you open Star Citizen with telemetry on.')];

  return (
    <section className="panel desk-tele" aria-label={t('Telemetría', 'Telemetry')}>
      <div className="label">
        <Activity size={16} aria-hidden /> {t('Telemetría', 'Telemetry')} <span className="desk-badge">{t('Oficial · 5.0', 'Official · 5.0')}</span>
      </div>
      <div className={`desk-light ${tone}`} role="status">
        <i aria-hidden />
        <div>
          <strong>{title}</strong>
          <span>{text}</span>
        </div>
      </div>
      {/* Con los pasos o la clave a la vista no cabe: la explicación sale cuando ya funciona. */}
      {live && !status?.actions.actionsOff && (
      <p className="sub">
        {t(
          'Con ella, el tablet y la Xeneon ven tu nave y tu personaje en directo, y sus botones pulsan acciones del juego sin necesitar teclas.',
          'With it, the tablet and the Xeneon see your ship and character live, and their buttons press game actions without needing keys.',
        )}
      </p>
      )}
      {(!live || status?.actions.actionsOff) && (
        <ol className="desk-howto">
          <li>
            <span className="desk-num" aria-hidden>1</span>
            <span>{t('En el juego: Opciones › Comms, FOIP, VR & Head Tracking, al final.', 'In the game: Options › Comms, FOIP, VR & Head Tracking, at the end.')}</span>
          </li>
          <li>
            <span className="desk-num" aria-hidden>2</span>
            <span>{t('«Game Telemetry»: Yes. La clave la leo sola.', '"Game Telemetry": Yes. I read the passphrase by myself.')}</span>
          </li>
          <li>
            <span className="desk-num" aria-hidden>3</span>
            <span>{t('«Game Telemetry Actions»: Yes, para los botones.', '"Game Telemetry Actions": Yes, for the buttons.')}</span>
          </li>
        </ol>
      )}
      {(link === 'auth' || status?.manual) && (
        <form
          className="desk-pass"
          onSubmit={(e) => {
            e.preventDefault();
            if (pass.trim()) void savePass(pass);
          }}
        >
          <label className="desk-sublabel" htmlFor="tele-pass">
            {t('Clave a mano (Game Telemetry Passphrase)', 'Passphrase by hand (Game Telemetry Passphrase)')}
          </label>
          <div className="desk-pass-row">
            <input id="tele-pass" type="password" autoComplete="off" spellCheck={false} maxLength={128} value={pass} onChange={(e) => setPass(e.target.value)} placeholder={status?.manual ? t('Guardada · pega otra para cambiarla', 'Saved · paste another to change it') : ''} />
            <button type="submit" className="chip on" disabled={saving || !pass.trim()}>
              <KeyRound size={15} aria-hidden /> {t('Guardar', 'Save')}
            </button>
            {status?.manual && (
              <button type="button" className="chip" disabled={saving} onClick={() => void savePass(null)}>
                {t('Usar la del juego', "Use the game's")}
              </button>
            )}
          </div>
          {msg && <span className="sub" role="status">{msg}</span>}
        </form>
      )}
      {envVar?.on && (
        <div className="desk-command off">
          <span className="faint">
            {t('La variable GRPC_CLIENT_SERVER_ENABLED de la 4.10 ya no hace falta.', 'The 4.10 GRPC_CLIENT_SERVER_ENABLED variable is no longer needed.')}
          </span>
          {envVar.canSet ? (
            <button type="button" className="chip" onClick={() => void removeEnvVar()}>
              {t('Quitarla', 'Remove it')}
            </button>
          ) : (
            <CopyCommand command={TELEMETRY_OFF} label={t('Copiar comando para quitarla', 'Copy command to remove it')} />
          )}
        </div>
      )}
    </section>
  );
}

/** Qué carpeta indicar cuando no se encuentra el juego. */
const SUPPORT_MAIL = 'mail+commandglass@robertoromero.es';

/** Informe de diagnóstico: se guarda como .zip y el usuario lo manda por correo. No se envía solo. */
function Diagnostics() {
  const { t } = useLang();
  const [withGameLog, setWithGameLog] = useState(true);
  const [created, setCreated] = useState(false);
  const mail =
    `mailto:${SUPPORT_MAIL}?subject=${encodeURIComponent(t('CommandGlass: algo no funciona', "CommandGlass: something isn't working"))}` +
    `&body=${encodeURIComponent(t('Qué falla y cuándo:\n\n\nAdjunto el informe de diagnóstico.', "What's wrong and when:\n\n\nThe diagnostic report is attached."))}`;
  return (
    <section className="panel" aria-label={t('Informe de diagnóstico', 'Diagnostic report')}>
      <div className="label"><LifeBuoy size={16} aria-hidden /> {t('¿Algo no funciona?', "Something isn't working?")}</div>
      <div className="sub">
        {t(
          'Crea un informe y mándalo por correo contando qué falla. No se envía solo y nunca lleva tu token de UEX. Si falla el tablet, tenlo abierto al crearlo.',
          "Create a report and email it, telling us what's wrong. Nothing is sent automatically and it never includes your UEX token. If the tablet is failing, keep it open while you create it.",
        )}
      </div>
      <div className="desk-report">
        <label className="desk-check">
          <input type="checkbox" checked={withGameLog} onChange={(e) => setWithGameLog(e.target.checked)} />
          <span>
            {t(
              'Incluir el Game.log de la última partida (lleva tu nombre de jugador y el de otros con los que te has cruzado)',
              "Include the Game.log from your last session (it has your player name and those of others you've come across)",
            )}
          </span>
        </label>
        <a className="chip" href={`/api/diagnostics?gamelog=${withGameLog ? 1 : 0}`} download onClick={() => setCreated(true)}>
          <FileDown size={15} aria-hidden /> {t('Crear informe…', 'Create report…')}
        </a>
      </div>
      {created && (
        <div className="sub" role="status">
          {t('Guarda el .zip y envíalo a ', 'Save the .zip and send it to ')}
          <a href={mail}>{SUPPORT_MAIL}</a>
          {t(' con el archivo adjunto.', ' with the file attached.')}
        </div>
      )}
    </section>
  );
}

function GameDirHint() {
  const { lang } = useLang();
  return lang === 'es' ? (
    <div className="sub">Indica la carpeta donde está instalado: la que contiene <code>LIVE</code> o la propia <code>LIVE</code>.</div>
  ) : (
    <div className="sub">Choose the folder where it's installed: the one that contains <code>LIVE</code>, or <code>LIVE</code> itself.</div>
  );
}

/** Logo «Made by the Community» de CIG, en la esquina superior derecha para que siempre se vea. */
function MadeByCommunity() {
  return <img className="desk-mbtc" src={madeByCommunity} alt="Made by the Community" width={56} height={56} />;
}

/**
 * Pie con los avisos que pide CIG en su Fankit and Fandom FAQ
 * (support.robertsspaceindustries.com/hc/en-us/articles/360006895793). Los textos van tal cual los da CIG.
 */
function CommunityFooter({ children }: { children?: ReactNode }) {
  const { t } = useLang();
  return (
    <footer className="desk-foot">
      <div className="desk-foot-text">
        {children && <p>{children}</p>}
        <p className="desk-legal">
          This is an unofficial Star Citizen fan project, not affiliated with the Cloud Imperium group of companies.
          Star Citizen®, Roberts Space Industries® and Cloud Imperium® are registered trademarks of Cloud Imperium Rights LLC.{' '}
          <a href={PRIVACY_URL} target="_blank" rel="noreferrer">{t('Privacidad y datos', 'Privacy and data')}</a>
        </p>
      </div>
    </footer>
  );
}

/**
 * Configuración inicial (obligatoria): carpeta de Star Citizen y token de UEX.
 * Hasta que el token no esté guardado no aparece el código para emparejar el tablet.
 */
function Setup({ info, chooseDir, choosing, dirMsg }: { info: DesktopInfo; chooseDir: () => void; choosing: boolean; dirMsg: string | null }) {
  const { t } = useLang();
  const [token, setToken] = useState('');
  const [state, setState] = useState<{ k: 'idle' | 'saving' | 'saved' | 'error'; msg?: string }>({ k: 'idle' });

  const save = async () => {
    setState({ k: 'saving' });
    try {
      const res = await fetch('/api/trade/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });
      const body = (await res.json().catch(() => null)) as { error?: string } | null;
      if (!res.ok) throw new Error(body?.error ?? t('No se ha podido guardar el token.', "Couldn't save the token."));
      // La ventana se refresca sola en unos segundos y pasa al código QR.
      setState({ k: 'saved' });
      setToken('');
    } catch (err) {
      setState({ k: 'error', msg: (err as Error).message });
    }
  };

  return (
    <div className="desk">
      <header className="desk-head setup">
        <img className="org-logo" src={logo} alt="Space Cowboys" width={56} height={48} />
        <div>
          <h1>CommandGlass</h1>
          <p className="faint">{t('Configuración inicial', 'Initial setup')} · {info.version}</p>
        </div>
        <div style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 14 }}>
          <LangSwitch />
          <MadeByCommunity />
        </div>
      </header>

      <main className="setup">
        <section className={`panel setup-step ${info.gameDirFound ? 'done' : 'warn'}`} aria-label={t('Paso 1: Star Citizen', 'Step 1: Star Citizen')}>
          <div className="setup-num" aria-hidden>{info.gameDirFound ? <CheckCircle2 size={18} /> : '1'}</div>
          <div className="setup-body">
            <div className="label"><Radio size={14} aria-hidden /> Star Citizen</div>
            {info.gameDirFound ? (
              <>
                <div className="desk-ok">{t('Juego encontrado', 'Game found')}</div>
                <div className="desk-path">{info.gameDir}</div>
              </>
            ) : (
              <>
                <div className="desk-bad"><TriangleAlert size={18} aria-hidden /> {t('No encuentro Star Citizen', "Can't find Star Citizen")}</div>
                <GameDirHint />
              </>
            )}
            {bridge && (
              <button className="chip desk-btn" onClick={chooseDir} disabled={choosing}>
                <FolderSearch size={15} aria-hidden /> {info.gameDirFound ? t('Cambiar carpeta…', 'Change folder…') : t('Elegir carpeta…', 'Choose folder…')}
              </button>
            )}
            {dirMsg && <div className="sub" role="status">{dirMsg}</div>}
          </div>
        </section>

        <section className="panel setup-step current" aria-label={t('Paso 2: token de UEX', 'Step 2: UEX token')}>
          <div className="setup-num" aria-hidden>2</div>
          <div className="setup-body">
            <div className="label"><KeyRound size={14} aria-hidden /> {t('Tu token de UEX', 'Your UEX token')}</div>
            <div className="sub">
              {t('CommandGlass usa', 'CommandGlass uses')} <strong>UEX</strong>{' '}
              {t(
                'para los precios de mercancías y las rutas de comercio. Cada piloto usa su propio token: es gratis y se guarda solo en este PC.',
                "for commodity prices and trade routes. Each pilot uses their own token: it's free and stored only on this PC.",
              )}
            </div>
            <ol className="desk-steps setup-how">
              <li>
                {t('Entra en', 'Sign in to')}{' '}
                <a href="https://uexcorp.space" target="_blank" rel="noreferrer">uexcorp.space <ExternalLink size={13} aria-hidden /></a>{' '}
                {t('con tu cuenta (o créala).', 'with your account (or create one).')}
              </li>
              <li>
                {t('Abre', 'Open')}{' '}
                <a href={UEX_TOKEN_URL} target="_blank" rel="noreferrer">uexcorp.space/api/apps <ExternalLink size={13} aria-hidden /></a>
                {t(': ahí está tu ', ': your ')}
                <strong>Bearer Token</strong>
                {t('. No hace falta crear ninguna aplicación.', " is there. You don't need to create an app.")}
              </li>
              <li>{t('Pulsa el ojo para verlo, cópialo y pégalo aquí. Es siempre el mismo.', 'Click the eye to show it, copy it and paste it here. It never changes.')}</li>
            </ol>
            <form
              className="setup-form"
              onSubmit={(e) => {
                e.preventDefault();
                void save();
              }}
            >
              <label className="note-label" htmlFor="setup-token">{t('Token de UEX', 'UEX token')}</label>
              <div className="toolbar">
                <input
                  id="setup-token"
                  className="search plain"
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder={t('Pega aquí tu token', 'Paste your token here')}
                  value={token}
                  onChange={(e) => (setToken(e.target.value), setState({ k: 'idle' }))}
                  aria-invalid={state.k === 'error'}
                  aria-describedby={state.k === 'error' ? 'setup-token-err' : undefined}
                  autoFocus
                />
                <button className="chip on" type="submit" disabled={!token.trim() || state.k === 'saving' || state.k === 'saved'}>
                  {state.k === 'saving' ? t('Comprobando con UEX…', 'Checking with UEX…') : t('Comprobar y guardar', 'Check and save')}
                </button>
              </div>
              {state.k === 'error' && <div id="setup-token-err" className="pad-msg err" role="alert">{state.msg}</div>}
              {state.k === 'saved' && (
                <div className="desk-ok" role="status">
                  <CheckCircle2 size={16} aria-hidden /> {t('Token guardado. Abriendo el código del tablet…', 'Token saved. Opening the tablet code…')}
                </div>
              )}
            </form>
          </div>
        </section>

        <section className="panel setup-step locked" aria-label={t('Paso 3: tablet', 'Step 3: tablet')}>
          <div className="setup-num" aria-hidden>3</div>
          <div className="setup-body">
            <div className="label"><Tablet size={14} aria-hidden /> {t('Tu tablet', 'Your tablet')}</div>
            <div className="sub">{t('En cuanto guardes el token verás el código para emparejar el tablet.', "As soon as you save the token, you'll see the code to pair your tablet.")}</div>
          </div>
        </section>
      </main>

      <CommunityFooter />
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LangProvider>
      <Desktop />
    </LangProvider>
  </StrictMode>,
);
