import { Maximize, Minimize } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useLang } from './lang.tsx';

/**
 * Pantalla completa en Android.
 *
 * El tablet abre CommandGlass por http en la red local, y Chrome solo instala como app las webs con https: con las
 * demás, «Añadir a pantalla de inicio» crea un acceso directo que siempre se abre en una pestaña, con sus barras.
 * La pantalla completa del navegador sí funciona con http, pero solo se puede pedir tras un toque y se pierde al
 * recargar o con el gesto de volver. Por eso se recuerda y vuelve en el siguiente toque; solo el botón la quita.
 * En el iPad no hace falta: abierta desde la pantalla de inicio ya va sin barras.
 *
 * Idea de @kp1304 (https://github.com/robertogeek/CommandGlass/pull/7).
 */

const KEY = 'cg-fullscreen';

export type Platform = 'ios' | 'android' | 'other';

/** En tablets grandes, Chrome pide la versión de escritorio y se presenta como Linux: lo delata la pantalla táctil. */
export function platform(): Platform {
  const ua = navigator.userAgent;
  const touch = navigator.maxTouchPoints > 1;
  if (/iPad|iPhone/.test(ua) || (/Macintosh/.test(ua) && touch)) return 'ios';
  if (/Android/.test(ua) || (/Linux/.test(ua) && touch)) return 'android';
  return 'other';
}

/** Abierta como app, sin barras del navegador. */
export function isStandalone(): boolean {
  return window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
}

export const canFullscreen = (): boolean => platform() === 'android' && !isStandalone() && document.fullscreenEnabled === true;

function wanted(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

function setWanted(on: boolean) {
  try {
    if (on) localStorage.setItem(KEY, '1');
    else localStorage.removeItem(KEY);
  } catch {
    /* sin almacenamiento: no se recuerda al recargar */
  }
}

const request = () =>
  void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {
    /* el navegador no la ha dejado: se vuelve a pedir en el siguiente toque */
  });

/** Hay que llamarla desde un toque. */
export function enterFullscreen() {
  setWanted(true);
  if (!document.fullscreenElement) request();
}

function leaveFullscreen() {
  setWanted(false);
  if (document.fullscreenElement) void document.exitFullscreen().catch(() => {});
}

/**
 * Si se dejó puesta, la recupera en el primer toque. Escucha `click` y no `pointerup`: así, en Mandos, la pantalla no
 * cambia de tamaño mientras se mantiene pulsado un botón. El de pantalla completa queda fuera: decide él.
 */
export function startFullscreenKeeper() {
  if (!canFullscreen()) return;
  window.addEventListener(
    'click',
    (e) => {
      if (!wanted() || document.fullscreenElement) return;
      if (e.target instanceof Element && e.target.closest('.fullscreen-btn')) return;
      request();
    },
    { capture: true },
  );
}

/** Botón de la cabecera, junto al idioma. Solo sale en Android. */
export function FullscreenButton() {
  const { t } = useLang();
  const [on, setOn] = useState(() => !!document.fullscreenElement);
  useEffect(() => {
    const sync = () => setOn(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);
  if (!canFullscreen()) return null;

  const label = on ? t('Salir de pantalla completa', 'Exit full screen') : t('Poner a pantalla completa', 'Go full screen');
  const Icon = on ? Minimize : Maximize;
  return (
    <button type="button" className={`fullscreen-btn ${on ? 'on' : ''}`} onClick={on ? leaveFullscreen : enterFullscreen} aria-label={label} title={label}>
      <Icon size={20} strokeWidth={1.6} aria-hidden />
    </button>
  );
}
