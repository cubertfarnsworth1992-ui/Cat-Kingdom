import type { MathTask } from '../../types/GameTypes';
import { makeId, randomInt } from './helpers';

export function generateIntersectionTask(): MathTask {
  const x = randomInt(-5, 5);
  const y = randomInt(-5, 5);
  let m1 = randomInt(-4, 4);
  let m2 = randomInt(-4, 4);
  while (m1 === m2) m2 = randomInt(-4, 4);
  const b1 = y - m1 * x;
  const b2 = y - m2 * x;
  const equation = (m: number, b: number) => `y = ${m}x ${b >= 0 ? '+' : '−'} ${Math.abs(b)}`;
  return {
    id: makeId('intersection'), topicId: 'intersections', topicLabel: '', difficulty: 2,
    prompt: `Bestimme die <strong>x-Koordinate</strong> des Schnittpunkts von <strong>${equation(m1, b1)}</strong> und <strong>${equation(m2, b2)}</strong>.`,
    answerKind: 'number', expected: x,
    explanation: `Setze beide Gleichungen gleich: ${m1}x ${b1 >= 0 ? '+' : '−'} ${Math.abs(b1)} = ${m2}x ${b2 >= 0 ? '+' : '−'} ${Math.abs(b2)}. Daraus folgt x = ${x}.`,
    placeholder: 'x-Koordinate'
  };
}
