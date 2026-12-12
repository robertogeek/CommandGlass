import { Check, Rocket, RotateCcw, X, Zap } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { hhmm, n } from './format.ts';
import { useLang } from './lang.tsx';
import { getJson, postJson, useLive } from './live.tsx';

/** Naves que has perdido hoy y la cuenta atrás de su reclamación (server/src/store/claims.ts). */

export interface LostShip {
  vehicleId: string;
  ship: string;
  lostAt: string;
  /** Minutos y coste según la wiki; null si no tiene la nave. */
  insurance: { claim: number | null; expedite: number | null; expediteCost: number | null } | null;
  claim: { fast: boolean; startedAt: string; readyAt: string } | null;
}

export function useClaims(): { list: LostShip[]; act: (id: string, action: 'start' | 'cancel' | 'dismiss', fast?: boolean) => void } {
  const { liveEvents } = useLive();
  const [list, setList] = useState<LostShip[]>([]);
  // Se vuelve a pedir al perder una nave o subir a otra, y cada 15 s por si la pones en marcha desde otra pantalla.
  const last = liveEvents.find((e) => e.type === 'combat.vehicle_destroyed' || e.type === 'ship.boarded')?.id ?? 0;
  useEffect(() => {
    const load = () => void getJson<LostShip[]>('/api/claims').then(setList).catch(() => {});
    load();
    const timer = setInterval(load, 15_000);
    return () => clearInterval(timer);
  }, [last]);
  const act = useCallback((vehicleId: string, action: 'start' | 'cancel' | 'dismiss', fast = false) => {
    void postJson<LostShip[]>('/api/claims', { vehicleId, action, fast }).then(setList).catch(() => {});
  }, []);
  return { list, act };
}

const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
};
const mins = (m: number) => (m < 1 ? '<1' : String(Math.round(m)));

/** Una nave perdida: elegir cómo la reclamas, cuenta atrás y lista. La misma pieza en el tablet y en la cabina. */
export function ClaimRow({ l, act }: { l: LostShip; act: ReturnType<typeof useClaims>['act'] }) {
  const { t } = useLang();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (!l.claim) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [l.claim]);
  const ins = l.insurance;
  const dismiss = (
    <button type="button" className="claim-x" onClick={() => act(l.vehicleId, 'dismiss')} aria-label={t(`Quitar ${l.ship} de la lista`, `Remove ${l.ship} from the list`)}>
      <X size={18} aria-hidden />
    </button>
  );
  if (l.claim) {
    const total = Date.parse(l.claim.readyAt) - Date.parse(l.claim.startedAt);
    const rest = Date.parse(l.claim.readyAt) - now;
    const ready = rest <= 0;
    return (
      <div className={`claim ${ready ? 'ready' : ''}`}>
        <div className="claim-head">
          <strong>{l.ship}</strong>
          {ready ? dismiss : (
            <button type="button" className="claim-x" onClick={() => act(l.vehicleId, 'cancel')} aria-label={t('Anular la cuenta atrás', 'Cancel the countdown')}>
              <RotateCcw size={17} aria-hidden />
            </button>
          )}
        </div>
        <div className="claim-clock" role="timer">
          {ready ? <><Check size={22} aria-hidden /> {t('Lista', 'Ready')}</> : clock(rest)}
          {!ready && <small>{t(`a las ${hhmm(l.claim.readyAt)}`, `at ${hhmm(l.claim.readyAt)}`)}</small>}
        </div>
        <span className="claim-track" aria-hidden><i style={{ width: `${Math.max(0, Math.min(100, 100 - (100 * rest) / total))}%` }} /></span>
      </div>
    );
  }
  return (
    <div className="claim">
      <div className="claim-head">
        <strong>{l.ship}</strong>
        <span className="faint">{hhmm(l.lostAt)}</span>
        {dismiss}
      </div>
      {ins?.claim ? (
        <div className="claim-go">
          <button type="button" className="chip" onClick={() => act(l.vehicleId, 'start')}>
            <Rocket size={16} aria-hidden /> {t('Reclamada', 'Claimed')} <span className="claim-min">{mins(ins.claim)} min</span>
          </button>
          {ins.expedite && (
            <button type="button" className="chip" onClick={() => act(l.vehicleId, 'start', true)}>
              <Zap size={16} aria-hidden /> {t('Urgente', 'Expedited')} <span className="claim-min">{mins(ins.expedite)} min</span>{ins.expediteCost ? <span className="claim-cost"> · {n(ins.expediteCost)} aUEC</span> : null}
            </button>
          )}
        </div>
      ) : (
        <div className="sub">{t('La wiki no dice cuánto tarda esta nave.', "The wiki doesn't say how long this ship takes.")}</div>
      )}
    </div>
  );
}
