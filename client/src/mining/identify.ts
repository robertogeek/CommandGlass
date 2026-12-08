/**
 * Qué roca es una firma de radar. En el juego, la firma de un racimo es la suma de sus rocas: 3170 es una roca de
 * Quantainium y 6340, dos. Función pura (sin navegador) para el tablet, la Edge y los tests.
 */

export type Method = 'ship' | 'roc' | 'fps';

export interface DepositLike {
  id: string;
  name: { en: string; es: string };
  method: Method;
  rs: number;
}
export interface SpotLike {
  groups: { method: Method; items: { deposit: string; share: number }[] }[];
}

export interface Match {
  /** Ids de los tipos de roca con esa misma firma y nombre (superficie y asteroide, por ejemplo). */
  ids: string[];
  name: { en: string; es: string };
  method: Method;
  /** Firma de una roca. */
  rs: number;
  /** Rocas en el racimo. */
  count: number;
  /** Diferencia entre lo tecleado y count × rs. */
  delta: number;
  exact: boolean;
  /** Probabilidad en el sitio actual (0–1), si se sabe y sale allí. */
  local: number | null;
}

/** Tipos de roca con la misma firma, nombre y método se tratan como uno solo. */
export function groupDeposits<T extends DepositLike>(deposits: T[]): { ids: string[]; name: T['name']; method: Method; rs: number }[] {
  const out = new Map<string, { ids: string[]; name: T['name']; method: Method; rs: number }>();
  for (const d of deposits) {
    const k = `${d.method}|${d.rs}|${d.name.en}`;
    const g = out.get(k);
    if (g) g.ids.push(d.id);
    else out.set(k, { ids: [d.id], name: d.name, method: d.method, rs: d.rs });
  }
  return [...out.values()];
}

/**
 * Candidatos para una firma: primero los exactos; si no hay, los que se quedan a menos de un 1 %.
 * Con el sitio actual, primero lo que sale allí.
 */
export function identify(
  rs: number,
  deposits: DepositLike[],
  opts: { spot?: SpotLike | null; maxCount?: number; /** Rocas que salen en algún sitio fijo: van antes que las raras. */ known?: Set<string> } = {},
): Match[] {
  if (!Number.isFinite(rs) || rs <= 0) return [];
  const max = opts.maxCount ?? 10;
  const local = new Map<string, number>();
  for (const g of opts.spot?.groups ?? []) for (const it of g.items) local.set(it.deposit, Math.max(local.get(it.deposit) ?? 0, it.share));
  const out: Match[] = [];
  for (const g of groupDeposits(deposits)) {
    for (let n = 1; n <= max; n++) {
      const delta = rs - n * g.rs;
      if (Math.abs(delta) > rs * 0.01) continue;
      const here = g.ids.map((id) => local.get(id) ?? 0).reduce((a, b) => Math.max(a, b), 0);
      out.push({ ids: g.ids, name: g.name, method: g.method, rs: g.rs, count: n, delta, exact: delta === 0, local: opts.spot ? here || null : null });
    }
  }
  const exact = out.filter((m) => m.exact);
  const list = exact.length ? exact : out;
  const known = (m: Match) => (opts.known && m.ids.some((id) => opts.known!.has(id)) ? 1 : 0);
  return list.sort((a, b) => (b.local ?? 0) - (a.local ?? 0) || known(b) - known(a) || Math.abs(a.delta) - Math.abs(b.delta) || a.count - b.count || a.rs - b.rs);
}

/** Firmas de 1 a n rocas («chuleta»). */
export function multiples(rs: number, n = 10): number[] {
  return Array.from({ length: n }, (_, i) => rs * (i + 1));
}
