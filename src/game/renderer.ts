import type {
  Building,
  Bullet,
  Enemy,
  FloatingText,
  Particle,
  Pickup,
  Player,
  Vehicle,
} from './types';
import {
  BUILDINGS,
  HORIZONTAL_ROADS,
  TREES,
  VERTICAL_ROADS,
  VILLA_ZONE,
  WORLD_HEIGHT,
  WORLD_WIDTH,
} from './world';

export interface RenderState {
  player: Player;
  vehicles: Vehicle[];
  enemies: Enemy[];
  bullets: Bullet[];
  pickups: Pickup[];
  particles: Particle[];
  floatingTexts: FloatingText[];
  cameraX: number;
  cameraY: number;
  shake: number;
  time: number;
  nearVehicleId: string | null;
}

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: RenderState
) {
  const {
    player,
    vehicles,
    enemies,
    bullets,
    pickups,
    particles,
    floatingTexts,
    cameraX,
    cameraY,
    shake,
    time,
    nearVehicleId,
  } = state;

  ctx.save();
  ctx.clearRect(0, 0, viewW, viewH);

  // Camera shake offset
  const shakeX = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;
  const shakeY = shake > 0.2 ? (Math.random() - 0.5) * shake : 0;

  ctx.translate(-cameraX + shakeX, -cameraY + shakeY);

  // 1. Lush City Turf Base
  ctx.fillStyle = '#4f8f3c';
  ctx.fillRect(0, 0, WORLD_WIDTH, WORLD_HEIGHT);

  // Subtle turf grid pattern for speed reference
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
  ctx.lineWidth = 1;
  const startGridX = Math.floor(cameraX / 120) * 120;
  const endGridX = Math.min(WORLD_WIDTH, cameraX + viewW + 120);
  const startGridY = Math.floor(cameraY / 120) * 120;
  const endGridY = Math.min(WORLD_HEIGHT, cameraY + viewH + 120);
  for (let gx = startGridX; gx <= endGridX; gx += 120) {
    ctx.beginPath();
    ctx.moveTo(gx, startGridY);
    ctx.lineTo(gx, endGridY);
    ctx.stroke();
  }
  for (let gy = startGridY; gy <= endGridY; gy += 120) {
    ctx.beginPath();
    ctx.moveTo(startGridX, gy);
    ctx.lineTo(endGridX, gy);
    ctx.stroke();
  }

  // 2. Sheru Villa Courtyard & Pool
  drawVillaCompound(ctx, time);

  // 3. Sidewalks & Asphalt Roads
  drawRoads(ctx);

  // 4. City Border Wall
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 24;
  ctx.strokeRect(8, 8, WORLD_WIDTH - 16, WORLD_HEIGHT - 16);

  // 5. Pickups
  for (const p of pickups) {
    drawPickup(ctx, p, time);
  }

  // 6. Vehicles
  for (const v of vehicles) {
    const isNear = v.id === nearVehicleId && !player.drivingVehicleId;
    drawVehicle(ctx, v, player.drivingVehicleId === v.id, isNear);
  }

  // 7. Enemies
  for (const e of enemies) {
    drawEnemy(ctx, e);
  }

  // 8. Player (only draw on foot when not driving)
  if (!player.drivingVehicleId) {
    drawPlayer(ctx, player);
  } else {
    // Draw subtle driver nameplate above active car
    ctx.save();
    ctx.font = '700 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fbbf24';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillText('SHERU BHAI', player.x, player.y - 36);
    ctx.restore();
  }

  // 9. Bullets
  for (const b of bullets) {
    ctx.save();
    ctx.fillStyle = b.color;
    ctx.shadowColor = b.color;
    ctx.shadowBlur = 8;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 10. Buildings (drawn with rooftop depth)
  for (const b of BUILDINGS) {
    drawBuilding(ctx, b);
  }

  // 11. Trees
  for (const t of TREES) {
    // Soft shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.arc(t.x + 6, t.y + 8, t.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = t.shade;
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath();
    ctx.arc(t.x - t.radius * 0.28, t.y - t.radius * 0.28, t.radius * 0.52, 0, Math.PI * 2);
    ctx.fill();
  }

  // 12. Particles
  for (const pt of particles) {
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // 13. Floating Text Popups
  for (const ft of floatingTexts) {
    const alpha = Math.max(0, ft.life / ft.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = '700 15px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.shadowColor = 'rgba(0,0,0,0.85)';
    ctx.shadowBlur = 4;
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, ft.y);
    ctx.restore();
  }

  ctx.restore();

  // 14. Minimap (screen space bottom-right)
  drawMinimap(ctx, viewW, viewH, state);
}

function drawVillaCompound(ctx: CanvasRenderingContext2D, time: number) {
  const { x, y, w, h } = VILLA_ZONE;

  // Sandstone terrace
  ctx.fillStyle = '#d6c39f';
  ctx.fillRect(x, y, w, h);

  // Decorative gold border
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 4;
  ctx.strokeRect(x + 2, y + 2, w - 4, h - 4);

  // Luxury Pool on right side of villa
  const poolX = x + 430;
  const poolY = y + 60;
  const poolW = 145;
  const poolH = 220;
  ctx.fillStyle = '#0ea5e9';
  ctx.fillRect(poolX, poolY, poolW, poolH);
  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 5;
  ctx.strokeRect(poolX, poolY, poolW, poolH);

  // Animated water shimmer
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const wy = poolY + 35 + i * 48 + Math.sin(time * 2.2 + i) * 4;
    ctx.beginPath();
    ctx.moveTo(poolX + 20, wy);
    ctx.quadraticCurveTo(poolX + poolW / 2, wy - 7, poolX + poolW - 20, wy);
    ctx.stroke();
  }

  // Safe Zone & Armory Pad
  ctx.fillStyle = 'rgba(16, 185, 129, 0.16)';
  ctx.fillRect(x + 30, y + 265, 260, 120);
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(x + 30, y + 265, 260, 120);
  ctx.setLineDash([]);

  ctx.fillStyle = '#064e3b';
  ctx.font = '700 13px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('VILLA SAFE ZONE · HEAL & ARMORY (B)', x + 160, y + 332);
}

function drawRoads(ctx: CanvasRenderingContext2D) {
  // Sidewalks
  ctx.fillStyle = '#94a3b8';
  for (const r of HORIZONTAL_ROADS) {
    ctx.fillRect(0, r.y - 14, WORLD_WIDTH, r.h + 28);
  }
  for (const r of VERTICAL_ROADS) {
    ctx.fillRect(r.x - 14, 0, r.w + 28, WORLD_HEIGHT);
  }

  // Asphalt surface
  ctx.fillStyle = '#334155';
  for (const r of HORIZONTAL_ROADS) {
    ctx.fillRect(0, r.y, WORLD_WIDTH, r.h);
  }
  for (const r of VERTICAL_ROADS) {
    ctx.fillRect(r.x, 0, r.w, WORLD_HEIGHT);
  }

  // Dashed lane dividers
  ctx.fillStyle = '#fbbf24';
  for (const r of HORIZONTAL_ROADS) {
    const midY = r.y + r.h / 2 - 3;
    for (let x = 20; x < WORLD_WIDTH; x += 90) {
      ctx.fillRect(x, midY, 46, 6);
    }
  }
  for (const r of VERTICAL_ROADS) {
    const midX = r.x + r.w / 2 - 3;
    for (let y = 20; y < WORLD_HEIGHT; y += 90) {
      ctx.fillRect(midX, y, 6, 46);
    }
  }

  // Zebra Crosswalks at intersections
  ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
  for (const hr of HORIZONTAL_ROADS) {
    for (const vr of VERTICAL_ROADS) {
      for (let s = 10; s < hr.h - 10; s += 20) {
        ctx.fillRect(vr.x - 18, hr.y + s, 14, 10);
        ctx.fillRect(vr.x + vr.w + 4, hr.y + s, 14, 10);
      }
    }
  }
}

function drawBuilding(ctx: CanvasRenderingContext2D, b: Building) {
  // Drop shadow
  ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
  ctx.fillRect(b.x + 12, b.y + 14, b.w, b.h);

  // Exterior wall
  ctx.fillStyle = b.wallColor;
  ctx.fillRect(b.x, b.y, b.w, b.h);

  // Roof deck inset
  ctx.fillStyle = b.roofColor;
  ctx.fillRect(b.x + 12, b.y + 12, b.w - 24, b.h - 24);

  // Architectural roof trim
  ctx.strokeStyle = b.isVilla ? '#fbbf24' : 'rgba(255,255,255,0.2)';
  ctx.lineWidth = b.isVilla ? 3 : 2;
  ctx.strokeRect(b.x + 12, b.y + 12, b.w - 24, b.h - 24);

  // Windows on lower facade
  ctx.fillStyle = '#7dd3fc';
  const winCount = Math.floor((b.w - 40) / 55);
  for (let i = 0; i < winCount; i++) {
    ctx.fillRect(b.x + 26 + i * 55, b.y + b.h - 12, 26, 8);
  }

  // Doorway on Villa
  if (b.isVilla) {
    ctx.fillStyle = '#451a03';
    ctx.fillRect(b.x + b.w / 2 - 22, b.y + b.h - 14, 44, 14);
  }

  // Rooftop label
  ctx.save();
  ctx.font = '800 18px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = b.isVilla ? '#fef08a' : '#f8fafc';
  ctx.shadowColor = 'rgba(0,0,0,0.75)';
  ctx.shadowBlur = 4;
  ctx.fillText(b.name, b.x + b.w / 2, b.y + b.h / 2);
  ctx.restore();
}

function drawPickup(ctx: CanvasRenderingContext2D, p: Pickup, time: number) {
  const bob = Math.sin(time * 4 + p.bobOffset) * 3;
  const px = p.x;
  const py = p.y + bob;

  ctx.save();
  // Ground glow
  ctx.fillStyle =
    p.kind === 'gold'
      ? 'rgba(245, 158, 11, 0.28)'
      : p.kind === 'medkit'
        ? 'rgba(16, 185, 129, 0.28)'
        : 'rgba(56, 189, 248, 0.28)';
  ctx.beginPath();
  ctx.arc(p.x, p.y + 4, 20, 0, Math.PI * 2);
  ctx.fill();

  if (p.kind === 'gold') {
    ctx.fillStyle = '#f59e0b';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(px, py, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#451a03';
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('₹', px, py + 1);
  } else if (p.kind === 'medkit') {
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.fillRect(px - 12, py - 10, 24, 20);
    ctx.strokeRect(px - 12, py - 10, 24, 20);

    ctx.fillStyle = '#dc2626';
    ctx.fillRect(px - 2.5, py - 6, 5, 12);
    ctx.fillRect(px - 6, py - 2.5, 12, 5);
  } else {
    ctx.fillStyle = '#1e293b';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.fillRect(px - 12, py - 10, 24, 20);
    ctx.strokeRect(px - 12, py - 10, 24, 20);

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(px - 6, py - 5, 3, 10);
    ctx.fillRect(px - 1, py - 5, 3, 10);
    ctx.fillRect(px + 4, py - 5, 3, 10);
  }
  ctx.restore();
}

function drawVehicle(
  ctx: CanvasRenderingContext2D,
  v: Vehicle,
  isDriven: boolean,
  isNear: boolean
) {
  ctx.save();
  ctx.translate(v.x, v.y);
  ctx.rotate(v.angle);

  // Shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.36)';
  ctx.beginPath();
  ctx.roundRect(-v.width / 2 + 4, -v.height / 2 + 5, v.width, v.height, 8);
  ctx.fill();

  // Wheels
  ctx.fillStyle = '#0f172a';
  const wx = v.width * 0.28;
  const wy = v.height * 0.46;
  ctx.fillRect(-wx - 6, -wy - 3, 13, 5);
  ctx.fillRect(wx - 6, -wy - 3, 13, 5);
  ctx.fillRect(-wx - 6, wy - 2, 13, 5);
  ctx.fillRect(wx - 6, wy - 2, 13, 5);

  // Chassis
  ctx.fillStyle = v.color;
  ctx.strokeStyle = isDriven ? '#fef08a' : '#0f172a';
  ctx.lineWidth = isDriven ? 2.5 : 2;
  ctx.beginPath();
  ctx.roundRect(-v.width / 2, -v.height / 2, v.width, v.height, 8);
  ctx.fill();
  ctx.stroke();

  // Racing / accent stripe
  ctx.fillStyle = v.accentColor;
  ctx.fillRect(-v.width / 2 + 6, -3, v.width - 12, 6);

  // Cabin & Windshield
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.roundRect(-v.width * 0.16, -v.height * 0.36, v.width * 0.42, v.height * 0.72, 4);
  ctx.fill();

  ctx.fillStyle = '#7dd3fc';
  ctx.fillRect(v.width * 0.08, -v.height * 0.32, 10, v.height * 0.64);

  // Headlights
  ctx.fillStyle = '#fef9c3';
  ctx.fillRect(v.width / 2 - 4, -v.height * 0.36, 4, 7);
  ctx.fillRect(v.width / 2 - 4, v.height * 0.36 - 7, 4, 7);

  if (isDriven && Math.abs(v.speed) > 40) {
    ctx.fillStyle = 'rgba(254, 249, 195, 0.14)';
    ctx.beginPath();
    ctx.moveTo(v.width / 2, -v.height * 0.35);
    ctx.lineTo(v.width / 2 + 120, -v.height * 1.1);
    ctx.lineTo(v.width / 2 + 120, v.height * 1.1);
    ctx.lineTo(v.width / 2, v.height * 0.35);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();

  if (isNear) {
    ctx.save();
    ctx.font = '700 12px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#0f172a';
    const label = `${v.name} · Press E`;
    const tw = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.beginPath();
    ctx.roundRect(v.x - tw / 2, v.y - 44, tw, 22, 6);
    ctx.fill();
    ctx.fillStyle = '#fbbf24';
    ctx.fillText(label, v.x, v.y - 29);
    ctx.restore();
  }
}

function drawPlayer(ctx: CanvasRenderingContext2D, p: Player) {
  ctx.save();
  ctx.translate(p.x, p.y);

  // Invulnerability blink
  if (p.invulnerableTimer > 0 && Math.floor(p.invulnerableTimer * 14) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }

  ctx.save();
  ctx.rotate(p.angle);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.arc(3, 4, 17, 0, Math.PI * 2);
  ctx.fill();

  // Gun arm
  ctx.fillStyle = '#334155';
  ctx.fillRect(6, 4, 18, 6);
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(16, 3, 12, 5);

  // Shoulders / Charcoal Jacket
  ctx.fillStyle = '#1e293b';
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 14, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#d99b66';
  ctx.beginPath();
  ctx.arc(2, 0, 10, 0, Math.PI * 2);
  ctx.fill();

  // Hair
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(-1, 0, 10, Math.PI * 0.55, Math.PI * 1.45);
  ctx.fill();

  // Signature Aviator Sunglasses
  ctx.fillStyle = '#020617';
  ctx.fillRect(6, -7, 5, 6);
  ctx.fillRect(6, 1, 5, 6);

  ctx.restore();

  // Name Tag
  ctx.font = '700 13px "Barlow Condensed", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 4;
  ctx.fillText('SHERU BHAI', 0, -26);

  ctx.restore();
}

function drawEnemy(ctx: CanvasRenderingContext2D, e: Enemy) {
  const radius = e.kind === 'boss' ? 21 : e.kind === 'enforcer' ? 16 : 14;
  ctx.save();
  ctx.translate(e.x, e.y);

  ctx.save();
  ctx.rotate(e.angle);

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.arc(3, 4, radius + 1, 0, Math.PI * 2);
  ctx.fill();

  // Weapon
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(6, 3, radius + 6, 5);

  // Body
  ctx.fillStyle =
    e.hitFlash > 0
      ? '#ffffff'
      : e.kind === 'boss'
        ? '#7e22ce'
        : e.kind === 'enforcer'
          ? '#b91c1c'
          : '#dc2626';
  ctx.strokeStyle = e.kind === 'boss' ? '#fbbf24' : '#450a0a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Head
  ctx.fillStyle = '#eab38f';
  ctx.beginPath();
  ctx.arc(2, 0, radius * 0.56, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Health Bar (shown when damaged or boss)
  if (e.hp < e.maxHp || e.kind === 'boss') {
    const bw = e.kind === 'boss' ? 44 : 30;
    const bh = 5;
    const ratio = Math.max(0, e.hp / e.maxHp);
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.fillRect(-bw / 2, -radius - 13, bw, bh);
    ctx.fillStyle = e.kind === 'boss' ? '#fbbf24' : '#ef4444';
    ctx.fillRect(-bw / 2, -radius - 13, bw * ratio, bh);
  }

  ctx.restore();
}

function drawMinimap(
  ctx: CanvasRenderingContext2D,
  viewW: number,
  viewH: number,
  state: RenderState
) {
  const mw = Math.min(180, Math.max(130, viewW * 0.16));
  const mh = (mw * WORLD_HEIGHT) / WORLD_WIDTH;
  const mx = viewW - mw - 16;
  const my = viewH - mh - 16;

  const sx = mw / WORLD_WIDTH;
  const sy = mh / WORLD_HEIGHT;

  ctx.save();
  ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(mx, my, mw, mh, 8);
  ctx.fill();
  ctx.stroke();

  // Roads
  ctx.fillStyle = 'rgba(100, 116, 139, 0.65)';
  for (const r of HORIZONTAL_ROADS) {
    ctx.fillRect(mx, my + r.y * sy, mw, Math.max(2, r.h * sy));
  }
  for (const r of VERTICAL_ROADS) {
    ctx.fillRect(mx + r.x * sx, my, Math.max(2, r.w * sx), mh);
  }

  // Villa
  ctx.fillStyle = 'rgba(245, 158, 11, 0.25)';
  ctx.fillRect(
    mx + VILLA_ZONE.x * sx,
    my + VILLA_ZONE.y * sy,
    VILLA_ZONE.w * sx,
    VILLA_ZONE.h * sy
  );

  // Buildings
  for (const b of BUILDINGS) {
    ctx.fillStyle = b.isVilla ? '#fbbf24' : '#64748b';
    ctx.fillRect(mx + b.x * sx, my + b.y * sy, Math.max(3, b.w * sx), Math.max(3, b.h * sy));
  }

  // Pickups
  for (const p of state.pickups) {
    ctx.fillStyle = p.kind === 'gold' ? '#facc15' : p.kind === 'medkit' ? '#34d399' : '#38bdf8';
    ctx.fillRect(mx + p.x * sx - 1.5, my + p.y * sy - 1.5, 3, 3);
  }

  // Vehicles
  for (const v of state.vehicles) {
    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(mx + v.x * sx - 2, my + v.y * sy - 2, 4, 4);
  }

  // Enemies
  for (const e of state.enemies) {
    ctx.fillStyle = e.kind === 'boss' ? '#c084fc' : '#ef4444';
    ctx.beginPath();
    ctx.arc(mx + e.x * sx, my + e.y * sy, e.kind === 'boss' ? 3 : 2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Player dot
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + state.player.x * sx, my + state.player.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#f59e0b';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}
