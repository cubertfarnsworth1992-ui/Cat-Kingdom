export interface InventoryItemDefinition {
  id: string;
  label: string;
  icon: string;
  description: string;
  futureUse: string;
}

export const INVENTORY_ITEMS: Record<string, InventoryItemDefinition> = {
  'field-feather': {
    id: 'field-feather', label: 'Wiesenfeder', icon: '🪶',
    description: 'Eine weiche Feder aus dem Stadtpark.', futureUse: 'Dekoration und Katzen-Spielzeug'
  },
  clover: {
    id: 'clover', label: 'Glücksklee', icon: '🍀',
    description: 'Ein vierblättriger Fund zwischen den Grashalmen.', futureUse: 'Dekorationsrezepte und kleine Boni'
  },
  acorn: {
    id: 'acorn', label: 'Eichel', icon: '🌰',
    description: 'Eine besonders schöne Eichel vom alten Parkbaum.', futureUse: 'Möbel und seltene Dekoration'
  }
};
