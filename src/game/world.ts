import type { Building, Pickup, Tree, Vehicle } from './types';

export const WORLD_WIDTH = 2400;
export const WORLD_HEIGHT = 1600;

// Sheru Villa Courtyard Safe Zone
export const VILLA_ZONE = {
  x: 1620,
  y: 120,
  w: 620,
  h: 430,
};

export const HORIZONTAL_ROADS = [
  { y: 480, h: 130 },
  { y: 1040, h: 130 },
];

export const VERTICAL_ROADS = [
  { x: 520, w: 130 },
  { x: 1320, w: 130 },
  { x: 1980, w: 120 },
];

export const BUILDINGS: Building[] = [
  {
    id: 'sheru-villa',
    name: 'SHERU VILLA',
    x: 1730,
    y: 150,
    w: 290,
    h: 190,
    wallColor: '#e7c69a',
    roofColor: '#8d3829',
    isVilla: true,
    solid: true,
  },
  {
    id: 'bazaar-north',
    name: 'CHANDNI BAZAAR',
    x: 140,
    y: 130,
    w: 280,
    h: 220,
    wallColor: '#d9b99b',
    roofColor: '#b45309',
    solid: true,
  },
  {
    id: 'gold-bank',
    name: 'CITY GOLD BANK',
    x: 780,
    y: 140,
    w: 320,
    h: 210,
    wallColor: '#cbd5e1',
    roofColor: '#334155',
    solid: true,
  },
  {
    id: 'metro-depot',
    name: 'METRO DEPOT',
    x: 150,
    y: 710,
    w: 260,
    h: 230,
    wallColor: '#94a3b8',
    roofColor: '#1e293b',
    solid: true,
  },
  {
    id: 'taj-plaza',
    name: 'ROYAL PLAZA',
    x: 780,
    y: 700,
    w: 340,
    h: 240,
    wallColor: '#f3e5ab',
    roofColor: '#7c2d12',
    solid: true,
  },
  {
    id: 'harbor-warehouse',
    name: 'DOCKSIDE CARGO',
    x: 1580,
    y: 720,
    w: 290,
    h: 220,
    wallColor: '#9ca3af',
    roofColor: '#374151',
    solid: true,
  },
  {
    id: 'cinema-hall',
    name: 'REX CINEMA',
    x: 160,
    y: 1260,
    w: 280,
    h: 210,
    wallColor: '#fca5a5',
    roofColor: '#991b1b',
    solid: true,
  },
  {
    id: 'spice-market',
    name: 'SPICE MARKET',
    x: 820,
    y: 1270,
    w: 310,
    h: 210,
    wallColor: '#fde68a',
    roofColor: '#92400e',
    solid: true,
  },
  {
    id: 'villa-garage',
    name: 'SHERU GARAGE',
    x: 1580,
    y: 1260,
    w: 270,
    h: 200,
    wallColor: '#cbd5e1',
    roofColor: '#0f172a',
    solid: true,
  },
];

export const TREES: Tree[] = [
  { x: 90, y: 90, radius: 26, shade: '#2f6e32' },
  { x: 460, y: 180, radius: 24, shade: '#367c39' },
  { x: 710, y: 210, radius: 28, shade: '#2d6830' },
  { x: 1190, y: 170, radius: 25, shade: '#357a38' },
  { x: 1550, y: 220, radius: 26, shade: '#2f6e32' },
  { x: 2240, y: 190, radius: 28, shade: '#357a38' },
  { x: 2230, y: 420, radius: 24, shade: '#2d6830' },
  { x: 100, y: 670, radius: 26, shade: '#357a38' },
  { x: 700, y: 740, radius: 25, shade: '#2f6e32' },
  { x: 1210, y: 760, radius: 28, shade: '#367c39' },
  { x: 1510, y: 670, radius: 24, shade: '#2d6830' },
  { x: 2200, y: 750, radius: 30, shade: '#2f6e32' },
  { x: 2220, y: 920, radius: 26, shade: '#357a38' },
  { x: 110, y: 1240, radius: 26, shade: '#2f6e32' },
  { x: 710, y: 1320, radius: 27, shade: '#367c39' },
  { x: 1230, y: 1360, radius: 25, shade: '#2d6830' },
  { x: 2210, y: 1310, radius: 28, shade: '#357a38' },
];

export function createInitialVehicles(): Vehicle[] {
  return [
    {
      id: 'sheru-suv',
      name: 'Sheru SUV',
      kind: 'suv',
      x: 1680,
      y: 410,
      angle: Math.PI,
      speed: 0,
      hp: 250,
      maxHp: 250,
      color: '#2563eb',
      accentColor: '#f59e0b',
      width: 68,
      height: 38,
    },
    {
      id: 'gold-coupe',
      name: 'King Coupe',
      kind: 'coupe',
      x: 940,
      y: 545,
      angle: 0,
      speed: 0,
      hp: 180,
      maxHp: 180,
      color: '#f59e0b',
      accentColor: '#0f172a',
      width: 64,
      height: 34,
    },
    {
      id: 'city-taxi',
      name: 'Mumbai Taxi',
      kind: 'taxi',
      x: 585,
      y: 840,
      angle: -Math.PI / 2,
      speed: 0,
      hp: 200,
      maxHp: 200,
      color: '#eab308',
      accentColor: '#1e293b',
      width: 62,
      height: 34,
    },
    {
      id: 'harbor-suv',
      name: 'Armored Jeep',
      kind: 'suv',
      x: 1385,
      y: 1105,
      angle: 0,
      speed: 0,
      hp: 260,
      maxHp: 260,
      color: '#0f766e',
      accentColor: '#e2e8f0',
      width: 70,
      height: 38,
    },
  ];
}

export function createInitialPickups(): Pickup[] {
  return [
    { id: 'p-1', kind: 'gold', x: 350, y: 420, value: 100, bobOffset: 0.2 },
    { id: 'p-2', kind: 'gold', x: 960, y: 410, value: 150, bobOffset: 1.1 },
    { id: 'p-3', kind: 'ammo', x: 585, y: 650, value: 20, bobOffset: 2.0 },
    { id: 'p-4', kind: 'gold', x: 1385, y: 545, value: 100, bobOffset: 0.7 },
    { id: 'p-5', kind: 'medkit', x: 1180, y: 1105, value: 35, bobOffset: 1.7 },
    { id: 'p-6', kind: 'gold', x: 470, y: 1105, value: 120, bobOffset: 2.5 },
    { id: 'p-7', kind: 'ammo', x: 1500, y: 980, value: 25, bobOffset: 0.9 },
    { id: 'p-8', kind: 'gold', x: 2040, y: 850, value: 150, bobOffset: 1.4 },
  ];
}

export function resolveCircleBuildingCollision(
  x: number,
  y: number,
  radius: number
): { x: number; y: number; collided: boolean } {
  let nx = Math.max(radius + 16, Math.min(WORLD_WIDTH - radius - 16, x));
  let ny = Math.max(radius + 16, Math.min(WORLD_HEIGHT - radius - 16, y));
  let collided = nx !== x || ny !== y;

  for (const b of BUILDINGS) {
    if (!b.solid) continue;
    const closestX = Math.max(b.x, Math.min(nx, b.x + b.w));
    const closestY = Math.max(b.y, Math.min(ny, b.y + b.h));
    const dx = nx - closestX;
    const dy = ny - closestY;
    const distSq = dx * dx + dy * dy;

    if (distSq < radius * radius) {
      collided = true;
      const dist = Math.sqrt(distSq);
      if (dist > 0.001) {
        const push = radius - dist;
        nx += (dx / dist) * push;
        ny += (dy / dist) * push;
      } else {
        // Inside building, push out via nearest edge
        const left = Math.abs(nx - b.x);
        const right = Math.abs(b.x + b.w - nx);
        const top = Math.abs(ny - b.y);
        const bottom = Math.abs(b.y + b.h - ny);
        const minEdge = Math.min(left, right, top, bottom);
        if (minEdge === left) nx = b.x - radius;
        else if (minEdge === right) nx = b.x + b.w + radius;
        else if (minEdge === top) ny = b.y - radius;
        else ny = b.y + b.h + radius;
      }
    }
  }

  return { x: nx, y: ny, collided };
}

export function isInsideVillaZone(x: number, y: number): boolean {
  return (
    x >= VILLA_ZONE.x &&
    x <= VILLA_ZONE.x + VILLA_ZONE.w &&
    y >= VILLA_ZONE.y &&
    y <= VILLA_ZONE.y + VILLA_ZONE.h
  );
}
