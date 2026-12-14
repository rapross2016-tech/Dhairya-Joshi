export type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Upgrades {
  maxHpLevel: number;
  weaponLevel: number;
  carLevel: number;
}

export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  gold: number;
  ammo: number;
  score: number;
  kills: number;
  drivingVehicleId: string | null;
  invulnerableTimer: number;
  shootCooldown: number;
  walkCycle: number;
}

export type VehicleKind = 'suv' | 'coupe' | 'taxi';

export interface Vehicle {
  id: string;
  name: string;
  kind: VehicleKind;
  x: number;
  y: number;
  angle: number;
  speed: number;
  hp: number;
  maxHp: number;
  color: string;
  accentColor: string;
  width: number;
  height: number;
}

export type EnemyKind = 'thug' | 'enforcer' | 'boss';

export interface Enemy {
  id: string;
  kind: EnemyKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  hp: number;
  maxHp: number;
  speed: number;
  shootTimer: number;
  hitFlash: number;
  rewardGold: number;
  rewardScore: number;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromPlayer: boolean;
  damage: number;
  life: number;
  color: string;
  radius: number;
}

export type PickupKind = 'gold' | 'ammo' | 'medkit';

export interface Pickup {
  id: string;
  kind: PickupKind;
  x: number;
  y: number;
  value: number;
  bobOffset: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface Building {
  id: string;
  name: string;
  x: number;
  y: number;
  w: number;
  h: number;
  wallColor: string;
  roofColor: string;
  isVilla?: boolean;
  solid: boolean;
}

export interface Tree {
  x: number;
  y: number;
  radius: number;
  shade: string;
}

export interface HudSnapshot {
  hp: number;
  maxHp: number;
  gold: number;
  ammo: number;
  score: number;
  kills: number;
  wave: number;
  drivingName: string | null;
  nearVehicleName: string | null;
  inVillaZone: boolean;
  wantedLevel: number;
}
