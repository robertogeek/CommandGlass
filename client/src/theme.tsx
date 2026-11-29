import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { THEME_IDS, isThemePreference, type ThemePreference, type ThemeState } from '../../shared/theme.ts';
import { useLang } from './lang.tsx';
import originalLogo from './assets/space-cowboys.png';
import rsiLogo from './assets/rsi-logo.svg';
import anvilLogo from './assets/anvil-logo.svg';
import greyLogo from './assets/grey-logo.svg';
import drakeLogo from './assets/drake-logo.svg';
import './themes.css';

const logos = { CommandGlass: originalLogo, RSI: rsiLogo, Anvil: anvilLogo, Grey: greyLogo, Drake: drakeLogo };
const labels = { CommandGlass: 'CommandGlass', RSI: 'RSI', Anvil: 'Anvil', Grey: "Grey's Market", Drake: 'Drake' };
const ThemeContext = createContext<{
  state: ThemeState; saving: boolean; error: boolean; choose: (preference: ThemePreference) => Promise<void>;
} | null>(null);

async function requestTheme(preference?: ThemePreference): Promise<ThemeState> {
  const response = await fetch('/api/theme', {
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
    ...(preference ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ preference }) } : {}),
  });
  if (!response.ok) throw new Error(`Theme: ${response.status}`);
  const state: ThemeState = await response.json();
  if (!isThemePreference(state.preference) || !THEME_IDS.includes(state.theme)) throw new Error('Invalid theme response');
  return state;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<ThemeState>({ preference: 'CommandGlass', theme: 'CommandGlass' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  const revision = useRef(0);
  const writing = useRef(false);
  useEffect(() => {
    let alive = true;
    let timer: ReturnType<typeof setTimeout>;
    async function poll() {
      const current = revision.current;
      try {
        if (!writing.current) {
          const next = await requestTheme();
          if (alive && current === revision.current) setState(next);
        }
      } catch { /* Keep the last acknowledged theme during disconnections; retry. */ }
      if (alive) timer = setTimeout(poll, 1000);
    }
    void poll();
    return () => { alive = false; clearTimeout(timer); };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = state.theme;
    return () => { delete document.documentElement.dataset.theme; };
  }, [state.theme]);
  async function choose(preference: ThemePreference) {
    if (writing.current) return;
    revision.current++;
    writing.current = true;
    setSaving(true);
    setError(false);
    try { setState(await requestTheme(preference)); }
    catch { setError(true); }
    finally { writing.current = false; setSaving(false); }
  }
  return <ThemeContext.Provider value={{ state, saving, error, choose }}>{children}</ThemeContext.Provider>;
}

function useTheme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('ThemeProvider required');
  return value;
}

export function ThemeSelector() {
  const { state, choose, saving, error } = useTheme();
  const { t } = useLang();
  return (
    <label className="theme-selector">
      <span>{t('Tema', 'Theme')}</span>
      <select className="select" value={state.preference} disabled={saving} onChange={(e) => {
        if (isThemePreference(e.target.value)) void choose(e.target.value);
      }} title={t('Auto sigue el fabricante de la nave por telemetría.', 'Auto follows the ship manufacturer via telemetry.')}>
        {THEME_IDS.map((id) => <option key={id} value={id}>{labels[id]}</option>)}
        <option value="Auto">Auto</option>
      </select>
      {error && <span role="alert">{t('No se pudo guardar el tema.', 'Could not save the theme.')}</span>}
    </label>
  );
}

/** Keep upstream's logo slots and responsive sizing. */
export function ThemeLogo({ width, height, decorative = false }: { width?: number; height?: number; decorative?: boolean }) {
  const { state: { theme } } = useTheme();
  return <img className={`org-logo${theme === 'CommandGlass' ? '' : ' theme-logo'}`} src={logos[theme]}
    alt={decorative ? '' : theme === 'CommandGlass' ? 'Space Cowboys' : labels[theme]} width={width} height={height} />;
}
