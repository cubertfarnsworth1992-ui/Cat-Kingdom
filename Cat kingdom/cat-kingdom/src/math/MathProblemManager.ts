import type { MathTask } from '../types/GameTypes';
import { TOPICS } from '../data/topics';
import { generateToolTask } from './generators/ToolsGenerator';
import { generateLinearRootTask } from './generators/LinearGenerator';
import { generateQuadraticRootTask } from './generators/QuadraticGenerator';
import { generateIntersectionTask } from './generators/IntersectionGenerator';
import { generateMonotonicityTask } from './generators/MonotonicityGenerator';
import { generateEndBehaviorTask } from './generators/EndBehaviorGenerator';
import { generateGraphRootTask } from './generators/GraphGenerator';

const generators: Record<string, () => MathTask> = {
  tools: generateToolTask,
  'linear-roots': generateLinearRootTask,
  'quadratic-roots': generateQuadraticRootTask,
  intersections: generateIntersectionTask,
  monotonicity: generateMonotonicityTask,
  'end-behavior': generateEndBehaviorTask,
  'graph-roots': generateGraphRootTask
};

export function generateTask(activeTopicIds: string[], random: () => number = Math.random): MathTask {
  // Randomness is injectable for deterministic automated tests.
  const available = activeTopicIds.filter((id) => generators[id]);
  const topicId = available.length ? available[Math.floor(random() * available.length)]! : 'quadratic-roots';
  const generated = (generators[topicId] ?? generateQuadraticRootTask)();
  const topic = TOPICS.find((item) => item.id === topicId);
  return { ...generated, topicId, topicLabel: topic?.label ?? 'Mathematik', difficulty: topic?.difficulty ?? 1 };
}

export function getTopicCount(): number {
  return TOPICS.length;
}
