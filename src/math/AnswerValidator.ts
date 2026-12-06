import type { MathTask } from '../types/GameTypes';

function parseLocalizedNumber(value: string): number | null {
  const trimmed = value.trim().replace(',', '.');
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function normalizeText(value: string): string {
  return value.toLowerCase().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(',', '.');
}

export function validateAnswer(task: MathTask, rawAnswer: string): boolean {
  if (task.answerKind === 'number') {
    const answer = parseLocalizedNumber(rawAnswer);
    return answer !== null && typeof task.expected === 'number' && Math.abs(answer - task.expected) < 1e-8;
  }
  if (task.answerKind === 'roots') {
    const answer = rawAnswer.split(/[;,\s]+/).filter(Boolean).map(parseLocalizedNumber);
    if (answer.some((value) => value === null) || !Array.isArray(task.expected)) return false;
    const actualValues = (answer as number[]).sort((a, b) => a - b);
    const expectedValues = [...task.expected as number[]].sort((a, b) => a - b);
    return actualValues.length === expectedValues.length && actualValues.every((value, index) => Math.abs(value - expectedValues[index]!) < 1e-8);
  }
  if (task.answerKind === 'choice') {
    return normalizeText(rawAnswer) === normalizeText(String(task.expected));
  }
  return normalizeText(rawAnswer) === normalizeText(String(task.expected));
}
