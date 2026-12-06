import type { UpgradeDefinition } from '../types/GameTypes';

export const UPGRADES: UpgradeDefinition[] = [
  { id: 'health', label: 'Leben', description: '+5 maximale Lebenspunkte', baseCost: 8, amount: 5 },
  { id: 'strength', label: 'Stärke', description: '+1 Angriffsschaden', baseCost: 10, amount: 1 },
  { id: 'stamina', label: 'Ausdauer', description: '+2 Ausdauer', baseCost: 7, amount: 2 },
  { id: 'attackSpeed', label: 'Angriffsgeschwindigkeit', description: 'Schnellere Angriffe', baseCost: 12, amount: 0.15 },
  { id: 'movementSpeed', label: 'Geschwindigkeit', description: 'Schnellere Bewegung', baseCost: 9, amount: 0.15 }
];

export function upgradeCost(baseCost: number, currentValue: number): number {
  return Math.ceil(baseCost * (1 + Math.max(0, currentValue - 1) * 0.65));
}
