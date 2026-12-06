import { describe, expect, it } from 'vitest';
import { generateTask } from './MathProblemManager';
import { validateAnswer } from './AnswerValidator';
import { goldForStreak } from '../systems/RewardSystem';

const fixedRandom = (value: number) => () => value;

describe('Mathematik-Aufgabensystem', () => {
  it('erzeugt eine Aufgabe aus dem aktivierten Bereich', () => {
    const task = generateTask(['quadratic-roots'], fixedRandom(0));
    expect(task.topicId).toBe('quadratic-roots');
    expect(task.prompt.length).toBeGreaterThan(10);
  });

  it('akzeptiert die Nullstellen in beliebiger Reihenfolge', () => {
    const task = generateTask(['quadratic-roots'], fixedRandom(0));
    const expected = task.expected as number[];
    expect(validateAnswer(task, `${expected[1]}, ${expected[0]}`)).toBe(true);
  });

  it('lehnt falsche Antworten ab', () => {
    const task = generateTask(['linear-roots'], fixedRandom(0));
    expect(validateAnswer(task, '999')).toBe(false);
  });

  it('begrenzt die Goldbelohnung auf 10', () => {
    expect(goldForStreak(1)).toBe(3);
    expect(goldForStreak(3)).toBe(4);
    expect(goldForStreak(99)).toBe(10);
  });
});
