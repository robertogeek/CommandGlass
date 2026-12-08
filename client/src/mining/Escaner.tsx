import { AlertTriangle, Check, Delete, Factory, MapPin, Radar } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { dec, n } from '../format.ts';
import { useLang } from '../lang.tsx';
import { composition, knownDeposits, METHOD, RARITY, rarityOf, type MDeposit, type MElement, type MiningResponse, type MSpot, type Scan } from './data.ts';
import { identify, type Match } from './identify.ts';
import './mining.css';

/**
 * Escáner de firmas: tecleas la firma que ves en el HUD al hacer ping y dice qué roca es y cuántas hay.
 * El juego no apunta el escaneo en ningún registro: por eso se teclea.
 */
export function Escaner({
  res,
  spot,
  onSave,
  compact = false,
  recent = [],
}: {
  res: MiningResponse;
  spot: MSpot | null;
  onSave?: (rs: number) => void;
  /** En la cabina: teclado a la izquierda y resultado resumido. */
  compact?: boolean;
  /** Últimos escaneos guardados: en la cabina, sin nada tecleado, se recuperan con un toque. */
  recent?: Scan[];
}) {
  const { t } = useLang();
  const [digits, setDigits] = useState('');
  const [pick, setPick] = useState(0);
  const rs = Number(digits) || 0;
  const deposits = res.data?.deposits ?? [];
  const matches = useMemo(() => (rs >= 1000 ? identify(rs, deposits, { spot, known: knownDeposits(res) }) : []), [rs, deposits, spot, res]);
  useEffect(() => setPick(0), [rs]);

  const press = (k: string) => {
    if (k === 'del') setDigits((d) => d.slice(0, -1));
    else if (k === 'clear') setDigits('');
    else if (k === 'ok') {
      if (rs > 0) onSave?.(rs);
      setDigits('');
    } else setDigits((d) => (d.length < 6 ? (d + k).replace(/^0+/, '') : d));
  };
  // También con teclado físico (tablet con funda o la Edge con teclado delante).
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
      else if (e.key === 'Escape') press('clear');
      else if (e.key === 'Enter') press('ok');
      else return;
      e.preventDefault();
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });

  const m = matches[pick] ?? null;
  return (
    <div className={`mn-scan ${compact ? 'compact' : ''}`}>
      <div className="mn-pad-col">
        <div className={`mn-display ${digits ? '' : 'empty'}`} aria-live="polite">
          <small>{t('Firma (RS)', 'Signature (RS)')}</small>
          <strong>{digits ? n(rs) : '—'}</strong>
        </div>
        <div className="mn-keys" role="group" aria-label={t('Teclado de la firma', 'Signature keypad')}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((k) => (
            <button key={k} type="button" className="mn-key" onClick={() => press(k)}>
              {k}
            </button>
          ))}
          <button type="button" className="mn-key fn" onClick={() => press('del')} onDoubleClick={() => press('clear')} aria-label={t('Borrar', 'Delete')}>
            <Delete size={26} strokeWidth={1.6} aria-hidden />
          </button>
          <button type="button" className="mn-key" onClick={() => press('0')}>
            0
          </button>
          <button type="button" className="mn-key ok" onClick={() => press('ok')} disabled={!rs || !onSave} aria-label={t('Guardar en el historial', 'Save to history')}>
            <Check size={28} strokeWidth={2} aria-hidden />
          </button>
        </div>
      </div>
      <div className="mn-result">
        {!digits ? (
          <>
            <div className="mn-hint">
              <Radar size={compact ? 44 : 40} strokeWidth={1.3} aria-hidden />
              <p>
                {t(
                  'Haz ping en modo escáner, apunta a la roca y teclea la cifra que sale junto a ella. Si hay varias rocas juntas, la cifra es la suma.',
                  'Ping in scan mode, point at the rock and type the number shown next to it. If several rocks are together, the number is their sum.',
                )}
              </p>
            </div>
            {compact && recent.length > 0 && (
              <div className="mn-recent" aria-label={t('Últimos escaneos', 'Latest scans')}>
                <small>{t('Últimos escaneos', 'Latest scans')}</small>
                {recent.slice(0, 4).map((s) => {
                  const best = identify(s.rs, deposits, { spot, known: knownDeposits(res) })[0];
                  return (
                    <button key={s.at} type="button" onClick={() => setDigits(String(s.rs))}>
                      <b>{n(s.rs)}</b>
                      <span>{best ? `${best.count}× ${t(best.name)}` : t('Sin identificar', 'Unknown')}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        ) : rs < 1000 ? (
          <div className="mn-hint faint">{t('Sigue tecleando…', 'Keep typing…')}</div>
        ) : !m ? (
          <div className="mn-hint">
            <p>
              {t(
                'No es la firma de ninguna roca conocida (ni sumando hasta 10 iguales). Revisa la cifra: puede ser una nave, un pecio o rocas de tipos distintos juntas.',
                "That isn't the signature of any known rock (even adding up to 10 of the same kind). Check the number: it may be a ship, a wreck or different rocks together.",
              )}
            </p>
          </div>
        ) : (
          <>
            <MatchCard m={m} res={res} compact={compact} />
            {matches.length > 1 && (
              <div className="mn-alts" role="tablist" aria-label={t('Otras posibilidades', 'Other possibilities')}>
                <span className="faint">{t('También puede ser:', 'Could also be:')}</span>
                {matches.slice(0, (compact ? 5 : 8) + 1).map((x, i) =>
                  i === pick ? null : (
                    <button key={`${x.ids[0]}-${x.count}`} type="button" className="chip" onClick={() => setPick(i)}>
                      {x.count}× {t(x.name)}
                      {x.local ? <span className="chip-n"> · {t('aquí', 'here')}</span> : null}
                    </button>
                  ),
                )}
                {matches.length > (compact ? 6 : 9) && <span className="faint">{t(`y ${matches.length - (compact ? 6 : 9)} más`, `and ${matches.length - (compact ? 6 : 9)} more`)}</span>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Lo que es esa firma: cuántas rocas, de qué, qué llevan y cuánto valen. */
export function MatchCard({ m, res, compact = false }: { m: Match; res: MiningResponse; compact?: boolean }) {
  const { t } = useLang();
  const deposits = res.data?.deposits ?? [];
  const els = new Map((res.data?.elements ?? []).map((e) => [e.id, e]));
  const dep = deposits.find((d) => d.id === m.ids[0]) as MDeposit;
  const parts = composition(dep);
  const main = els.get(parts[0]?.el ?? '') as MElement | undefined;
  const rarity = rarityOf(dep.id);
  const price = main ? (res.market?.prices[main.key]?.refined ?? res.market?.prices[main.key]?.raw ?? null) : null;
  const best = main
    ? (res.market?.refineries ?? [])
        .map((r) => ({ station: r.station, v: r.yields[main.key] }))
        .filter((r) => typeof r.v === 'number' && r.v > 0)
        .sort((a, b) => b.v! - a.v!)
        .slice(0, compact ? 2 : 3)
    : [];
  return (
    <article className="mn-card">
      <header>
        <span className="mn-count">{m.count}×</span>
        <div>
          <h3>{t(m.name)}</h3>
          <div className="mn-tags">
            <span className="badge muted">{t(METHOD[m.method])}</span>
            {rarity && <span className={`badge rar-${rarity.toLowerCase()}`}>{t(RARITY[rarity]!)}</span>}
            <span className="badge muted">{t(`${n(m.rs)} por roca`, `${n(m.rs)} per rock`)}</span>
            {!m.exact && <span className="badge amber">{t(`Diferencia ${n(m.delta)}`, `Off by ${n(m.delta)}`)}</span>}
            {m.local ? (
              <span className="badge green">
                <MapPin size={12} aria-hidden /> {t(`Aquí ${Math.round(m.local * 100)} %`, `Here ${Math.round(m.local * 100)}%`)}
              </span>
            ) : null}
          </div>
        </div>
      </header>
      {main?.volatile && (
        <div className="mn-warn">
          <AlertTriangle size={16} aria-hidden />
          {t('Volátil: se degrada en la bodega. Llévalo a refinar cuanto antes.', 'Volatile: it degrades in the hold. Get it refined as soon as possible.')}
        </div>
      )}
      <div className="mn-stats">
        {main && <Meter label={t('Inestabilidad', 'Instability')} value={main.instability / 10} text={n(main.instability)} />}
        {main && <Meter label={t('Resistencia', 'Resistance')} value={main.resistance * 100} text={`${Math.round(main.resistance * 100)} %`} />}
        {price && (
          <div className="mn-stat">
            <small>{t('Mejor venta', 'Best sale')}</small>
            <strong>
              {n(price.price)} <em>aUEC/SCU</em>
            </strong>
            {!compact && <span className="faint">{price.terminal}</span>}
          </div>
        )}
        {main?.quality && (
          <div className="mn-stat">
            <small>{t('Calidad', 'Quality')}</small>
            <strong>
              {n(main.quality.min)}–{n(main.quality.max)}
            </strong>
          </div>
        )}
      </div>
      <div className="mn-comp">
        {parts.map((p) => {
          const e = els.get(p.el);
          return (
            <div key={p.el} className="mn-comp-row">
              <span>{e ? t(e.name) : p.el}</span>
              <span className="mn-comp-bar" aria-hidden>
                <span style={{ left: `${p.min}%`, width: `${Math.max(2, p.max - p.min)}%` }} />
              </span>
              <span className="faint">
                {dec(p.min, 0)}–{dec(p.max, 0)} %{p.prob < 1 ? ` · ${t(`${Math.round(p.prob * 100)} % de las veces`, `${Math.round(p.prob * 100)}% of the time`)}` : ''}
              </span>
            </div>
          );
        })}
      </div>
      {best.length > 0 && (
        <div className="mn-refine">
          <Factory size={14} aria-hidden />
          {best.map((r) => (
            <span key={r.station}>
              {r.station} <b>+{r.v} %</b>
            </span>
          ))}
        </div>
      )}
    </article>
  );
}

export function Meter({ label, value, text }: { label: string; value: number; text: string }) {
  const tone = value >= 75 ? 'bad' : value >= 45 ? 'warn' : 'ok';
  return (
    <div className="mn-stat">
      <small>{label}</small>
      <strong>{text}</strong>
      <span className="mn-meter" aria-hidden>
        <span className={tone} style={{ width: `${Math.max(3, Math.min(100, value))}%` }} />
      </span>
    </div>
  );
}
