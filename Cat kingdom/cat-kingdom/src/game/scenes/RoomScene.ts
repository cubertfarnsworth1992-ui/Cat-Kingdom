import Phaser from 'phaser';
import type { CatStats, DecorationPosition, SceneMode } from '../../types/GameTypes';
import { MOUSE_ARCHETYPES, catAttackInterval, catDamage, chooseMouseKind, rollMouseDrop, type MouseArchetype, type MouseKind } from '../HuntRules';
import { chooseRoomActivity, getRoomActivity, type RoomActivityKind } from '../../systems/RoomActivitySystem';

export const gameEvents = new Phaser.Events.EventEmitter();

type MouseNpc = {
  container: Phaser.GameObjects.Container;
  sprite: Phaser.GameObjects.Image;
  healthBackground: Phaser.GameObjects.Graphics;
  healthFill: Phaser.GameObjects.Graphics;
  archetype: MouseArchetype;
  speed: number;
  nextAttack: number;
  phase: number;
  health: number;
  maxHealth: number;
  flashUntil: number;
};

export class RoomScene extends Phaser.Scene {
  private mode: SceneMode = 'room';
  private roomLayer!: Phaser.GameObjects.Graphics;
  private floorLayer!: Phaser.GameObjects.Graphics;
  private cat!: Phaser.GameObjects.Sprite;
  private catShadow!: Phaser.GameObjects.Ellipse;
  private catNameText!: Phaser.GameObjects.Text;
  private catName = 'Miezbert';
  private currentMood: 'idle' | 'happy' | 'eating' | 'sleeping' | 'hurt' | 'walking' | 'attacking' = 'idle';
  private hurtTimer?: Phaser.Time.TimerEvent;
  private bowl!: Phaser.GameObjects.Graphics;
  private bowlFilled = false;
  private catStats: CatStats = { health: 10, strength: 1, stamina: 5, attackSpeed: 1, movementSpeed: 1 };
  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private mice: MouseNpc[] = [];
  private huntCaught = 0;
  private currentStamina = 50;
  private nextCatAttack = 0;
  private moveTarget: Phaser.Math.Vector2 | null = null;
  private moveMarker?: Phaser.GameObjects.Graphics;
  private lastHuntStatusEmit = 0;
  private decorationObjects = new Map<string, Phaser.GameObjects.Container>();
  private placedDecorationPositions: Record<string, DecorationPosition> = {};
  private placingDecorationId: string | null = null;
  private placementGhost?: Phaser.GameObjects.Container;
  private roomActivityBusy = false;
  private roomActivityTimer?: Phaser.Time.TimerEvent;
  private roomActivityToken = 0;
  private catHomeX = 0;
  private catHomeY = 0;

  constructor() {
    super('RoomScene');
  }

  preload(): void {
    const base = import.meta.env.BASE_URL;
    const frames = { frameWidth: 300, frameHeight: 300 };
    this.load.spritesheet('cat-idle', `${base}assets/cat/cat-idle.png`, frames);
    this.load.spritesheet('cat-happy', `${base}assets/cat/cat-happy.png`, frames);
    this.load.spritesheet('cat-eating', `${base}assets/cat/cat-eating.png`, frames);
    this.load.spritesheet('cat-walking', `${base}assets/cat/cat-walking.png`, frames);
    this.load.svg('mouse-scout', `${base}assets/mice/mouse-scout.svg`, { width: 220, height: 170 });
    this.load.svg('mouse-runner', `${base}assets/mice/mouse-runner.svg`, { width: 240, height: 180 });
    this.load.svg('mouse-bruiser', `${base}assets/mice/mouse-bruiser.svg`, { width: 260, height: 195 });
  }

  create(): void {
    this.createCatAnimations();
    this.cameras.main.setBackgroundColor('#e5d6bd');
    this.roomLayer = this.add.graphics();
    this.floorLayer = this.add.graphics();
    this.drawRoom();
    this.catShadow = this.add.ellipse(this.centerX(), this.centerY() + 106, 132, 25, 0x7d6048, 0.18).setDepth(7);
    this.catHomeX = this.centerX();
    this.catHomeY = this.centerY() + 24;
    this.cat = this.createCat(this.catHomeX, this.catHomeY);
    this.cat.setInteractive({ useHandCursor: true });
    this.cat.on('pointerdown', () => {
      if (this.mode === 'room') this.playMood('happy');
    });
    this.catNameText = this.add.text(this.centerX(), this.centerY() - 112, this.catName, {
      fontFamily: 'Georgia, serif', fontSize: '14px', color: '#574431',
      stroke: '#f8f0df', strokeThickness: 4, fontStyle: 'bold'
    }).setOrigin(0.5).setDepth(20);
    this.bowl = this.add.graphics();
    this.drawBowl();
    this.keys = this.input.keyboard?.addKeys('W,A,S,D,UP,DOWN,LEFT,RIGHT,SHIFT') as Record<string, Phaser.Input.Keyboard.Key>;
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.mode === 'room' && this.placingDecorationId) {
        const itemId = this.placingDecorationId;
        const position = this.normalizedRoomPosition(pointer.x, pointer.y);
        this.placementGhost?.destroy();
        this.placementGhost = undefined;
        this.placingDecorationId = null;
        this.decorationObjects.get(itemId)?.destroy();
        this.createDecorationObject(itemId, position.x * this.scale.gameSize.width, position.y * this.scale.gameSize.height);
        this.placedDecorationPositions[itemId] = position;
        gameEvents.emit('decoration-placed', { id: itemId, position });
        this.scheduleRoomAutonomy();
        return;
      }
      if (this.mode !== 'hunt') return;
      this.moveTarget = new Phaser.Math.Vector2(pointer.x, pointer.y);
      this.moveMarker?.destroy();
      const marker = this.add.graphics().setDepth(29);
      this.moveMarker = marker;
      marker.lineStyle(3, 0xfff0c6, 0.95);
      marker.strokeCircle(pointer.x, pointer.y, 13);
      marker.lineStyle(1, 0x456647, 0.85);
      marker.strokeCircle(pointer.x, pointer.y, 20);
      this.tweens.add({ targets: marker, alpha: 0, scale: 1.35, duration: 520, onComplete: () => {
        marker.destroy();
        if (this.moveMarker === marker) this.moveMarker = undefined;
      } });
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.mode === 'room' && this.placementGhost && this.placingDecorationId) {
        const position = this.normalizedRoomPosition(pointer.x, pointer.y);
        this.placementGhost.setPosition(position.x * this.scale.gameSize.width, position.y * this.scale.gameSize.height);
      }
    });
    this.input.on('drag', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject, dragX: number, dragY: number) => {
      if (this.mode !== 'room' || !(gameObject instanceof Phaser.GameObjects.Container)) return;
      const itemId = String(gameObject.getData('decorationId') ?? '');
      if (!itemId) return;
      const position = this.normalizedRoomPosition(dragX, dragY);
      gameObject.setPosition(position.x * this.scale.gameSize.width, position.y * this.scale.gameSize.height);
      gameObject.setDepth(4 + position.y / 1000);
      this.placedDecorationPositions[itemId] = position;
    });
    this.input.on('dragend', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
      if (!(gameObject instanceof Phaser.GameObjects.Container)) return;
      const itemId = String(gameObject.getData('decorationId') ?? '');
      const position = this.placedDecorationPositions[itemId];
      if (itemId && position) gameEvents.emit('decoration-moved', { id: itemId, position });
    });
    this.scale.on('resize', () => this.redrawForSize());
    this.scheduleRoomAutonomy();
  }

  setMode(mode: SceneMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    if (mode === 'hunt') {
      this.stopRoomAutonomy();
      this.enterHunt();
    } else {
      this.leaveHunt();
      this.drawRoom();
      this.drawBowl();
      this.cat.setPosition(this.centerX(), this.centerY() + 24);
      this.cat.setVisible(true);
      this.catNameText?.setVisible(true);
      this.catShadow?.setVisible(true);
      this.cat.setFlipX(false);
      this.catHomeX = this.centerX();
      this.catHomeY = this.centerY() + 24;
      this.roomActivityBusy = false;
      this.playMood('idle');
      this.scheduleRoomAutonomy();
    }
  }

  setPlacedDecorations(positions: Record<string, DecorationPosition>): void {
    this.placedDecorationPositions = { ...positions };
    this.decorationObjects.forEach((object) => object.destroy());
    this.decorationObjects.clear();
    for (const [itemId, position] of Object.entries(this.placedDecorationPositions)) {
      this.createDecorationObject(itemId, position.x * this.scale.gameSize.width, position.y * this.scale.gameSize.height);
    }
    this.scheduleRoomAutonomy();
  }

  beginDecorationPlacement(itemId: string): void {
    if (this.mode !== 'room') return;
    this.placementGhost?.destroy();
    this.placingDecorationId = itemId;
    const x = this.centerX();
    const y = this.scale.gameSize.height * 0.81;
    this.roomActivityTimer?.remove(false);
    this.placementGhost = this.createDecorationObject(itemId, x, y, false).setAlpha(0.58).setDepth(40);
  }

  cancelDecorationPlacement(): void {
    if (!this.placingDecorationId) return;
    const itemId = this.placingDecorationId;
    this.placementGhost?.destroy();
    this.placementGhost = undefined;
    this.placingDecorationId = null;
    if (this.decorationObjects.get(itemId)?.active === false) this.decorationObjects.delete(itemId);
    this.scheduleRoomAutonomy();
  }

  removeDecoration(itemId: string): void {
    this.decorationObjects.get(itemId)?.destroy();
    this.decorationObjects.delete(itemId);
    delete this.placedDecorationPositions[itemId];
    this.scheduleRoomAutonomy();
  }

  setBowlFilled(filled: boolean): void {
    this.bowlFilled = filled;
    if (this.mode === 'room' && this.bowl) this.drawBowl();
  }

  setCatStats(stats: CatStats): void {
    const oldMaxStamina = this.catStats.stamina * 10;
    const newMaxStamina = stats.stamina * 10;
    this.catStats = { ...stats };
    this.currentStamina = Math.min(newMaxStamina, this.currentStamina + Math.max(0, newMaxStamina - oldMaxStamina));
  }

  setCatName(name: string): void {
    this.catName = name.trim().slice(0, 20) || 'Miezbert';
    this.catNameText?.setText(this.catName);
  }

  playMood(mood: 'idle' | 'happy' | 'eating' | 'sleeping' | 'hurt' | 'walking' | 'attacking'): void {
    if (!this.cat) return;
    this.currentMood = mood;
    this.hurtTimer?.remove(false);
    this.cat.clearTint();
    const animationKey = mood === 'happy' || mood === 'attacking'
      ? 'cat-happy'
      : mood === 'eating'
        ? 'cat-eating'
        : mood === 'walking'
          ? 'cat-walking'
          : 'cat-idle';
    const looping = mood === 'idle' || mood === 'sleeping' || mood === 'walking';
    this.cat.play(animationKey, true);

    if (mood === 'hurt') {
      this.cat.setTint(0xff9a91);
      this.hurtTimer = this.time.delayedCall(420, () => {
        this.cat.clearTint();
        this.playMood('idle');
      });
      return;
    }

    if (!looping) {
      this.cat.once('animationcomplete', () => {
        if (this.currentMood === mood) this.playMood('idle');
      });
    }

    if (mood === 'happy' || mood === 'attacking') {
      this.tweens.add({ targets: this.cat, y: this.cat.y - 7, duration: 170, yoyo: true, repeat: 1, ease: 'Sine.easeInOut' });
      this.spawnMoodSparkles(mood === 'attacking' ? '✦' : '♥');
    } else if (mood === 'eating') {
      this.tweens.add({ targets: this.cat, y: this.cat.y + 5, duration: 220, yoyo: true, repeat: 5, ease: 'Sine.easeInOut' });
      this.spawnMoodSparkles('✧');
    }
  }

  private createCatAnimations(): void {
    const definitions = [
      { key: 'cat-idle', rate: 3, repeat: -1 },
      { key: 'cat-happy', rate: 7, repeat: 0 },
      { key: 'cat-eating', rate: 6, repeat: 1 },
      { key: 'cat-walking', rate: 9, repeat: -1 }
    ];
    for (const definition of definitions) {
      if (this.anims.exists(definition.key)) continue;
      this.anims.create({
        key: definition.key,
        frames: this.anims.generateFrameNumbers(definition.key, { start: 0, end: 3 }),
        frameRate: definition.rate,
        repeat: definition.repeat
      });
    }
  }

  private spawnMoodSparkles(symbol: string): void {
    const sparkle = this.add.text(this.cat.x + Phaser.Math.Between(-34, 34), this.cat.y - 78, symbol, {
      fontFamily: 'system-ui, sans-serif', fontSize: '23px', color: '#d99d45',
      stroke: '#fff2d6', strokeThickness: 3
    }).setOrigin(0.5).setDepth(25);
    this.tweens.add({
      targets: sparkle, y: sparkle.y - 42, alpha: 0, scale: 1.35, duration: 850,
      ease: 'Cubic.easeOut', onComplete: () => sparkle.destroy()
    });
  }

  private centerX(): number { return this.scale.gameSize.width / 2; }
  private centerY(): number { return this.scale.gameSize.height / 2; }

  private drawRoom(): void {
    if (!this.roomLayer || !this.floorLayer) return;
    const width = this.scale.gameSize.width;
    const height = this.scale.gameSize.height;
    this.roomLayer.clear();
    this.floorLayer.clear();
    this.roomLayer.fillStyle(0xefe3d0, 1);
    this.roomLayer.fillRect(0, 0, width, height);
    this.roomLayer.fillStyle(0xe4d2b8, 1);
    this.roomLayer.fillRect(0, height * 0.72, width, height * 0.28);
    this.roomLayer.lineStyle(4, 0xb69b77, 1);
    this.roomLayer.lineBetween(0, height * 0.72, width, height * 0.72);
    // An intentionally sparse room: a window and a little wall frame, leaving room for future decorations.
    this.roomLayer.fillStyle(0xc0d9d4, 1);
    this.roomLayer.fillRoundedRect(width * 0.11, height * 0.12, width * 0.2, height * 0.27, 12);
    this.roomLayer.lineStyle(8, 0x997552, 1);
    this.roomLayer.strokeRoundedRect(width * 0.11, height * 0.12, width * 0.2, height * 0.27, 12);
    this.roomLayer.lineBetween(width * 0.21, height * 0.13, width * 0.21, height * 0.38);
    this.roomLayer.lineBetween(width * 0.12, height * 0.255, width * 0.30, height * 0.255);
    this.roomLayer.fillStyle(0xb88e70, 0.34);
    this.roomLayer.fillEllipse(width * 0.52, height * 0.86, Math.min(290, width * 0.5), 46);
    this.floorLayer.fillStyle(0x9c7658, 1);
    this.floorLayer.fillRoundedRect(width * 0.44, height * 0.81, width * 0.15, 20, 10);
    this.floorLayer.fillStyle(0xd1a77e, 1);
    this.floorLayer.fillEllipse(width * 0.515, height * 0.83, width * 0.15, 13);
    this.cameras.main.setBackgroundColor('#efe3d0');
    this.catHomeX = this.centerX();
    this.catHomeY = this.centerY() + 24;
    if (this.cat && !this.roomActivityBusy) this.cat.setPosition(this.catHomeX, this.catHomeY);
    this.catShadow?.setPosition(this.centerX(), this.centerY() + 105);
    this.catNameText?.setPosition(this.centerX(), this.centerY() - 112);
  }

  private redrawForSize(): void {
    if (this.mode === 'hunt') {
      this.drawPark();
      this.catShadow?.setPosition(this.cat.x, this.cat.y + 72);
    } else {
      this.drawRoom();
      this.drawBowl();
    }
    for (const [itemId, position] of Object.entries(this.placedDecorationPositions)) {
      this.decorationObjects.get(itemId)?.setPosition(position.x * this.scale.gameSize.width, position.y * this.scale.gameSize.height);
    }
    if (this.placementGhost) this.placementGhost.setPosition(this.centerX(), this.scale.gameSize.height * 0.81);
  }

  private normalizedRoomPosition(x: number, y: number): DecorationPosition {
    const width = this.scale.gameSize.width;
    const height = this.scale.gameSize.height;
    const minX = Math.min(92, width * 0.18);
    const maxX = Math.max(minX, width - minX);
    const minY = height * 0.70;
    const maxY = height * 0.91;
    return {
      x: Phaser.Math.Clamp(x, minX, maxX) / Math.max(1, width),
      y: Phaser.Math.Clamp(y, minY, maxY) / Math.max(1, height)
    };
  }

  private createDecorationObject(itemId: string, x: number, y: number, interactive = true): Phaser.GameObjects.Container {
    const container = this.add.container(x, y).setDepth(4 + y / 1000).setData('decorationId', itemId);
    const art = this.add.graphics();
    // Each decoration is drawn from vector primitives so it stays crisp at every screen size.
    switch (itemId) {
      case 'woven-rug':
        art.fillStyle(0x9e6654, 0.22); art.fillEllipse(0, 27, 166, 25);
        art.fillStyle(0xb66e57, 1); art.fillEllipse(0, 16, 158, 53);
        art.lineStyle(4, 0x784c43, 1); art.strokeEllipse(0, 16, 158, 53);
        art.lineStyle(2, 0xe7bd87, 0.9); art.strokeEllipse(0, 16, 138, 36);
        for (let i = -3; i <= 3; i++) { art.fillStyle(0xe4c28e, 0.9); art.fillCircle(i * 19, 16, 2.2); }
        break;
      case 'cat-bed':
        art.fillStyle(0x6e5140, 0.18); art.fillEllipse(0, 34, 128, 24);
        art.fillStyle(0x9a6f60, 1); art.fillEllipse(0, 12, 118, 71);
        art.fillStyle(0xc68f7c, 1); art.fillEllipse(0, 4, 91, 48);
        art.fillStyle(0xf0d9bd, 1); art.fillEllipse(0, 1, 66, 31);
        art.lineStyle(3, 0x775044, 1); art.strokeEllipse(0, 12, 118, 71);
        break;
      case 'scratching-post':
        art.fillStyle(0x7b5940, 0.2); art.fillEllipse(0, 49, 94, 18);
        art.fillStyle(0x986e4e, 1); art.fillRoundedRect(-43, 34, 86, 15, 7);
        art.fillStyle(0xb88a59, 1); art.fillRoundedRect(-13, -35, 26, 73, 7);
        art.lineStyle(3, 0x7c573c, 1); art.strokeRoundedRect(-13, -35, 26, 73, 7);
        for (let j = -25; j < 31; j += 9) { art.lineStyle(2, 0xe0c49a, 0.9); art.lineBetween(-11, j, 11, j + 4); }
        art.fillStyle(0x9d7351, 1); art.fillRoundedRect(-37, -47, 74, 16, 7);
        art.fillStyle(0xc79b70, 1); art.fillEllipse(0, -49, 76, 17);
        break;
      case 'toy-ball':
        art.fillStyle(0x8b6246, 0.18); art.fillEllipse(0, 33, 54, 15);
        art.fillStyle(0xd58c65, 1); art.fillCircle(0, 7, 26);
        art.lineStyle(4, 0xf0d7a1, 1); art.lineBetween(-7, -13, 7, 27);
        art.lineStyle(3, 0x7d534b, 1); art.strokeCircle(0, 7, 26);
        art.lineStyle(2, 0xefd2a1, 1); art.lineBetween(17, -10, 31, -24);
        break;
      case 'window-perch':
        art.fillStyle(0x72583e, 0.2); art.fillEllipse(0, 28, 132, 17);
        art.fillStyle(0xb78356, 1); art.fillRoundedRect(-59, -1, 118, 19, 7);
        art.fillStyle(0x8a6547, 1); art.fillRoundedRect(-47, 13, 9, 37, 3); art.fillRoundedRect(38, 13, 9, 37, 3);
        art.lineStyle(3, 0x6f513a, 1); art.strokeRoundedRect(-59, -1, 118, 19, 7);
        art.fillStyle(0xe7c99c, 1); art.fillEllipse(0, -3, 90, 12);
        break;
      case 'catnip-pot':
        art.fillStyle(0x745a42, 0.18); art.fillEllipse(0, 37, 67, 14);
        art.fillStyle(0xb86f50, 1); art.fillRoundedRect(-27, 4, 54, 32, 7);
        art.lineStyle(3, 0x784c3d, 1); art.strokeRoundedRect(-27, 4, 54, 32, 7);
        art.fillStyle(0x5d8a52, 1);
        art.fillEllipse(-16, -12, 17, 35); art.fillEllipse(5, -25, 18, 38); art.fillEllipse(18, -8, 17, 31);
        art.lineStyle(3, 0x426e43, 1); art.lineBetween(0, 13, 2, -35); art.lineBetween(0, 4, -19, -23); art.lineBetween(2, 1, 20, -23);
        break;
      default:
        art.fillStyle(0x9d8b6d, 1); art.fillRoundedRect(-45, -25, 90, 50, 10);
        art.lineStyle(3, 0x594b3d, 1); art.strokeRoundedRect(-45, -25, 90, 50, 10);
    }
    container.add(art);
    if (interactive) {
      let wasDragged = false;
      container.setSize(170, 118).setInteractive(new Phaser.Geom.Rectangle(-85, -59, 170, 118), Phaser.Geom.Rectangle.Contains);
      this.input.setDraggable(container);
      container.on('pointerdown', () => { wasDragged = false; });
      container.on('pointerup', () => {
        if (!wasDragged && this.mode === 'room') this.interactWithDecoration(itemId, false);
      });
      container.on('dragstart', () => { wasDragged = true; container.setDepth(35); });
      container.on('dragend', () => {
        const position = this.normalizedRoomPosition(container.x, container.y);
        container.setDepth(4 + position.y / 1000);
      });
    }
    this.decorationObjects.set(itemId, container);
    return container;
  }

  private interactWithDecoration(itemId: string, automatic: boolean): void {
    if (this.mode !== 'room' || this.roomActivityBusy || this.placingDecorationId) return;
    const activity = getRoomActivity(itemId);
    const furniture = this.decorationObjects.get(itemId);
    if (!activity || !furniture?.active || !furniture.visible) return;

    this.roomActivityTimer?.remove(false);
    this.roomActivityTimer = undefined;
    this.roomActivityBusy = true;
    const token = ++this.roomActivityToken;
    this.tweens.killTweensOf(this.cat);
    const width = this.scale.gameSize.width;
    const height = this.scale.gameSize.height;
    const offsets: Record<string, { x: number; y: number }> = {
      'woven-rug': { x: 0, y: -16 },
      'cat-bed': { x: 0, y: -14 },
      'scratching-post': { x: 69, y: 1 },
      'toy-ball': { x: -57, y: 12 },
      'window-perch': { x: 0, y: -52 },
      'catnip-pot': { x: 58, y: 8 }
    };
    const offset = offsets[itemId] ?? { x: 0, y: 0 };
    const targetX = Phaser.Math.Clamp(furniture.x + offset.x, 100, Math.max(100, width - 100));
    const targetY = Phaser.Math.Clamp(furniture.y + offset.y, height * 0.62, height * 0.91);
    this.cat.setFlipX(targetX < this.cat.x);
    this.playMood('walking');
    this.tweens.add({
      targets: this.cat,
      x: targetX,
      y: targetY,
      duration: Phaser.Math.Clamp(440 + Phaser.Math.Distance.Between(this.cat.x, this.cat.y, targetX, targetY) * 1.15, 440, 1150),
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (token !== this.roomActivityToken || this.mode !== 'room') return;
        this.cat.rotation = 0;
        this.runDecorationActivity(activity.kind, furniture);
        const message = `${this.catName} ${activity.message}`;
        gameEvents.emit('cat-activity', { id: itemId, message, automatic });
        this.time.delayedCall(activity.durationMs, () => this.finishRoomActivity(token));
      }
    });
  }

  private runDecorationActivity(kind: RoomActivityKind, furniture: Phaser.GameObjects.Container): void {
    const x = this.cat.x;
    const y = this.cat.y - 72;
    if (kind === 'nap') {
      this.playMood('sleeping');
      this.spawnRoomFloat('Z z z', x + 49, y - 9, '#6d7f9b');
      this.tweens.add({ targets: this.cat, scaleY: 0.56, duration: 650, yoyo: true, repeat: 2, ease: 'Sine.easeInOut' });
      return;
    }
    if (kind === 'scratch') {
      this.playMood('attacking');
      this.spawnRoomFloat('krch krch ✦', x + 55, y - 12, '#a66e42');
      const marks = this.add.graphics().setDepth(24);
      marks.lineStyle(4, 0x9b7751, 0.9);
      marks.lineBetween(furniture.x - 26, furniture.y - 57, furniture.x - 12, furniture.y - 38);
      marks.lineBetween(furniture.x - 4, furniture.y - 60, furniture.x + 5, furniture.y - 40);
      marks.lineBetween(furniture.x + 17, furniture.y - 56, furniture.x + 25, furniture.y - 36);
      this.tweens.add({ targets: marks, alpha: 0, duration: 1200, onComplete: () => marks.destroy() });
      return;
    }
    if (kind === 'play') {
      this.playMood('happy');
      this.spawnRoomFloat('Juhu! ♥', x + 42, y - 10, '#bd755b');
      this.tweens.add({ targets: furniture, angle: { from: -13, to: 13 }, duration: 170, yoyo: true, repeat: 7, ease: 'Sine.easeInOut' });
      return;
    }
    if (kind === 'watch') {
      this.playMood('idle');
      this.cat.setFlipX(furniture.x < this.centerX());
      this.spawnRoomFloat('🐦', furniture.x + 76, furniture.y - 93, '#547a69');
      const bird = this.add.text(Math.max(28, furniture.x - 80), furniture.y - 98, '🐦', {
        fontFamily: 'system-ui, sans-serif', fontSize: '24px'
      }).setDepth(24);
      this.tweens.add({ targets: bird, x: Math.min(this.scale.gameSize.width - 35, furniture.x + 92), y: bird.y - 13, alpha: 0.15, duration: 2300, ease: 'Sine.easeInOut', onComplete: () => bird.destroy() });
      return;
    }
    this.playMood('happy');
    this.spawnRoomFloat('Mrrrp! ♥', x + 45, y - 10, '#77945a');
    this.spawnRoomFloat('✧', x - 49, y - 25, '#a1a64f');
  }

  private spawnRoomFloat(text: string, x: number, y: number, color: string): void {
    const label = this.add.text(x, y, text, {
      fontFamily: 'system-ui, sans-serif',
      fontSize: text.length > 7 ? '14px' : '22px',
      fontStyle: 'bold',
      color,
      stroke: '#fff5df',
      strokeThickness: 4
    }).setOrigin(0.5).setDepth(27);
    this.tweens.add({
      targets: label,
      y: y - 36,
      alpha: 0,
      scale: 1.12,
      duration: 1500,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy()
    });
  }

  private finishRoomActivity(token: number): void {
    if (token !== this.roomActivityToken || this.mode !== 'room') return;
    this.cat.setFlipX(this.cat.x < this.catHomeX);
    this.playMood('walking');
    this.tweens.add({
      targets: this.cat,
      x: this.catHomeX,
      y: this.catHomeY,
      duration: 620,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        if (token !== this.roomActivityToken) return;
        this.cat.setFlipX(false).setRotation(0).setScale(205 / 300);
        this.roomActivityBusy = false;
        this.playMood('idle');
        this.scheduleRoomAutonomy();
      }
    });
  }

  private performIdleRoutine(): void {
    if (this.mode !== 'room' || this.roomActivityBusy || this.placingDecorationId) return;
    this.roomActivityBusy = true;
    const token = ++this.roomActivityToken;
    const routine = Phaser.Math.RND.pick([
      { mood: 'happy' as const, text: 'Schnurr~ ♥', message: `${this.catName} schnurrt zufrieden vor sich hin.` },
      { mood: 'sleeping' as const, text: 'Z z z', message: `${this.catName} hält ein kleines Nickerchen.` },
      { mood: 'happy' as const, text: 'putz putz', message: `${this.catName} macht sich gründlich sauber.` }
    ]);
    this.playMood(routine.mood);
    this.spawnRoomFloat(routine.text, this.cat.x + 44, this.cat.y - 82, '#8a795d');
    gameEvents.emit('cat-activity', { id: 'self-care', message: routine.message, automatic: true });
    this.time.delayedCall(2600, () => {
      if (token !== this.roomActivityToken || this.mode !== 'room') return;
      this.roomActivityBusy = false;
      this.playMood('idle');
      this.scheduleRoomAutonomy();
    });
  }

  private scheduleRoomAutonomy(): void {
    this.roomActivityTimer?.remove(false);
    if (this.mode !== 'room' || this.roomActivityBusy || this.placingDecorationId || !this.cat) return;
    this.roomActivityTimer = this.time.delayedCall(24_000 + Math.random() * 18_000, () => {
      if (this.mode !== 'room' || this.roomActivityBusy || this.placingDecorationId) {
        this.scheduleRoomAutonomy();
        return;
      }
      const activity = chooseRoomActivity(Object.keys(this.placedDecorationPositions));
      if (activity) this.interactWithDecoration(activity.decorationId, true);
      else this.performIdleRoutine();
    });
  }

  private stopRoomAutonomy(): void {
    this.roomActivityTimer?.remove(false);
    this.roomActivityTimer = undefined;
    this.roomActivityToken += 1;
    this.roomActivityBusy = false;
    this.tweens.killTweensOf(this.cat);
    this.decorationObjects.forEach((object) => this.tweens.killTweensOf(object));
  }

  private drawBowl(): void {
    if (!this.bowl) return;
    const width = this.scale.gameSize.width;
    const height = this.scale.gameSize.height;
    const x = width * 0.69;
    const y = height * 0.82;
    this.bowl.clear();
    this.bowl.fillStyle(0x9d6652, 1);
    this.bowl.fillEllipse(x, y + 9, 76, 24);
    this.bowl.fillStyle(0xc68a69, 1);
    this.bowl.fillEllipse(x, y, 80, 23);
    this.bowl.lineStyle(3, 0x754b3d, 1);
    this.bowl.strokeEllipse(x, y, 80, 23);
    if (this.bowlFilled) {
      this.bowl.fillStyle(0x8c633d, 1);
      this.bowl.fillEllipse(x, y - 2, 64, 13);
      for (let i = 0; i < 9; i++) {
        const cx = x - 25 + (i % 5) * 12;
        const cy = y - 4 + Math.floor(i / 5) * 7;
        this.bowl.fillStyle(i % 2 ? 0x6d4e31 : 0xb18a54, 1);
        this.bowl.fillCircle(cx, cy, 3.5);
      }
    } else {
      this.bowl.lineStyle(2, 0x805642, 0.55);
      this.bowl.lineBetween(x - 22, y - 5, x + 22, y - 5);
    }
  }

  private createCat(x: number, y: number): Phaser.GameObjects.Sprite {
    const sprite = this.add.sprite(x, y, 'cat-idle', 0);
    sprite.setDisplaySize(205, 205);
    sprite.setDepth(10);
    sprite.play('cat-idle');
    return sprite;
  }

  private enterHunt(): void {
    this.decorationObjects.forEach((object) => object.setVisible(false));
    this.placementGhost?.setVisible(false);
    this.cat.setVisible(true).setPosition(this.centerX(), this.centerY() + 40);
    this.catNameText.setVisible(false);
    this.catShadow.setVisible(true).setPosition(this.cat.x, this.cat.y + 72);
    this.cat.setFlipX(false);
    this.cat.setDepth(10);
    this.moveTarget = null;
    this.currentStamina = this.catStats.stamina * 10;
    this.nextCatAttack = 0;
    this.playMood('idle');
    this.drawPark();
    this.mice.forEach((mouse) => mouse.container.destroy());
    this.mice = [];
    this.spawnMouse('scout');
    this.spawnMouse('scout');
    this.spawnMouse('runner');
    this.spawnMouse('runner');
    this.spawnMouse('bruiser');
    this.huntCaught = 0;
    this.lastHuntStatusEmit = 0;
  }

  private leaveHunt(): void {
    this.decorationObjects.forEach((object) => object.setVisible(true));
    this.placementGhost?.setVisible(true);
    this.mice.forEach((mouse) => mouse.container.destroy());
    this.mice = [];
    this.moveTarget = null;
    this.moveMarker?.destroy();
    this.moveMarker = undefined;
    this.cat.setRotation(0);
  }

  private drawPark(): void {
    const width = this.scale.gameSize.width;
    const height = this.scale.gameSize.height;
    this.roomLayer.clear();
    this.floorLayer.clear();
    this.roomLayer.fillStyle(0x9fbe83, 1);
    this.roomLayer.fillRect(0, 0, width, height);

    // Distant tree line and trunks give the hunting area a clear sense of depth.
    for (let i = 0; i < 6; i++) {
      const x = width * (0.07 + i * 0.17);
      const baseY = height * (0.27 + (i % 2) * 0.035);
      this.roomLayer.fillStyle(0x7d6045, 1);
      this.roomLayer.fillRoundedRect(x - 9, baseY - 43, 18, 88, 7);
      this.roomLayer.fillStyle(i % 2 ? 0x719567 : 0x66865d, 1);
      this.roomLayer.fillCircle(x - 23, baseY - 63, 37);
      this.roomLayer.fillCircle(x + 13, baseY - 74, 43);
      this.roomLayer.fillCircle(x + 34, baseY - 48, 31);
      this.roomLayer.fillStyle(0x93af76, 0.65);
      this.roomLayer.fillCircle(x - 1, baseY - 85, 15);
    }

    // Sunlit grass patches and a winding park path.
    this.roomLayer.fillStyle(0xb9cd8c, 0.45);
    for (let i = 0; i < 8; i++) {
      const x = width * (0.05 + i * 0.13);
      const y = height * (0.52 + (i % 3) * 0.11);
      this.roomLayer.fillEllipse(x, y, 85 + (i % 2) * 24, 26);
    }
    this.roomLayer.fillStyle(0xdacb9e, 0.82);
    this.roomLayer.fillEllipse(width * 0.53, height * 0.93, width * 0.9, 94);
    this.roomLayer.fillStyle(0xcbb889, 0.7);
    this.roomLayer.fillEllipse(width * 0.57, height * 0.96, width * 0.64, 46);

    // Small flowers and grass tufts are deliberately sparse so prey stays visible.
    for (let i = 0; i < 34; i++) {
      const x = ((i * 83 + 41) % Math.max(100, width - 24)) + 12;
      const y = height * 0.39 + ((i * 47) % Math.max(40, Math.floor(height * 0.48)));
      const petal = i % 3 === 0 ? 0xf3e6ba : i % 3 === 1 ? 0xf0c6b7 : 0xe9e5d0;
      this.roomLayer.fillStyle(0x547b4b, 0.85);
      this.roomLayer.lineBetween(x, y + 5, x - 1, y - 5);
      this.roomLayer.fillStyle(petal, 0.9);
      this.roomLayer.fillCircle(x - 2, y - 6, 2.4);
      this.roomLayer.fillCircle(x + 2, y - 6, 2.4);
      this.roomLayer.fillCircle(x, y - 8, 2.4);
    }

    this.cameras.main.setBackgroundColor('#9fbe83');
  }

  private spawnMouse(kind: MouseKind = chooseMouseKind()): void {
    const archetype = MOUSE_ARCHETYPES[kind];
    const width = this.scale.gameSize.width;
    const height = this.scale.gameSize.height;
    let x = width * 0.5;
    let y = height * 0.5;
    for (let attempt = 0; attempt < 12; attempt++) {
      x = Phaser.Math.Between(45, Math.max(50, width - 45));
      y = Phaser.Math.Between(85, Math.max(100, height - 55));
      if (Math.hypot(x - this.cat.x, y - this.cat.y) > 160) break;
    }

    const container = this.add.container(x, y).setDepth(8 + y / 1000);
    const scale = archetype.scale;
    const shadow = this.add.ellipse(0, 52 * scale, 145 * scale, 32 * scale, 0x324b31, 0.2);
    const sprite = this.add.image(0, 0, archetype.spriteKey)
      .setOrigin(0.5, 0.58)
      .setDisplaySize(220 * scale, 170 * scale);
    const barWidth = kind === 'bruiser' ? 45 : 35;
    const barY = kind === 'bruiser' ? -49 : -40;
    const healthBackground = this.add.graphics();
    healthBackground.fillStyle(0x29352b, 0.86);
    healthBackground.fillRoundedRect(-barWidth / 2, barY, barWidth, 5, 2);
    const healthFill = this.add.graphics();
    container.add([shadow, sprite, healthBackground, healthFill]);

    const mouse: MouseNpc = {
      container, sprite, healthBackground, healthFill, archetype,
      speed: archetype.speed * Phaser.Math.FloatBetween(0.9, 1.12),
      nextAttack: 0, phase: Math.random() * Math.PI * 2,
      health: archetype.health, maxHealth: archetype.health, flashUntil: 0
    };
    this.drawMouseHealth(mouse);
    this.tweens.add({
      targets: sprite, y: sprite.y - 2.4, duration: Phaser.Math.Between(180, 260),
      yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
    });
    this.mice.push(mouse);
  }

  private drawMouseHealth(mouse: MouseNpc): void {
    const ratio = Phaser.Math.Clamp(mouse.health / mouse.maxHealth, 0, 1);
    const barWidth = mouse.archetype.kind === 'bruiser' ? 45 : 35;
    const barY = mouse.archetype.kind === 'bruiser' ? -49 : -40;
    mouse.healthFill.clear();
    mouse.healthFill.fillStyle(ratio > 0.5 ? 0x78a45e : ratio > 0.25 ? 0xd4a64d : 0xb95c4e, 1);
    mouse.healthFill.fillRoundedRect(-barWidth / 2 + 1, barY + 1, Math.max(0, (barWidth - 2) * ratio), 3, 1);
  }

  private showHuntEffect(x: number, y: number, text: string, color = '#fff2c9'): void {
    const label = this.add.text(x, y, text, {
      fontFamily: 'system-ui, sans-serif', fontSize: '16px', fontStyle: 'bold',
      color, stroke: '#29402f', strokeThickness: 3
    }).setOrigin(0.5).setDepth(32);
    this.tweens.add({
      targets: label, y: y - 34, alpha: 0, scale: 1.12, duration: 720,
      ease: 'Cubic.easeOut', onComplete: () => label.destroy()
    });
  }

  update(time: number, delta: number): void {
    if (!this.cat) return;
    if (this.mode === 'room') {
      const isResting = this.currentMood === 'idle' || this.currentMood === 'sleeping';
      const bob = isResting && !this.roomActivityBusy ? Math.sin(time / 650) * 2.1 : 0;
      if (isResting && !this.roomActivityBusy) this.cat.y = this.catHomeY + bob;
      this.catNameText.setPosition(this.cat.x, this.cat.y - 132 + bob);
      this.catShadow.setPosition(this.cat.x, this.cat.y + 105);
      return;
    }

    const sprintKeyDown = Boolean(this.keys.SHIFT?.isDown);
    const sprinting = sprintKeyDown && this.currentStamina > 0;
    const speed = (150 + (this.catStats.movementSpeed - 1) * 26) * (sprinting ? 1.45 : 1);
    const maxStamina = this.catStats.stamina * 10;
    this.currentStamina = Phaser.Math.Clamp(this.currentStamina + (sprinting ? -13 : 8) * delta / 1000, 0, maxStamina);

    let vx = Number(this.keys.RIGHT?.isDown || this.keys.D?.isDown) - Number(this.keys.LEFT?.isDown || this.keys.A?.isDown);
    let vy = Number(this.keys.DOWN?.isDown || this.keys.S?.isDown) - Number(this.keys.UP?.isDown || this.keys.W?.isDown);
    const keyboardMoving = vx !== 0 || vy !== 0;
    if (!keyboardMoving && this.moveTarget) {
      const dx = this.moveTarget.x - this.cat.x;
      const dy = this.moveTarget.y - this.cat.y;
      const distance = Math.hypot(dx, dy);
      if (distance < 13) {
        this.moveTarget = null;
      } else {
        vx = dx / distance;
        vy = dy / distance;
      }
    } else if (keyboardMoving) {
      this.moveTarget = null;
    }

    const magnitude = Math.hypot(vx, vy) || 1;
    const width = this.scale.gameSize.width;
    const height = this.scale.gameSize.height;
    const paddingX = Math.min(108, Math.max(24, width / 2 - 20));
    const paddingY = Math.min(108, Math.max(24, height / 2 - 20));
    this.cat.x = Phaser.Math.Clamp(this.cat.x + (vx / magnitude) * speed * delta / 1000, paddingX, width - paddingX);
    this.cat.y = Phaser.Math.Clamp(this.cat.y + (vy / magnitude) * speed * delta / 1000, paddingY, height - paddingY);
    this.catShadow.setPosition(this.cat.x, this.cat.y + 72);
    this.cat.setDepth(10 + this.cat.y / 1000);
    if (vx !== 0 || vy !== 0) {
      this.cat.rotation = vx < 0 ? -0.035 : vx > 0 ? 0.035 : 0;
      this.cat.setFlipX(vx < 0);
      if (this.currentMood !== 'walking' && this.currentMood !== 'hurt') this.playMood('walking');
    } else {
      this.cat.rotation = 0;
      if (this.currentMood === 'walking') this.playMood('idle');
    }

    for (let index = this.mice.length - 1; index >= 0; index--) {
      const mouse = this.mice[index];
      if (!mouse) continue;
      let dx = this.cat.x - mouse.container.x;
      let dy = this.cat.y - mouse.container.y;
      let distance = Math.hypot(dx, dy) || 1;
      let moveX = Math.sin(time / 650 + mouse.phase) * 0.28;
      let moveY = Math.cos(time / 780 + mouse.phase) * 0.2;
      const nearPlayer = distance < mouse.archetype.noticeRadius;

      if (mouse.archetype.aggressive && nearPlayer && distance > mouse.archetype.attackRange * 0.78) {
        moveX += dx / distance;
        moveY += dy / distance;
      } else if (!mouse.archetype.aggressive && distance < mouse.archetype.fleeRadius) {
        const fleeX = -dx / distance;
        const fleeY = -dy / distance;
        const zigzag = mouse.archetype.kind === 'runner' ? Math.sin(time / 135 + mouse.phase) * 0.56 : 0;
        moveX += (fleeX - fleeY * zigzag) * mouse.archetype.fleeMultiplier;
        moveY += (fleeY + fleeX * zigzag) * mouse.archetype.fleeMultiplier;
      }

      const moveLength = Math.hypot(moveX, moveY) || 1;
      const actualSpeed = mouse.speed * (mouse.archetype.kind === 'runner' && distance < mouse.archetype.fleeRadius ? 1.18 : 1);
      mouse.container.x += (moveX / moveLength) * actualSpeed * delta / 1000;
      mouse.container.y += (moveY / moveLength) * actualSpeed * delta / 1000;
      mouse.container.x = Phaser.Math.Clamp(mouse.container.x, 34, width - 34);
      mouse.container.y = Phaser.Math.Clamp(mouse.container.y, 65, height - 35);
      mouse.container.setDepth(7 + mouse.container.y / 1000);
      mouse.sprite.setFlipX(moveX < -0.05);
      if (time > mouse.flashUntil) mouse.sprite.clearTint();

      dx = this.cat.x - mouse.container.x;
      dy = this.cat.y - mouse.container.y;
      distance = Math.hypot(dx, dy) || 1;
      if (distance < 55 && time > this.nextCatAttack) {
        const damage = catDamage(this.catStats.strength);
        mouse.health = Math.max(0, mouse.health - damage);
        mouse.flashUntil = time + 170;
        mouse.sprite.setTint(0xffb5a3);
        this.nextCatAttack = time + catAttackInterval(this.catStats.attackSpeed);
        this.playMood('attacking');
        this.showHuntEffect(mouse.container.x, mouse.container.y - 48, `-${damage}`, '#fff3d4');
        this.drawMouseHealth(mouse);
        if (mouse.health <= 0) {
          const reward = mouse.archetype.rewardGold;
          const kind = mouse.archetype.kind;
          const name = mouse.archetype.name;
          const dropId = rollMouseDrop(kind);
          const deadX = mouse.container.x;
          const deadY = mouse.container.y;
          mouse.container.destroy();
          this.mice.splice(index, 1);
          this.huntCaught += 1;
          this.showHuntEffect(deadX, deadY - 15, dropId ? `+${reward} Gold · Fund!` : `+${reward} Gold`, '#ffe39c');
          gameEvents.emit('mouse-caught', { count: this.huntCaught, gold: reward, kind, name, dropId });
          if (this.mode === 'hunt') this.spawnMouse(chooseMouseKind());
          continue;
        }
      }

      if (mouse.archetype.aggressive && distance < mouse.archetype.attackRange && time > mouse.nextAttack) {
        mouse.nextAttack = time + mouse.archetype.attackCooldown;
        gameEvents.emit('cat-hurt', { damage: mouse.archetype.attackDamage, source: mouse.archetype.name });
        this.showHuntEffect(this.cat.x, this.cat.y - 65, 'Autsch!', '#ffd0bd');
        if (this.mode !== 'hunt') break;
      }
    }

    if (time - this.lastHuntStatusEmit > 150) {
      this.lastHuntStatusEmit = time;
      gameEvents.emit('hunt-status', {
        stamina: Math.round(this.currentStamina), staminaMax: maxStamina, caught: this.huntCaught
      });
    }
  }
}