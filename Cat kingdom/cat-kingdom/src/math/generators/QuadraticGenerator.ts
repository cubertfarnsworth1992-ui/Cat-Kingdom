import type { MathTask } from '../../types/GameTypes';
import { formatPolynomial, makeId, randomInt } from './helpers';

export function generateQuadraticRootTask(): MathTask {
  let first = randomInt(-6, 6);
  let second = randomInt(-6, 6);
  while (second === first) second = randomInt(-6, 6);
  const b = -(first + second);
  const c = first * second;
  const polynomial = formatPolynomial(1, b, c);
  const roots = [first, second].sort((a, z) => a - z);
  return {
    id: makeId('quadratic'), topicId: 'quadratic-roots', topicLabel: '', difficulty: 2,
    prompt: `Berechne die Nullstellen mit der pq-Formel oder durch Faktorisieren: <strong>${polynomial} = 0</strong><br><span class="question-hint">Gib beide Lösungen durch Komma getrennt an.</span>`,
    answerKind: 'roots', expected: roots,
    explanation: `Die Gleichung lässt sich als (x ${first >= 0 ? '−' : '+'} ${Math.abs(first)})(x ${second >= 0 ? '−' : '+'} ${Math.abs(second)}) = 0 schreiben. Die Nullstellen sind x₁ = ${roots[0]} und x₂ = ${roots[1]}.`,
    placeholder: 'z. B. -2, 4'
  };
}
