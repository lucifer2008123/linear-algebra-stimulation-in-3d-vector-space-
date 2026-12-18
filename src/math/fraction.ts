function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

/** Exact rational number backed by BigInt numerator and denominator. */
export class Fraction {
  readonly num: bigint;
  readonly den: bigint;

  private constructor(num: bigint, den: bigint) {
    if (den === 0n) {
      throw new Error('Division by zero in Fraction');
    }
    if (num === 0n) {
      this.num = 0n;
      this.den = 1n;
      return;
    }
    const sign = den < 0n ? -1n : 1n;
    const g = gcdBigInt(num, den);
    this.num = (num * sign) / g;
    this.den = (den * sign) / g;
  }

  static of(num: number | bigint, den: number | bigint = 1n): Fraction {
    return new Fraction(BigInt(num), BigInt(den));
  }

  static fromNumber(value: number, maxDen = 10000): Fraction {
    if (!Number.isFinite(value)) {
      throw new Error(`Invalid number for Fraction: ${value}`);
    }
    if (Math.abs(value) < 1e-12) return Fraction.ZERO;
    if (Number.isInteger(value)) return Fraction.of(BigInt(Math.round(value)), 1n);

    // Handle exact finite decimals cleanly when short (e.g. 2.4, 0.8, 0.25)
    const fixed = value.toFixed(6).replace(/0+$/, '').replace(/\.$/, '');
    if (fixed.includes('.')) {
      const [, dec] = fixed.split('.');
      if (dec.length <= 4) {
        const scale = 10n ** BigInt(dec.length);
        const num = BigInt(Math.round(value * Number(scale)));
        return new Fraction(num, scale);
      }
    }

    // Continued fraction approximation for non-terminating floats
    const sign = value < 0 ? -1n : 1n;
    let x = Math.abs(value);
    let h1 = 1n, h0 = 0n;
    let k1 = 0n, k0 = 1n;
    let b = x;
    for (let i = 0; i < 24; i++) {
      const a = BigInt(Math.floor(b));
      const h2 = a * h1 + h0;
      const k2 = a * k1 + k0;
      if (k2 > BigInt(maxDen)) break;
      h0 = h1; h1 = h2;
      k0 = k1; k1 = k2;
      const frac = b - Number(a);
      if (frac < 1e-10) break;
      b = 1 / frac;
    }
    return new Fraction(sign * h1, k1);
  }

  static readonly ZERO = new Fraction(0n, 1n);
  static readonly ONE = new Fraction(1n, 1n);

  isZero(): boolean {
    return this.num === 0n;
  }

  isOne(): boolean {
    return this.num === 1n && this.den === 1n;
  }

  isNegative(): boolean {
    return this.num < 0n;
  }

  neg(): Fraction {
    return new Fraction(-this.num, this.den);
  }

  abs(): Fraction {
    return this.num < 0n ? this.neg() : this;
  }

  add(other: Fraction): Fraction {
    return new Fraction(this.num * other.den + other.num * this.den, this.den * other.den);
  }

  sub(other: Fraction): Fraction {
    return new Fraction(this.num * other.den - other.num * this.den, this.den * other.den);
  }

  mul(other: Fraction): Fraction {
    return new Fraction(this.num * other.num, this.den * other.den);
  }

  div(other: Fraction): Fraction {
    if (other.isZero()) throw new Error('Division by zero');
    return new Fraction(this.num * other.den, this.den * other.num);
  }

  equals(other: Fraction): boolean {
    return this.num === other.num && this.den === other.den;
  }

  toNumber(): number {
    return Number(this.num) / Number(this.den);
  }

  toPlain(): string {
    if (this.den === 1n) return this.num.toString();
    return `${this.num}/${this.den}`;
  }

  toLatex(): string {
    if (this.den === 1n) return this.num.toString();
    const sign = this.num < 0n ? '-' : '';
    const absNum = this.num < 0n ? -this.num : this.num;
    return `${sign}\\frac{${absNum}}{${this.den}}`;
  }
}

export function cloneMatrix(mat: Fraction[][]): Fraction[][] {
  return mat.map((row) => row.slice());
}

export function matrixFromNumbers(rows: number[][]): Fraction[][] {
  return rows.map((r) => r.map((v) => Fraction.fromNumber(v)));
}

export function matrixToNumbers(mat: Fraction[][]): number[][] {
  return mat.map((r) => r.map((c) => c.toNumber()));
}

export function matrixToLatex(mat: Fraction[][], augmentColIndex?: number): string {
  if (mat.length === 0) return '\\begin{bmatrix}\\end{bmatrix}';
  const cols = mat[0].length;
  const colSpec = Array.from({ length: cols }, (_, idx) =>
    augmentColIndex !== undefined && idx === augmentColIndex ? '|c' : 'c'
  ).join('');
  const body = mat
    .map((row) => row.map((cell) => cell.toLatex()).join(' & '))
    .join(' \\\\ ');
  if (augmentColIndex !== undefined) {
    return `\\left[\\begin{array}{${colSpec}} ${body} \\end{array}\\right]`;
  }
  return `\\begin{bmatrix} ${body} \\end{bmatrix}`;
}
