import type { MathTask } from '../../types/GameTypes';
import { makeId, randomInt } from './helpers';

export function generateToolTask(): MathTask {
  const kind = randomInt(0, 2);
  if (kind === 0) {
    const left = randomInt(2, 9);
    const right = randomInt(2, 9);
    const value = left + right;
    return {
      id: makeId('tools'), topicId: 'tools', topicLabel: '', difficulty: 1,
      prompt: `Vereinfache den Term: <strong>${left}x + ${right}x − 3</strong>`,
      answerKind: 'choice', expected: `${value}x-3`,
      choices: [
        { value: `${value}x-3`, label: `${value}x − 3` },
        { value: `${left * right}x-3`, label: `${left * right}x − 3` },
        { value: `${value}x+3`, label: `${value}x + 3` }
      ],
      explanation: `Gleichartige Terme zusammenfassen: ${left}x + ${right}x = ${value}x. Ergebnis: ${value}x − 3.`
    };
  }
  if (kind === 1) {
    const a = randomInt(1, 5);
    const b = randomInt(1, 5);
    const c = randomInt(1, 5);
    const choices = [
      { value: `${a}x(x+${b})`, label: `${a}x · (x + ${b})` },
      { value: `${a}x(x-${b})`, label: `${a}x · (x − ${b})` },
      { value: `${a}(x+${c})`, label: `${a} · (x + ${c})` }
    ];
    return {
      id: makeId('factor'), topicId: 'tools', topicLabel: '', difficulty: 1,
      prompt: `Klammere im Term <strong>${a}x² + ${a * b}x</strong> möglichst viel aus.`,
      answerKind: 'choice', expected: `${a}x(x+${b})`, choices,
      explanation: `Beide Summanden enthalten ${a}x. Nach dem Ausklammern erhältst du ${a}x(x + ${b}).`
    };
  }
  const r1 = randomInt(-4, 4);
  let r2 = randomInt(-4, 4);
  while (r1 === r2) r2 = randomInt(-4, 4);
  const b = -(r1 + r2);
  const c = r1 * r2;
  const cText = c < 0 ? `− ${Math.abs(c)}` : `+ ${c}`;
  const bText = b === 0 ? '' : `${b < 0 ? '−' : '+'} ${Math.abs(b)}x `;
  const formula = `x² ${bText}${cText}`;
  const sum = r1 + r2;
  const distractorA = sum + 1;
  return {
    id: makeId('pq'), topicId: 'tools', topicLabel: '', difficulty: 2,
    prompt: `Für <strong>${formula} = 0</strong> gilt bei der pq-Formel: Wie lautet p?`,
    answerKind: 'choice', expected: String(b),
    choices: [
      { value: String(b), label: String(b) },
      { value: String(c), label: String(c) },
      { value: String(distractorA), label: String(distractorA) }
    ],
    explanation: `In der Normalform x² + px + q = 0 ist p der Koeffizient vor x. Hier ist p = ${b}.`
  };
}
