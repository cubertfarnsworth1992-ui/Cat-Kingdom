export type RoomActivityKind = 'nap' | 'scratch' | 'play' | 'watch' | 'sniff';

export interface RoomActivityDefinition {
  decorationId: string;
  kind: RoomActivityKind;
  label: string;
  message: string;
  durationMs: number;
}

/**
 * Furniture interactions live in data rather than the Phaser scene. New
 * furniture can add an activity here without changing the interaction UI.
 */
export const ROOM_ACTIVITIES: Record<string, RoomActivityDefinition> = {
  'woven-rug': {
    decorationId: 'woven-rug', kind: 'nap', label: 'Dösen',
    message: 'macht es sich auf dem Sonnenweber-Teppich gemütlich.', durationMs: 4400
  },
  'cat-bed': {
    decorationId: 'cat-bed', kind: 'nap', label: 'Nickerchen',
    message: 'kuschelt sich in sein Körbchen und schnurrt zufrieden.', durationMs: 6000
  },
  'scratching-post': {
    decorationId: 'scratching-post', kind: 'scratch', label: 'Krallenpflege',
    message: 'schärft stolz seine Krallen am Kratzbaum.', durationMs: 3600
  },
  'toy-ball': {
    decorationId: 'toy-ball', kind: 'play', label: 'Spielen',
    message: 'jagt begeistert dem Wollknäuel hinterher.', durationMs: 4200
  },
  'window-perch': {
    decorationId: 'window-perch', kind: 'watch', label: 'Vögel beobachten',
    message: 'beobachtet aufmerksam die Vögel vor dem Fenster.', durationMs: 5200
  },
  'catnip-pot': {
    decorationId: 'catnip-pot', kind: 'sniff', label: 'Katzenminze',
    message: 'schnuppert an der Katzenminze und wird ganz verspielt.', durationMs: 4000
  }
};

export function getRoomActivity(decorationId: string): RoomActivityDefinition | undefined {
  return ROOM_ACTIVITIES[decorationId];
}

/** Selects a currently placed, supported piece of furniture for an idle visit. */
export function chooseRoomActivity(
  placedDecorationIds: string[],
  random: () => number = Math.random
): RoomActivityDefinition | null {
  const available = placedDecorationIds
    .map((id) => ROOM_ACTIVITIES[id])
    .filter((activity): activity is RoomActivityDefinition => Boolean(activity));
  if (available.length === 0) return null;
  const index = Math.min(available.length - 1, Math.floor(random() * available.length));
  return available[index] ?? null;
}
