import { Maximize, MoreVertical, Share, SquarePlus, X } from 'lucide-react';
import { useState } from 'react';
import { canFullscreen, enterFullscreen, isStandalone, platform } from '../fullscreen.tsx';
import { useLang } from '../lang.tsx';

/**
 * Lo que sale la primera vez que se abre CommandGlass en el navegador del tablet, para quitar sus barras.
 * - iPad: «Añadir a pantalla de inicio». El gesto lo tiene que hacer la persona, aquí solo se le enseña dónde tocar.
 * - Android: un botón que la pone a pantalla completa. El icono de la pantalla de inicio es solo un acceso directo (ver fullscreen.tsx).
 * Si ya se abre como app, no sale.
 */

/** Android lleva la suya: quien cerró la guía antigua, que prometía una app, ve esta una vez. */
const KEY = platform() === 'android' ? 'cg-fullscreen-guide-dismissed' : 'cg-install-guide-dismissed';

function dismissed(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function InstallGuide() {
  const { t } = useLang();
  const [open, setOpen] = useState(() => !isStandalone() && platform() !== 'other' && !dismissed());
  if (!open) return null;
  const p = platform();
  const fullscreen = canFullscreen();

  const close = () => {
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* sin almacenamiento: volverá a salir la próxima vez */
    }
    setOpen(false);
  };

  return (
    <div className="install-guide" role="dialog" aria-modal="true" aria-labelledby="install-title">
      <div className="panel install-card">
        <button className="install-close" onClick={close} aria-label={t('Cerrar la guía', 'Close the guide')}>
          <X size={18} aria-hidden />
        </button>
        <div className="label">{t('Primera vez en este tablet', 'First time on this tablet')}</div>
        {p === 'ios' ? (
          <>
            <h2 id="install-title">{t('Instala CommandGlass como app', 'Install CommandGlass as an app')}</h2>
            <p className="sub">
              {t(
                'Así se abre a pantalla completa, sin barras del navegador, y lo tienes a un toque.',
                "It opens full screen, without browser bars, and it's always one tap away.",
              )}
            </p>
            <ol className="install-steps">
              <li>
                {t('Toca', 'Tap')} <strong>{t('Compartir', 'Share')}</strong>{' '}
                <Share size={18} aria-label={t('(el cuadrado con la flecha)', '(the square with the arrow)')} />{' '}
                {t('arriba a la derecha, junto a la barra de direcciones.', 'at the top right, next to the address bar.')}
              </li>
              <li>
                {t('Elige', 'Choose')} <strong>{t('Añadir a pantalla de inicio', 'Add to Home Screen')}</strong> <SquarePlus size={18} aria-hidden />.{' '}
                {t('Si no lo ves, desliza la lista hacia abajo.', "If you don't see it, scroll down the list.")}
              </li>
              <li>
                {t('Toca', 'Tap')} <strong>{t('Añadir', 'Add')}</strong> {t('y abre CommandGlass desde su icono.', 'and open CommandGlass from its icon.')}
              </li>
            </ol>
          </>
        ) : (
          <>
            <h2 id="install-title">{fullscreen ? t('Ponlo a pantalla completa', 'Go full screen') : t('Ten CommandGlass a mano', 'Keep CommandGlass handy')}</h2>
            {fullscreen && (
              <p className="sub">
                {t(
                  'Se quitan las barras del navegador. Si recargas o sales sin querer, vuelve con el siguiente toque.',
                  'It hides the browser bars. If you reload or leave by accident, it comes back with your next tap.',
                )}
              </p>
            )}
            <ul className="install-steps">
              {fullscreen && (
                <li>
                  {t('Para salir o volver a entrar, toca', 'To leave or go back in, tap')} <Maximize size={18} aria-label={t('el botón de pantalla completa', 'the full screen button')} />{' '}
                  {t('arriba, junto al idioma.', 'at the top, next to the language.')}
                </li>
              )}
              <li>
                {t('Para tenerlo a mano: menú', 'To keep it handy: menu')} <MoreVertical size={18} aria-label={t('(los tres puntos)', '(the three dots)')} /> →{' '}
                <strong>{t('Añadir a pantalla de inicio', 'Add to Home screen')}</strong>. {t('Se abre en el navegador.', 'It opens in the browser.')}
              </li>
            </ul>
          </>
        )}
        <div className="install-actions">
          {fullscreen ? (
            <>
              <button className="chip" onClick={close}>{t('Ahora no', 'Not now')}</button>
              <button
                className="chip on"
                onClick={() => {
                  enterFullscreen();
                  close();
                }}
              >
                <Maximize size={16} aria-hidden /> {t('Poner a pantalla completa', 'Go full screen')}
              </button>
            </>
          ) : (
            <button className="chip on" onClick={close}>{t('Entendido', 'Got it')}</button>
          )}
        </div>
      </div>
      {p === 'ios' && <div className="install-arrow" aria-hidden>↑</div>}
    </div>
  );
}
