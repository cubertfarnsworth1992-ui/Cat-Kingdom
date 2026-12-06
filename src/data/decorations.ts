export interface DecorationDefinition {
  id: string;
  label: string;
  icon: string;
  description: string;
  goldCost: number;
  materials: Record<string, number>;
  /** A short flavour line shown after crafting or placing. */
  catReaction: string;
}

/**
 * Furniture is data-driven: new decorations can be added here without changing
 * the room renderer or the crafting UI.
 */
export const DECORATIONS: Record<string, DecorationDefinition> = {
  'woven-rug': {
    id: 'woven-rug', label: 'Sonnenweber-Teppich', icon: '🧶',
    description: 'Ein weicher, warmer Platz für ein kleines Nickerchen.',
    goldCost: 0, materials: {}, catReaction: 'Ein herrlich weicher Platz zum Dösen!'
  },
  'cat-bed': {
    id: 'cat-bed', label: 'Katzenkörbchen', icon: '🧺',
    description: 'Ein gemütliches Körbchen mit flauschigem Kissen.',
    goldCost: 12, materials: { 'field-feather': 2, clover: 1 },
    catReaction: 'Das Körbchen ist genau nach meinem Geschmack!'
  },
  'scratching-post': {
    id: 'scratching-post', label: 'Kratzbaum', icon: '🌳',
    description: 'Ein stabiler Kratzbaum mit kleiner Aussichtsplattform.',
    goldCost: 15, materials: { acorn: 2, 'field-feather': 1 },
    catReaction: 'Meine Krallen können es kaum erwarten!'
  },
  'toy-ball': {
    id: 'toy-ball', label: 'Wollknäuel', icon: '🧶',
    description: 'Ein buntes Wollknäuel für wilde Spielstunden.',
    goldCost: 8, materials: { 'field-feather': 2 },
    catReaction: 'Fang mich, Wollknäuel!'
  },
  'window-perch': {
    id: 'window-perch', label: 'Fensterliege', icon: '🪟',
    description: 'Der beste Platz, um Vögel und Wolken zu beobachten.',
    goldCost: 18, materials: { acorn: 2, clover: 1 },
    catReaction: 'Von hier oben habe ich alles im Blick.'
  },
  'catnip-pot': {
    id: 'catnip-pot', label: 'Katzenminze', icon: '🌱',
    description: 'Eine kleine Pflanze mit einem wunderbar würzigen Duft.',
    goldCost: 10, materials: { clover: 2 },
    catReaction: 'Mrrrp! Diese Pflanze duftet aufregend!'
  }
};
