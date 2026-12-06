export type SceneMode = 'room' | 'hunt';

export interface CatStats {
  health: number;
  strength: number;
  stamina: number;
  attackSpeed: number;
  movementSpeed: number;
}

export interface BowlState {
  lastFedDate: string | null;
}

export interface DecorationPosition {
  /** Normalized horizontal room position (0..1). */
  x: number;
  /** Normalized vertical room position (0..1). */
  y: number;
}

export interface GameSave {
  schemaVersion: number;
  catName: string;
  gold: number;
  level: number;
  streak: number;
  totalCorrect: number;
  totalAttempted: number;
  selectedTopics: string[];
  stats: CatStats;
  bowl: BowlState;
  unlockedAbilities: string[];
  unlockedAnimations: string[];
  /** Decoration designs the player owns and may place in the room. */
  decorations: string[];
  /** Currently placed decorations, keyed by decoration ID. */
  placedDecorations: Record<string, DecorationPosition>;
  caughtMice: number;
  inventory: Record<string, number>;
}

export type AnswerKind = 'number' | 'roots' | 'choice' | 'text';

export interface MathChoice {
  value: string;
  label: string;
}

export interface MathTask {
  id: string;
  topicId: string;
  topicLabel: string;
  difficulty: 1 | 2 | 3;
  prompt: string;
  answerKind: AnswerKind;
  expected: number | string | number[];
  explanation: string;
  choices?: MathChoice[];
  visual?: string;
  placeholder?: string;
}

export interface TopicDefinition {
  id: string;
  label: string;
  category: string;
  description: string;
  difficulty: 1 | 2 | 3;
}

export interface UpgradeDefinition {
  id: keyof CatStats;
  label: string;
  description: string;
  baseCost: number;
  amount: number;
}
