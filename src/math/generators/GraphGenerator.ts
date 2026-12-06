import type { MathTask } from '../../types/GameTypes';
import { makeId, randomInt } from './helpers';

function graphSvg(r1: number, r2: number): string {
  const width = 420;
  const height = 220;
  const scale = 28;
  const cx = width / 2;
  const cy = 132;
  const pts: string[] = [];
  for (let px = 0; px <= width; px += 4) {
    const x = (px - cx) / scale;
    const y = (x - r1) * (x - r2);
    const py = cy - y * 4;
    pts.push(`${px},${Math.max(-30, Math.min(height + 30, py))}`);
  }
  const verticals = Array.from({ length: 11 }, (_, i) => {
    const x = cx + (i - 5) * scale;
    return `<line x1="${x}" y1="12" x2="${x}" y2="${height - 12}" class="grid-line"/>`;
  }).join('');
  const horizontals = Array.from({ length: 7 }, (_, i) => {
    const y = 24 + i * 28;
    return `<line x1="20" y1="${y}" x2="${width - 16}" y2="${y}" class="grid-line"/>`;
  }).join('');
  return `<svg class="math-graph" viewBox="0 0 ${width} ${height}" role="img" aria-label="Koordinatensystem mit einer nach oben geöffneten Parabel">${verticals}${horizontals}<line x1="20" y1="${cy}" x2="${width - 16}" y2="${cy}" class="axis-line"/><line x1="${cx}" y1="12" x2="${cx}" y2="${height - 12}" class="axis-line"/><polyline points="${pts.join(' ')}" class="function-line"/><text x="${width - 24}" y="${cy - 9}" class="axis-label">x</text><text x="${cx + 8}" y="18" class="axis-label">y</text></svg>`;
}

export function generateGraphRootTask(): MathTask {
  let r1 = randomInt(-4, 4);
  let r2 = randomInt(-4, 4);
  while (r1 === r2) r2 = randomInt(-4, 4);
  const roots = [r1, r2].sort((a, b) => a - b);
  return {
    id: makeId('graph'), topicId: 'graph-roots', topicLabel: '', difficulty: 1,
    prompt: 'Lies die beiden Nullstellen der Parabel am Graphen ab. Gib sie durch Komma getrennt an.',
    answerKind: 'roots', expected: roots,
    visual: graphSvg(r1, r2),
    explanation: `Nullstellen liegen dort, wo der Graph die x-Achse schneidet. Das ist bei x₁ = ${roots[0]} und x₂ = ${roots[1]} der Fall.`,
    placeholder: 'z. B. -3, 2'
  };
}
