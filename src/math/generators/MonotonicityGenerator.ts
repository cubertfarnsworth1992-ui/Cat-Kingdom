import type { MathTask } from '../../types/GameTypes';
import { makeId, randomInt } from './helpers';

export function generateMonotonicityTask(): MathTask {
  const a = randomInt(1, 5) * (Math.random() < 0.5 ? -1 : 1);
  const vertex = randomInt(-4, 4);
  const correct = a > 0 ? 'fallend-steigend' : 'steigend-fallend';
  const first = a > 0 ? 'fallend' : 'steigend';
  const second = a > 0 ? 'steigend' : 'fallend';
  return {
    id: makeId('monotonicity'), topicId: 'monotonicity', topicLabel: '', difficulty: 2,
    prompt: `Eine Parabel hat die Form <strong>f(x) = ${a}·(x ${vertex >= 0 ? '−' : '+'} ${Math.abs(vertex)})² + 2</strong>. Wie verhält sie sich links und rechts vom Scheitelpunkt?`,
    answerKind: 'choice', expected: correct,
    choices: [
      { value: 'fallend-steigend', label: 'Links fallend, rechts steigend' },
      { value: 'steigend-fallend', label: 'Links steigend, rechts fallend' }
    ],
    explanation: `Der Scheitel liegt bei x = ${vertex}. Da a ${a > 0 ? 'positiv' : 'negativ'} ist, ist die Parabel nach ${a > 0 ? 'oben' : 'unten'} geöffnet: Sie ist links ${first} und rechts ${second}.`
  };
}
