export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function signedTerm(value: number, variable = 'x'): string {
  if (value === 1) return variable;
  if (value === -1) return `-${variable}`;
  return `${value}${variable}`;
}

export function formatPolynomial(a: number, b: number, c: number): string {
  const terms = [`${a === 1 ? '' : a === -1 ? '-' : a}x²`];
  if (b !== 0) terms.push(`${b > 0 ? '+' : '−'} ${signedTerm(Math.abs(b))}`);
  if (c !== 0) terms.push(`${c > 0 ? '+' : '−'} ${Math.abs(c)}`);
  return terms.join(' ');
}
