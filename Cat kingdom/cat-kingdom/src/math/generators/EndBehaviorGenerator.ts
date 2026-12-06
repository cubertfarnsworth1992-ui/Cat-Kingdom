import type { MathTask } from '../../types/GameTypes';
import { makeId, randomInt } from './helpers';

export function generateEndBehaviorTask(): MathTask {
  const degree = randomInt(2, 5);
  const leading = randomInt(1, 4) * (Math.random() < 0.5 ? -1 : 1);
  const xPositive = leading > 0 ? '+∞' : '−∞';
  const xNegative = degree % 2 === 0 ? xPositive : (leading > 0 ? '−∞' : '+∞');
  return {
    id: makeId('end'), topicId: 'end-behavior', topicLabel: '', difficulty: 2,
    prompt: `Betrachte eine ganzrationale Funktion mit führendem Term <strong>${leading}x^${degree}</strong>. Gegen welchen Wert strebt f(x) für x → +∞?`,
    answerKind: 'choice', expected: xPositive,
    choices: [
      { value: '+∞', label: '+∞' },
      { value: '−∞', label: '−∞' }
    ],
    explanation: `Für x → +∞ bestimmt der führende Term das Verhalten. Bei ${leading > 0 ? 'positivem' : 'negativem'} Leitkoeffizienten geht der Funktionswert gegen ${xPositive}. Für x → −∞ wäre das Ergebnis bei ${degree % 2 === 0 ? 'geradem' : 'ungeradem'} Grad ${xNegative}.`
  };
}
