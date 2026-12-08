/**
 * Lector de DataCore (Data/Game2.dcb dentro de Data.p4k): la base de datos del juego con las definiciones de
 * objetos, rocas, refinerías, misiones… Solo lectura y en memoria: el .dcb se saca con extractFromP4k().
 *
 * Formato (versiones 5 a 8): cabecera con recuentos → definiciones de estructuras, propiedades, enums, mapas de
 * datos y registros → tablas de valores (arrays) → dos bloques de texto (valores y nombres) → instancias de cada
 * estructura, una detrás de otra en el orden de los mapas de datos.
 */

export type DcValue = null | boolean | number | bigint | string | DcObject | DcRef | DcValue[];
export interface DcObject {
  __type: string;
  [k: string]: DcValue;
}
/** Referencia a otro registro (por su GUID) o puntero débil a una instancia: se resuelven aparte. */
export interface DcRef {
  __ref?: string;
  __weak?: [number, number];
}

interface StructDef {
  name: string;
  parent: number;
  attrCount: number;
  firstAttr: number;
  size: number;
}
interface PropDef {
  name: string;
  struct: number;
  type: number;
  conv: number;
}
export interface DcRecord {
  name: string;
  file: string;
  struct: number;
  id: string;
  instance: number;
}

const T = {
  Boolean: 0x01,
  SByte: 0x02,
  Int16: 0x03,
  Int32: 0x04,
  Int64: 0x05,
  Byte: 0x06,
  UInt16: 0x07,
  UInt32: 0x08,
  UInt64: 0x09,
  String: 0x0a,
  Single: 0x0b,
  Double: 0x0c,
  Locale: 0x0d,
  Guid: 0x0e,
  Enum: 0x0f,
  Class: 0x10,
  Strong: 0x110,
  Weak: 0x210,
  Reference: 0x310,
} as const;

const NULL = 0xffffffff;

export class DataCore {
  readonly version: number;
  private readonly recSize: number;
  readonly structs: StructDef[] = [];
  readonly props: PropDef[] = [];
  readonly records: DcRecord[] = [];
  private readonly b: Buffer;
  private readonly arr: Record<string, number> = {};
  private readonly textOff: number;
  private readonly text2Off: number;
  private readonly structBase: number[] = [];
  private readonly propCache = new Map<number, PropDef[]>();
  private readonly byId = new Map<string, DcRecord>();
  private readonly strCache = new Map<number, string>();

  constructor(buf: Buffer) {
    this.b = buf;
    let p = 0;
    const u32 = () => {
      const v = buf.readUInt32LE(p);
      p += 4;
      return v;
    };
    u32();
    this.version = u32();
    if (this.version < 5 || this.version > 8) throw new Error(`DataCore: versión ${this.version} no soportada`);
    u32();
    u32();
    const n = {
      struct: u32(),
      prop: u32(),
      enum: u32(),
      mapping: u32(),
      record: u32(),
      bool: u32(),
      i8: u32(),
      i16: u32(),
      i32: u32(),
      i64: u32(),
      u8: u32(),
      u16: u32(),
      u32: u32(),
      u64: u32(),
      f32: u32(),
      f64: u32(),
      guid: u32(),
      str: u32(),
      locale: u32(),
      enumv: u32(),
      strong: u32(),
      weak: u32(),
      ref: u32(),
      enumOpt: u32(),
    };
    const textLen = u32();
    const text2Len = this.version >= 6 ? u32() : 0;
    this.recSize = this.version >= 8 ? 36 : 32;

    const structAt = p;
    p += n.struct * 16;
    const propAt = p;
    p += n.prop * 12;
    p += n.enum * 8;
    const mapAt = p;
    p += n.mapping * 8;
    const recAt = p;
    p += n.record * this.recSize;
    // Tablas de valores, en este orden.
    const tables: [string, number, number][] = [
      ['i8', n.i8, 1],
      ['i16', n.i16, 2],
      ['i32', n.i32, 4],
      ['i64', n.i64, 8],
      ['u8', n.u8, 1],
      ['u16', n.u16, 2],
      ['u32', n.u32, 4],
      ['u64', n.u64, 8],
      ['bool', n.bool, 1],
      ['f32', n.f32, 4],
      ['f64', n.f64, 8],
      ['guid', n.guid, 16],
      ['str', n.str, 4],
      ['locale', n.locale, 4],
      ['enumv', n.enumv, 4],
      ['strong', n.strong, 8],
      ['weak', n.weak, 8],
      ['ref', n.ref, 20],
      ['enumOpt', n.enumOpt, 4],
    ];
    for (const [k, count, size] of tables) {
      this.arr[k] = p;
      p += count * size;
    }
    this.textOff = p;
    p += textLen;
    this.text2Off = this.version >= 6 ? p : this.textOff;
    p += text2Len;

    for (let i = 0; i < n.struct; i++) {
      const o = structAt + i * 16;
      this.structs.push({
        name: this.name(buf.readUInt32LE(o)),
        parent: buf.readUInt32LE(o + 4),
        attrCount: buf.readUInt16LE(o + 8),
        firstAttr: buf.readUInt16LE(o + 10),
        size: buf.readUInt32LE(o + 12),
      });
    }
    for (let i = 0; i < n.prop; i++) {
      const o = propAt + i * 12;
      this.props.push({
        name: this.name(buf.readUInt32LE(o)),
        struct: buf.readUInt16LE(o + 4),
        type: buf.readUInt16LE(o + 6),
        conv: buf.readUInt16LE(o + 8),
      });
    }
    // Instancias: cada mapa (nº de instancias, estructura) va seguido en el bloque de datos.
    for (let i = 0; i < n.mapping; i++) {
      const o = mapAt + i * 8;
      const count = buf.readUInt32LE(o);
      const s = buf.readUInt32LE(o + 4);
      this.structBase[s] ??= p;
      p += count * this.structs[s]!.size;
    }
    if (p !== buf.length) throw new Error(`DataCore: tamaño inesperado (${p} ≠ ${buf.length})`);
    for (let i = 0; i < n.record; i++) {
      const o = recAt + i * this.recSize;
      // La versión 8 añade un campo (otro nombre) entre el fichero y la estructura.
      const x = this.recSize - 32;
      const r: DcRecord = {
        name: this.name(buf.readUInt32LE(o)),
        file: this.str(buf.readUInt32LE(o + 4)),
        struct: buf.readUInt32LE(o + 8 + x),
        id: this.guidAt(o + 12 + x),
        instance: buf.readUInt16LE(o + 28 + x),
      };
      this.records.push(r);
      this.byId.set(r.id, r);
    }
  }

  /** Texto de los valores (bloque 1). */
  str(off: number): string {
    return this.cstr(this.textOff + off);
  }
  /** Nombres de estructuras, propiedades y registros (bloque 2 desde la versión 6). */
  private name(off: number): string {
    return this.cstr(this.text2Off + off);
  }
  private cstr(at: number): string {
    const c = this.strCache.get(at);
    if (c !== undefined) return c;
    const end = this.b.indexOf(0, at);
    const s = this.b.toString('utf8', at, end < 0 ? at : end);
    this.strCache.set(at, s);
    return s;
  }
  private guidAt(o: number): string {
    return this.b.toString('hex', o, o + 16);
  }

  /** Registros cuyo fichero empieza por el prefijo (sin distinguir mayúsculas). */
  recordsIn(prefix: string): DcRecord[] {
    const p = prefix.toLowerCase();
    return this.records.filter((r) => r.file.toLowerCase().startsWith(p));
  }
  record(id: string): DcRecord | undefined {
    return this.byId.get(id);
  }
  structName(i: number): string {
    return this.structs[i]?.name ?? '?';
  }

  /** Lee un registro entero (con sus punteros fuertes, hasta la profundidad dada). */
  read(rec: DcRecord, depth = 12): DcObject {
    return this.instance(rec.struct, rec.instance, depth);
  }
  /** Lee el registro al que apunta una referencia. */
  follow(ref: DcValue, depth = 12): DcObject | null {
    const id = ref && typeof ref === 'object' && !Array.isArray(ref) ? (ref as DcRef).__ref : undefined;
    const r = id ? this.byId.get(id) : undefined;
    return r ? this.read(r, depth) : null;
  }

  private propsOf(s: number): PropDef[] {
    const c = this.propCache.get(s);
    if (c) return c;
    const chain: number[] = [];
    for (let i = s; i !== NULL && i < this.structs.length; i = this.structs[i]!.parent) chain.unshift(i);
    const out: PropDef[] = [];
    for (const i of chain) {
      const d = this.structs[i]!;
      for (let k = 0; k < d.attrCount; k++) out.push(this.props[d.firstAttr + k]!);
    }
    this.propCache.set(s, out);
    return out;
  }

  private instance(s: number, idx: number, depth: number): DcObject {
    const base = this.structBase[s];
    if (base === undefined) return { __type: this.structName(s) };
    return this.inline(s, base + idx * this.structs[s]!.size, depth).obj;
  }

  private inline(s: number, at: number, depth: number): { obj: DcObject; end: number } {
    const b = this.b;
    const obj: DcObject = { __type: this.structName(s) };
    let p = at;
    for (const pr of this.propsOf(s)) {
      if (pr.conv === 0) {
        if (pr.type === T.Class) {
          const r = this.inline(pr.struct, p, depth);
          obj[pr.name] = r.obj;
          p = r.end;
        } else {
          const [v, len] = this.scalarAt(pr, p, depth);
          obj[pr.name] = v;
          p += len;
        }
      } else {
        const count = b.readUInt32LE(p);
        const first = b.readUInt32LE(p + 4);
        p += 8;
        const list: DcValue[] = [];
        for (let i = 0; i < count; i++) list.push(this.arrayItem(pr, first + i, depth));
        obj[pr.name] = list;
      }
    }
    return { obj, end: p };
  }

  private scalarAt(pr: PropDef, p: number, depth: number): [DcValue, number] {
    const b = this.b;
    switch (pr.type) {
      case T.Boolean: return [b[p] !== 0, 1];
      case T.SByte: return [b.readInt8(p), 1];
      case T.Byte: return [b[p]!, 1];
      case T.Int16: return [b.readInt16LE(p), 2];
      case T.UInt16: return [b.readUInt16LE(p), 2];
      case T.Int32: return [b.readInt32LE(p), 4];
      case T.UInt32: return [b.readUInt32LE(p), 4];
      case T.Int64: return [b.readBigInt64LE(p), 8];
      case T.UInt64: return [b.readBigUInt64LE(p), 8];
      case T.Single: return [round(b.readFloatLE(p)), 4];
      case T.Double: return [b.readDoubleLE(p), 8];
      case T.String:
      case T.Locale:
      case T.Enum: return [this.str(b.readUInt32LE(p)), 4];
      case T.Guid: return [this.guidAt(p), 16];
      case T.Strong: return [this.pointer(b.readUInt32LE(p), b.readUInt32LE(p + 4), depth), 8];
      case T.Weak: {
        const s = b.readUInt32LE(p);
        return [s === NULL ? null : { __weak: [s, b.readUInt32LE(p + 4)] }, 8];
      }
      case T.Reference: {
        const id = this.guidAt(p + 4);
        return [/^0+$/.test(id) ? null : { __ref: id }, 20];
      }
      default: throw new Error(`DataCore: tipo ${pr.type} desconocido en ${pr.name}`);
    }
  }

  private arrayItem(pr: PropDef, i: number, depth: number): DcValue {
    const b = this.b;
    const a = this.arr;
    switch (pr.type) {
      case T.Boolean: return b[a.bool! + i] !== 0;
      case T.SByte: return b.readInt8(a.i8! + i);
      case T.Byte: return b[a.u8! + i]!;
      case T.Int16: return b.readInt16LE(a.i16! + i * 2);
      case T.UInt16: return b.readUInt16LE(a.u16! + i * 2);
      case T.Int32: return b.readInt32LE(a.i32! + i * 4);
      case T.UInt32: return b.readUInt32LE(a.u32! + i * 4);
      case T.Int64: return b.readBigInt64LE(a.i64! + i * 8);
      case T.UInt64: return b.readBigUInt64LE(a.u64! + i * 8);
      case T.Single: return round(b.readFloatLE(a.f32! + i * 4));
      case T.Double: return b.readDoubleLE(a.f64! + i * 8);
      case T.String: return this.str(b.readUInt32LE(a.str! + i * 4));
      case T.Locale: return this.str(b.readUInt32LE(a.locale! + i * 4));
      case T.Enum: return this.str(b.readUInt32LE(a.enumv! + i * 4));
      case T.Guid: return this.guidAt(a.guid! + i * 16);
      case T.Class: return this.instance(pr.struct, i, depth - 1);
      case T.Strong: {
        const o = a.strong! + i * 8;
        return this.pointer(b.readUInt32LE(o), b.readUInt32LE(o + 4), depth);
      }
      case T.Weak: {
        const o = a.weak! + i * 8;
        const s = b.readUInt32LE(o);
        return s === NULL ? null : { __weak: [s, b.readUInt32LE(o + 4)] };
      }
      case T.Reference: {
        const id = this.guidAt(a.ref! + i * 20 + 4);
        return /^0+$/.test(id) ? null : { __ref: id };
      }
      default: throw new Error(`DataCore: tipo ${pr.type} desconocido en ${pr.name}[]`);
    }
  }

  private pointer(s: number, idx: number, depth: number): DcValue {
    if (s === NULL) return null;
    if (depth <= 0) return { __type: this.structName(s), __cut: true };
    return this.instance(s, idx, depth - 1);
  }
}

/** Los float32 del juego, sin la cola binaria (0.30000001192 → 0.3). */
function round(v: number): number {
  return Number.isFinite(v) ? Number(v.toPrecision(7)) : v;
}
