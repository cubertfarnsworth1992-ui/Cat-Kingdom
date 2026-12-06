import type { MathTask } from '../../types/GameTypes';
import { makeId, randomInt } from './helpers';

export function generateLinearRootTask(): MathTask {
  const root = randomInt(-8, 8);
  const a = randomInt(1, 5) * (Math.random() < 0.5 ? -1 : 1);
  const b = -a * root;
  const equation = `${a === 1 ? '' : a === -1 ? '−' : a}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)} = 0`;
  return {
    id: makeId('linear'), topicId: 'linear-roots', topicLabel: '', difficulty: 1,
    prompt: `Bestimme die Nullstelle der linearen Funktion <strong>f(x) = ${equation.replace(' = 0', '')}</strong>.`,
    answerKind: 'number', expected: root,
    explanation: `Setze f(x) = 0: ${a}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)} = 0. Daraus folgt x = ${root}.`,
    placeholder: 'z. B. 3 oder -2'
  };
}
