import type { TopicDefinition } from '../types/GameTypes';

export const TOPICS: TopicDefinition[] = [
  { id: 'tools', label: 'Werkzeuge & Termumformungen', category: 'Analysis · Polynomfunktionen', description: 'Faktorisieren, pq-Formel und Terme vereinfachen', difficulty: 1 },
  { id: 'linear-roots', label: 'Nullstellen linearer Funktionen', category: 'Analysis · Polynomfunktionen', description: 'Nullstellen von Geraden berechnen', difficulty: 1 },
  { id: 'quadratic-roots', label: 'Nullstellen quadratischer Funktionen', category: 'Analysis · Polynomfunktionen', description: 'Quadratische Gleichungen mit ganzzahligen Lösungen', difficulty: 2 },
  { id: 'intersections', label: 'Schnittpunkte', category: 'Analysis · Polynomfunktionen', description: 'Schnittpunkte zweier linearer Funktionen bestimmen', difficulty: 2 },
  { id: 'monotonicity', label: 'Monotonieverhalten', category: 'Analysis · Polynomfunktionen', description: 'Steigende und fallende Parabeln erkennen', difficulty: 2 },
  { id: 'end-behavior', label: 'Randwertverhalten', category: 'Analysis · Polynomfunktionen', description: 'Das Verhalten für x gegen ±∞ beurteilen', difficulty: 2 },
  { id: 'graph-roots', label: 'Nullstellen am Graphen ablesen', category: 'Analysis · Polynomfunktionen', description: 'Nullstellen aus einer Parabelgrafik ablesen', difficulty: 1 }
];

export const DEFAULT_SELECTED_TOPICS = ['tools', 'linear-roots', 'quadratic-roots', 'graph-roots'];

export const TOPIC_GROUPS = [
  {
    label: 'Analysis',
    groups: [
      {
        label: 'Polynomfunktionen',
        topicIds: ['tools', 'linear-roots', 'quadratic-roots', 'intersections', 'monotonicity', 'end-behavior', 'graph-roots']
      }
    ]
  }
];
