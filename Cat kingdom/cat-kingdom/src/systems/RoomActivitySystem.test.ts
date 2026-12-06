import { describe, expect, it } from 'vitest';
import { chooseRoomActivity, getRoomActivity, ROOM_ACTIVITIES } from './RoomActivitySystem';

describe('RoomActivitySystem', () => {
  it('provides a matching activity for every current decoration', () => {
    expect(Object.keys(ROOM_ACTIVITIES).sort()).toEqual([
      'cat-bed', 'catnip-pot', 'scratching-post', 'toy-ball', 'window-perch', 'woven-rug'
    ]);
    for (const [id, activity] of Object.entries(ROOM_ACTIVITIES)) {
      expect(getRoomActivity(id)?.decorationId).toBe(activity.decorationId);
      expect(activity.durationMs).toBeGreaterThan(0);
      expect(activity.message.length).toBeGreaterThan(10);
    }
  });

  it('chooses only furniture that is currently placed', () => {
    expect(chooseRoomActivity([], () => 0)).toBeNull();
    expect(chooseRoomActivity(['not-a-decoration'], () => 0)).toBeNull();
    expect(chooseRoomActivity(['cat-bed', 'toy-ball'], () => 0)?.decorationId).toBe('cat-bed');
    expect(chooseRoomActivity(['cat-bed', 'toy-ball'], () => 0.99)?.decorationId).toBe('toy-ball');
  });
});
