import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Car,
  Crosshair,
  Gamepad2,
  Pause,
  Play,
  RotateCcw,
  ShoppingBag,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { SheruPortrait } from './components/SheruPortrait';
import { VillaArmoryModal } from './components/VillaArmoryModal';
import { renderWorld } from './game/renderer';
import { sound } from './game/sound';
import type {
  Bullet,
  Enemy,
  EnemyKind,
  FloatingText,
  GamePhase,
  HudSnapshot,
  Particle,
  Pickup,
  Player,
  Upgrades,
  Vehicle,
} from './game/types';
import {
  WORLD_HEIGHT,
  WORLD_WIDTH,
  createInitialPickups,
  createInitialVehicles,
  isInsideVillaZone,
  resolveCircleBuildingCollision,
} from './game/world';

const BEST_SCORE_KEY = 'sheru_bhai_best_score_v1';
const BEST_GOLD_KEY = 'sheru_bhai_best_gold_v1';

interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  fire: boolean;
  mouseX: number;
  mouseY: number;
  mouseActive: boolean;
}

function loadNumber(key: string): number {
  try {
    const val = localStorage.getItem(key);
    return val ? Math.max(0, parseInt(val, 10) || 0) : 0;
  } catch {
    return 0;
  }
}

function saveNumber(key: string, value: number) {
  try {
    localStorage.setItem(key, String(Math.floor(value)));
  } catch {
    // ignore storage quota errors
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const phaseRef = useRef<GamePhase>('TITLE_MENU');
  const [armoryOpen, setArmoryOpen] = useState(false);
  const armoryOpenRef = useRef(false);
  const [muted, setMuted] = useState(false);
  const [showTouchPad, setShowTouchPad] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const [bestScore, setBestScore] = useState(() => loadNumber(BEST_SCORE_KEY));
  const bestScoreRef = useRef(bestScore);
  const [bestGold, setBestGold] = useState(() => loadNumber(BEST_GOLD_KEY));
  const bestGoldRef = useRef(bestGold);
  const [upgrades, setUpgrades] = useState<Upgrades>({
    maxHpLevel: 0,
    weaponLevel: 0,
    carLevel: 0,
  });
  const upgradesRef = useRef<Upgrades>(upgrades);

  const [hud, setHud] = useState<HudSnapshot>({
    hp: 100,
    maxHp: 100,
    gold: 0,
    ammo: 30,
    score: 0,
    kills: 0,
    wave: 1,
    drivingName: null,
    nearVehicleName: null,
    inVillaZone: true,
    wantedLevel: 1,
  });

  // Mutable simulation state inside refs for 60fps loop
  const playerRef = useRef<Player>({
    x: 1760,
    y: 410,
    vx: 0,
    vy: 0,
    angle: Math.PI,
    hp: 100,
    maxHp: 100,
    gold: 0,
    ammo: 30,
    score: 0,
    kills: 0,
    drivingVehicleId: null,
    invulnerableTimer: 0,
    shootCooldown: 0,
    walkCycle: 0,
  });

  const vehiclesRef = useRef<Vehicle[]>(createInitialVehicles());
  const enemiesRef = useRef<Enemy[]>([]);
  const bulletsRef = useRef<Bullet[]>([]);
  const pickupsRef = useRef<Pickup[]>(createInitialPickups());
  const particlesRef = useRef<Particle[]>([]);
  const floatingTextsRef = useRef<FloatingText[]>([]);
  const waveRef = useRef(1);
  const cameraRef = useRef({ x: 1100, y: 80, shake: 0 });
  const inputRef = useRef<InputState>({
    up: false,
    down: false,
    left: false,
    right: false,
    fire: false,
    mouseX: 0,
    mouseY: 0,
    mouseActive: false,
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2400);
  }, []);

  const spawnParticles = useCallback(
    (x: number, y: number, color: string, count: number, speed = 130) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const mag = (0.3 + Math.random() * 0.7) * speed;
        particlesRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * mag,
          vy: Math.sin(angle) * mag,
          life: 0.3 + Math.random() * 0.35,
          maxLife: 0.65,
          size: 2 + Math.random() * 3,
          color,
        });
      }
    },
    []
  );

  const spawnFloatingText = useCallback((x: number, y: number, text: string, color: string) => {
    floatingTextsRef.current.push({
      x,
      y,
      text,
      color,
      life: 1.0,
      maxLife: 1.0,
    });
  }, []);

  const spawnWaveEnemies = useCallback((waveNum: number) => {
    const count = 4 + waveNum * 2;
    const spawned: Enemy[] = [];
    const spawnSpots = [
      { x: 260, y: 420 },
      { x: 640, y: 310 },
      { x: 1180, y: 390 },
      { x: 585, y: 980 },
      { x: 1180, y: 950 },
      { x: 1385, y: 660 },
      { x: 420, y: 1120 },
      { x: 1080, y: 1130 },
      { x: 1960, y: 980 },
      { x: 2150, y: 1280 },
      { x: 600, y: 1420 },
    ];

    for (let i = 0; i < count; i++) {
      const spot = spawnSpots[i % spawnSpots.length];
      const jitterX = spot.x + (Math.random() - 0.5) * 90;
      const jitterY = spot.y + (Math.random() - 0.5) * 90;
      const resolved = resolveCircleBuildingCollision(jitterX, jitterY, 18);

      let kind: EnemyKind = 'thug';
      if (waveNum >= 3 && i === count - 1 && waveNum % 2 === 1) {
        kind = 'boss';
      } else if (waveNum >= 2 && i % 3 === 1) {
        kind = 'enforcer';
      }

      const maxHp = kind === 'boss' ? 180 + waveNum * 25 : kind === 'enforcer' ? 75 + waveNum * 8 : 45 + waveNum * 5;
      spawned.push({
        id: `enemy-${waveNum}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        kind,
        x: resolved.x,
        y: resolved.y,
        vx: 0,
        vy: 0,
        angle: Math.random() * Math.PI * 2,
        hp: maxHp,
        maxHp,
        speed: kind === 'boss' ? 92 : kind === 'enforcer' ? 115 : 102 + Math.min(35, waveNum * 4),
        shootTimer: 1.0 + Math.random() * 1.4,
        hitFlash: 0,
        rewardGold: kind === 'boss' ? 250 : kind === 'enforcer' ? 90 : 50,
        rewardScore: kind === 'boss' ? 400 : kind === 'enforcer' ? 150 : 100,
      });
    }
    enemiesRef.current = spawned;

    // Replenish street pickups each wave
    if (pickupsRef.current.length < 10) {
      const bonusSpots = [
        { x: 585, y: 545, kind: 'ammo' as const, val: 25 },
        { x: 1385, y: 545, kind: 'gold' as const, val: 120 },
        { x: 960, y: 1105, kind: 'medkit' as const, val: 40 },
        { x: 300, y: 1105, kind: 'gold' as const, val: 100 },
      ];
      for (const bs of bonusSpots) {
        pickupsRef.current.push({
          id: `pk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          kind: bs.kind,
          x: bs.x + (Math.random() - 0.5) * 40,
          y: bs.y + (Math.random() - 0.5) * 40,
          value: bs.val,
          bobOffset: Math.random() * Math.PI * 2,
        });
      }
    }
  }, []);

  const syncHud = useCallback(() => {
    const p = playerRef.current;
    const drivingVehicle = p.drivingVehicleId
      ? vehiclesRef.current.find((v) => v.id === p.drivingVehicleId) || null
      : null;

    let nearVehicle: Vehicle | null = null;
    if (!drivingVehicle) {
      let bestDist = 82;
      for (const v of vehiclesRef.current) {
        const d = Math.hypot(v.x - p.x, v.y - p.y);
        if (d < bestDist) {
          bestDist = d;
          nearVehicle = v;
        }
      }
    }

    setHud({
      hp: Math.max(0, Math.round(p.hp)),
      maxHp: p.maxHp,
      gold: p.gold,
      ammo: p.ammo,
      score: p.score,
      kills: p.kills,
      wave: waveRef.current,
      drivingName: drivingVehicle ? drivingVehicle.name : null,
      nearVehicleName: nearVehicle ? nearVehicle.name : null,
      inVillaZone: isInsideVillaZone(p.x, p.y),
      wantedLevel: Math.min(5, waveRef.current),
    });
  }, []);

  const startNewGame = useCallback(() => {
    const initialUpgrades: Upgrades = { maxHpLevel: 0, weaponLevel: 0, carLevel: 0 };
    upgradesRef.current = initialUpgrades;
    setUpgrades(initialUpgrades);
    setArmoryOpen(false);
    armoryOpenRef.current = false;

    playerRef.current = {
      x: 1760,
      y: 410,
      vx: 0,
      vy: 0,
      angle: Math.PI,
      hp: 100,
      maxHp: 100,
      gold: 100,
      ammo: 40,
      score: 0,
      kills: 0,
      drivingVehicleId: null,
      invulnerableTimer: 1.0,
      shootCooldown: 0,
      walkCycle: 0,
    };

    vehiclesRef.current = createInitialVehicles();
    pickupsRef.current = createInitialPickups();
    bulletsRef.current = [];
    particlesRef.current = [];
    floatingTextsRef.current = [];
    waveRef.current = 1;
    spawnWaveEnemies(1);

    phaseRef.current = 'PLAYING';
    setPhase('PLAYING');
    syncHud();
    showToast('Sheru Bhai streets par utar gaya!');
  }, [showToast, spawnWaveEnemies, syncHud]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'PLAYING') {
      phaseRef.current = 'PAUSED';
      setPhase('PAUSED');
    } else if (phaseRef.current === 'PAUSED') {
      phaseRef.current = 'PLAYING';
      setPhase('PLAYING');
    }
  }, []);

  const toggleDrive = useCallback(() => {
    if (phaseRef.current !== 'PLAYING' || armoryOpenRef.current) return;
    const p = playerRef.current;

    if (p.drivingVehicleId) {
      const v = vehiclesRef.current.find((item) => item.id === p.drivingVehicleId);
      p.drivingVehicleId = null;
      if (v) {
        v.speed = 0;
        const exitOffsetX = Math.cos(v.angle + Math.PI / 2) * 34;
        const exitOffsetY = Math.sin(v.angle + Math.PI / 2) * 34;
        const safePos = resolveCircleBuildingCollision(v.x + exitOffsetX, v.y + exitOffsetY, 16);
        p.x = safePos.x;
        p.y = safePos.y;
      }
      sound.playCarDoor(false);
      showToast('Sheru Bhai car se utar gaya!');
      syncHud();
      return;
    }

    // Find nearest vehicle within 82px
    let nearest: Vehicle | null = null;
    let bestDist = 82;
    for (const v of vehiclesRef.current) {
      const d = Math.hypot(v.x - p.x, v.y - p.y);
      if (d < bestDist) {
        bestDist = d;
        nearest = v;
      }
    }

    if (nearest) {
      p.drivingVehicleId = nearest.id;
      p.x = nearest.x;
      p.y = nearest.y;
      sound.playCarDoor(true);
      showToast(`Sheru Bhai ${nearest.name} mein baith gaya!`);
      syncHud();
    } else {
      showToast('Paas koi gaadi nahi hai — gaadi ke paas jao!');
    }
  }, [showToast, syncHud]);

  const triggerFire = useCallback(() => {
    if (phaseRef.current !== 'PLAYING' || armoryOpenRef.current) return;
    const p = playerRef.current;
    if (p.shootCooldown > 0) return;

    if (p.ammo <= 0) {
      p.shootCooldown = 0.25;
      showToast('Ammo khatam! Ammo crate uthao ya Villa Armory jao.');
      return;
    }

    const wLevel = upgradesRef.current.weaponLevel;
    p.ammo -= 1;
    p.shootCooldown = Math.max(0.11, 0.22 - wLevel * 0.022);

    const muzzleDist = p.drivingVehicleId ? 34 : 24;
    const bx = p.x + Math.cos(p.angle) * muzzleDist;
    const by = p.y + Math.sin(p.angle) * muzzleDist;
    const bulletSpeed = 760 + wLevel * 50;
    const damage = 26 + wLevel * 8;

    bulletsRef.current.push({
      x: bx,
      y: by,
      vx: Math.cos(p.angle) * bulletSpeed,
      vy: Math.sin(p.angle) * bulletSpeed,
      fromPlayer: true,
      damage,
      life: 0.95,
      color: '#fde047',
      radius: 4.5,
    });

    // At weapon level 3+, add a tight bonus twin tracer
    if (wLevel >= 3) {
      const spread = 0.09;
      bulletsRef.current.push({
        x: bx,
        y: by,
        vx: Math.cos(p.angle + spread) * bulletSpeed,
        vy: Math.sin(p.angle + spread) * bulletSpeed,
        fromPlayer: true,
        damage: Math.round(damage * 0.65),
        life: 0.85,
        color: '#fb923c',
        radius: 3.5,
      });
    }

    spawnParticles(bx, by, '#fef08a', 4, 90);
    sound.playShoot(wLevel >= 2);
    cameraRef.current.shake = Math.max(cameraRef.current.shake, 2.5);
  }, [showToast, spawnParticles]);

  const openArmory = useCallback(() => {
    if (phaseRef.current !== 'PLAYING') return;
    if (!isInsideVillaZone(playerRef.current.x, playerRef.current.y)) {
      showToast('Armory sirf Sheru Villa Safe Zone mein khulti hai!');
      return;
    }
    armoryOpenRef.current = true;
    setArmoryOpen(true);
  }, [showToast]);

  const closeArmory = useCallback(() => {
    armoryOpenRef.current = false;
    setArmoryOpen(false);
    syncHud();
  }, [syncHud]);

  // Armory handlers
  const handleBuyAmmo = () => {
    const p = playerRef.current;
    if (p.gold < 50) return;
    p.gold -= 50;
    p.ammo += 30;
    sound.playGold();
    syncHud();
  };

  const handleBuyMedkit = () => {
    const p = playerRef.current;
    if (p.gold < 75 || p.hp >= p.maxHp) return;
    p.gold -= 75;
    p.hp = Math.min(p.maxHp, p.hp + 50);
    sound.playHeal();
    syncHud();
  };

  const handleUpgradeArmor = () => {
    const p = playerRef.current;
    const cost = 150 + upgradesRef.current.maxHpLevel * 100;
    if (p.gold < cost || upgradesRef.current.maxHpLevel >= 5) return;
    p.gold -= cost;
    const next = { ...upgradesRef.current, maxHpLevel: upgradesRef.current.maxHpLevel + 1 };
    upgradesRef.current = next;
    setUpgrades(next);
    p.maxHp += 25;
    p.hp = Math.min(p.maxHp, p.hp + 25);
    sound.playHeal();
    syncHud();
  };

  const handleUpgradeWeapon = () => {
    const p = playerRef.current;
    const cost = 200 + upgradesRef.current.weaponLevel * 120;
    if (p.gold < cost || upgradesRef.current.weaponLevel >= 5) return;
    p.gold -= cost;
    const next = { ...upgradesRef.current, weaponLevel: upgradesRef.current.weaponLevel + 1 };
    upgradesRef.current = next;
    setUpgrades(next);
    sound.playGold();
    syncHud();
  };

  const handleUpgradeCar = () => {
    const p = playerRef.current;
    const cost = 180 + upgradesRef.current.carLevel * 110;
    if (p.gold < cost || upgradesRef.current.carLevel >= 5) return;
    p.gold -= cost;
    const next = { ...upgradesRef.current, carLevel: upgradesRef.current.carLevel + 1 };
    upgradesRef.current = next;
    setUpgrades(next);
    sound.playGold();
    syncHud();
  };

  const handleSummonSuv = () => {
    const p = playerRef.current;
    if (p.gold < 40) return;
    p.gold -= 40;
    const suv = vehiclesRef.current.find((v) => v.id === 'sheru-suv');
    if (suv) {
      suv.x = 1680;
      suv.y = 410;
      suv.angle = Math.PI;
      suv.speed = 0;
      suv.hp = suv.maxHp;
    }
    sound.playCarDoor(true);
    showToast('Sheru SUV Villa gate par deliver ho gayi!');
    syncHud();
  };

  // Detect touch device automatically to reveal touch pad on small screens
  useEffect(() => {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse || window.innerWidth < 820) {
      setShowTouchPad(true);
    }
  }, []);

  // Keyboard listeners for WASD / Arrow movement, Spacebar fire, and E car enter/exit
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      const isPlaying = phaseRef.current === 'PLAYING' && !armoryOpenRef.current;

      if (code === 'KeyW' || code === 'ArrowUp' || key === 'w') {
        if (isPlaying && code === 'ArrowUp') e.preventDefault();
        inputRef.current.up = true;
        inputRef.current.mouseActive = false;
      }
      if (code === 'KeyS' || code === 'ArrowDown' || key === 's') {
        if (isPlaying && code === 'ArrowDown') e.preventDefault();
        inputRef.current.down = true;
        inputRef.current.mouseActive = false;
      }
      if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a') {
        if (isPlaying && code === 'ArrowLeft') e.preventDefault();
        inputRef.current.left = true;
        inputRef.current.mouseActive = false;
      }
      if (code === 'KeyD' || code === 'ArrowRight' || key === 'd') {
        if (isPlaying && code === 'ArrowRight') e.preventDefault();
        inputRef.current.right = true;
        inputRef.current.mouseActive = false;
      }
      if (code === 'Space' || key === ' ') {
        if (isPlaying) {
          e.preventDefault();
          inputRef.current.fire = true;
          triggerFire();
        }
      }
      if ((code === 'KeyE' || key === 'e') && !e.repeat) {
        toggleDrive();
      }
      if (
        (code === 'KeyH' || key === 'h') &&
        !e.repeat &&
        isPlaying &&
        playerRef.current.drivingVehicleId
      ) {
        sound.playHorn();
      }
      if ((code === 'KeyB' || key === 'b') && !e.repeat) {
        if (armoryOpenRef.current) closeArmory();
        else openArmory();
      }
      if ((code === 'KeyP' || code === 'Escape' || key === 'p') && !e.repeat) {
        if (armoryOpenRef.current) {
          closeArmory();
        } else if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          togglePause();
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      const code = e.code;
      const key = e.key.toLowerCase();
      if (code === 'KeyW' || code === 'ArrowUp' || key === 'w') inputRef.current.up = false;
      if (code === 'KeyS' || code === 'ArrowDown' || key === 's') inputRef.current.down = false;
      if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a') inputRef.current.left = false;
      if (code === 'KeyD' || code === 'ArrowRight' || key === 'd') inputRef.current.right = false;
      if (code === 'Space' || key === ' ') inputRef.current.fire = false;
    };

    const onBlur = () => {
      inputRef.current.up = false;
      inputRef.current.down = false;
      inputRef.current.left = false;
      inputRef.current.right = false;
      inputRef.current.fire = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [closeArmory, openArmory, toggleDrive, togglePause, triggerFire]);

  // Main 60fps requestAnimationFrame loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let hudSyncAccum = 0;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const timeSec = now / 1000;

      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (canvas && container) {
        const rect = container.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const targetW = Math.max(320, Math.floor(rect.width));
        const targetH = Math.max(240, Math.floor(rect.height));
        if (canvas.width !== Math.floor(targetW * dpr) || canvas.height !== Math.floor(targetH * dpr)) {
          canvas.width = Math.floor(targetW * dpr);
          canvas.height = Math.floor(targetH * dpr);
        }

        const ctx = canvas.getContext('2d');
        if (ctx) {
          if (phaseRef.current === 'PLAYING' && !armoryOpenRef.current) {
            updateSimulation(dt, targetW, targetH);
          }

          ctx.save();
          ctx.scale(dpr, dpr);

          // Determine near vehicle for subtle interaction prompt
          const p = playerRef.current;
          let nearVehicleId: string | null = null;
          if (!p.drivingVehicleId) {
            let bestDist = 82;
            for (const v of vehiclesRef.current) {
              const d = Math.hypot(v.x - p.x, v.y - p.y);
              if (d < bestDist) {
                bestDist = d;
                nearVehicleId = v.id;
              }
            }
          }

          renderWorld(ctx, targetW, targetH, {
            player: p,
            vehicles: vehiclesRef.current,
            enemies: enemiesRef.current,
            bullets: bulletsRef.current,
            pickups: pickupsRef.current,
            particles: particlesRef.current,
            floatingTexts: floatingTextsRef.current,
            cameraX: cameraRef.current.x,
            cameraY: cameraRef.current.y,
            shake: cameraRef.current.shake,
            time: timeSec,
            nearVehicleId,
          });
          ctx.restore();

          hudSyncAccum += dt;
          if (hudSyncAccum >= 0.1) {
            hudSyncAccum = 0;
            syncHud();
          }
        }
      }

      rafId = requestAnimationFrame(loop);
    };

    const updateSimulation = (dt: number, viewW: number, viewH: number) => {
      const p = playerRef.current;
      const inp = inputRef.current;

      p.shootCooldown = Math.max(0, p.shootCooldown - dt);
      p.invulnerableTimer = Math.max(0, p.invulnerableTimer - dt);
      cameraRef.current.shake = Math.max(0, cameraRef.current.shake - dt * 18);

      // 1. Movement (On foot vs Driving)
      if (p.drivingVehicleId) {
        const v = vehiclesRef.current.find((item) => item.id === p.drivingVehicleId);
        if (v) {
          const maxSpeed = (v.kind === 'coupe' ? 420 : 350) * (1 + upgradesRef.current.carLevel * 0.14);
          const accel = 520;
          const turnRate = 3.2;

          if (inp.up) v.speed = Math.min(maxSpeed, v.speed + accel * dt);
          else if (inp.down) v.speed = Math.max(-maxSpeed * 0.45, v.speed - accel * dt);
          else {
            v.speed *= Math.pow(0.08, dt);
            if (Math.abs(v.speed) < 6) v.speed = 0;
          }

          const steerFactor = Math.min(1, Math.abs(v.speed) / 90) * (v.speed >= 0 ? 1 : -1);
          if (inp.left) v.angle -= turnRate * steerFactor * dt;
          if (inp.right) v.angle += turnRate * steerFactor * dt;

          // If using touch D-pad / stationary steering assist when speed is near 0
          if (Math.abs(v.speed) < 30 && (inp.left || inp.right)) {
            v.angle += (inp.right ? 1 : -1) * 1.8 * dt;
          }

          const nextX = v.x + Math.cos(v.angle) * v.speed * dt;
          const nextY = v.y + Math.sin(v.angle) * v.speed * dt;
          const resolved = resolveCircleBuildingCollision(nextX, nextY, 24);
          if (resolved.collided && Math.abs(v.speed) > 120) {
            v.speed *= -0.35;
            spawnParticles(resolved.x, resolved.y, '#cbd5e1', 5, 110);
          }
          v.x = resolved.x;
          v.y = resolved.y;
          p.x = v.x;
          p.y = v.y;

          // Tire dust trail at high speed
          if (Math.abs(v.speed) > 220 && Math.random() < 0.45) {
            particlesRef.current.push({
              x: v.x - Math.cos(v.angle) * 28,
              y: v.y - Math.sin(v.angle) * 28,
              vx: (Math.random() - 0.5) * 25,
              vy: (Math.random() - 0.5) * 25,
              life: 0.35,
              maxLife: 0.35,
              size: 4,
              color: 'rgba(203, 213, 225, 0.55)',
            });
          }

          // Aiming while driving
          if (inp.mouseActive) {
            const worldMouseX = inp.mouseX + cameraRef.current.x;
            const worldMouseY = inp.mouseY + cameraRef.current.y;
            p.angle = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
          } else {
            p.angle = v.angle;
          }
        } else {
          p.drivingVehicleId = null;
        }
      } else {
        let dx = 0;
        let dy = 0;
        if (inp.up) dy -= 1;
        if (inp.down) dy += 1;
        if (inp.left) dx -= 1;
        if (inp.right) dx += 1;

        const len = Math.hypot(dx, dy);
        const moveSpeed = 235;
        if (len > 0) {
          dx /= len;
          dy /= len;
          const resolved = resolveCircleBuildingCollision(
            p.x + dx * moveSpeed * dt,
            p.y + dy * moveSpeed * dt,
            16
          );
          p.x = resolved.x;
          p.y = resolved.y;
          p.walkCycle += dt * 10;

          if (!inp.mouseActive) {
            p.angle = Math.atan2(dy, dx);
          }
        }

        if (inp.mouseActive) {
          const worldMouseX = inp.mouseX + cameraRef.current.x;
          const worldMouseY = inp.mouseY + cameraRef.current.y;
          p.angle = Math.atan2(worldMouseY - p.y, worldMouseX - p.x);
        }
      }

      // Villa Safe Zone passive healing
      if (isInsideVillaZone(p.x, p.y) && p.hp < p.maxHp) {
        p.hp = Math.min(p.maxHp, p.hp + 9 * dt);
      }

      // 2. Firing
      if (inp.fire) {
        triggerFire();
      }

      // 3. Pickups collection
      pickupsRef.current = pickupsRef.current.filter((pk) => {
        if (Math.hypot(pk.x - p.x, pk.y - p.y) < 34) {
          if (pk.kind === 'gold') {
            p.gold += pk.value;
            p.score += pk.value;
            sound.playGold();
            spawnFloatingText(pk.x, pk.y - 12, `+₹${pk.value}`, '#fbbf24');
          } else if (pk.kind === 'ammo') {
            p.ammo += pk.value;
            sound.playGold();
            spawnFloatingText(pk.x, pk.y - 12, `+${pk.value} AMMO`, '#38bdf8');
          } else {
            p.hp = Math.min(p.maxHp, p.hp + pk.value);
            sound.playHeal();
            spawnFloatingText(pk.x, pk.y - 12, `+${pk.value} HP`, '#34d399');
          }
          return false;
        }
        return true;
      });

      // 4. Bullets update
      const survivingBullets: Bullet[] = [];
      for (const b of bulletsRef.current) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.life -= dt;
        if (b.life <= 0) continue;

        const hitWall = resolveCircleBuildingCollision(b.x, b.y, b.radius);
        if (hitWall.collided) {
          spawnParticles(b.x, b.y, b.color, 3, 70);
          continue;
        }

        let consumed = false;
        if (b.fromPlayer) {
          for (const e of enemiesRef.current) {
            const er = e.kind === 'boss' ? 22 : 16;
            if (Math.hypot(e.x - b.x, e.y - b.y) < er + b.radius) {
              e.hp -= b.damage;
              e.hitFlash = 0.12;
              consumed = true;
              sound.playHit();
              spawnParticles(b.x, b.y, '#ef4444', 5, 110);
              break;
            }
          }
        } else {
          const pr = p.drivingVehicleId ? 24 : 15;
          if (Math.hypot(p.x - b.x, p.y - b.y) < pr + b.radius) {
            consumed = true;
            if (p.invulnerableTimer <= 0 && !isInsideVillaZone(p.x, p.y)) {
              const dmg = p.drivingVehicleId ? Math.ceil(b.damage * 0.45) : b.damage;
              p.hp -= dmg;
              p.invulnerableTimer = 0.25;
              sound.playDamage();
              cameraRef.current.shake = Math.max(cameraRef.current.shake, 7);
              spawnParticles(p.x, p.y, '#f87171', 6, 120);
            }
          }
        }

        if (!consumed) {
          survivingBullets.push(b);
        }
      }
      bulletsRef.current = survivingBullets;

      // 5. Enemies update & defeat loot
      const activeVehicle = p.drivingVehicleId
        ? vehiclesRef.current.find((v) => v.id === p.drivingVehicleId) || null
        : null;

      const remainingEnemies: Enemy[] = [];
      for (const e of enemiesRef.current) {
        if (e.hp <= 0) {
          p.gold += e.rewardGold;
          p.score += e.rewardScore;
          p.kills += 1;
          spawnParticles(e.x, e.y, '#f59e0b', 12, 160);
          spawnFloatingText(e.x, e.y - 16, `+₹${e.rewardGold}`, '#fbbf24');

          // Chance to drop street pickup
          const roll = Math.random();
          if (roll < 0.4) {
            pickupsRef.current.push({
              id: `drop-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              kind: roll < 0.22 ? 'ammo' : 'medkit',
              x: e.x,
              y: e.y,
              value: roll < 0.22 ? 15 : 25,
              bobOffset: Math.random() * 4,
            });
          }
          continue;
        }

        e.hitFlash = Math.max(0, e.hitFlash - dt);

        const distToPlayer = Math.hypot(p.x - e.x, p.y - e.y);
        const angleToPlayer = Math.atan2(p.y - e.y, p.x - e.x);

        // Enemies avoid entering Sheru Villa Safe Zone
        const playerSafe = isInsideVillaZone(p.x, p.y);

        if (distToPlayer < 720 && !playerSafe) {
          e.angle = angleToPlayer;
          const desiredDist = e.kind === 'thug' ? 140 : 210;
          if (distToPlayer > desiredDist) {
            const res = resolveCircleBuildingCollision(
              e.x + Math.cos(angleToPlayer) * e.speed * dt,
              e.y + Math.sin(angleToPlayer) * e.speed * dt,
              16
            );
            if (!isInsideVillaZone(res.x, res.y)) {
              e.x = res.x;
              e.y = res.y;
            }
          }

          // Enemy shooting
          e.shootTimer -= dt;
          if (e.shootTimer <= 0 && distToPlayer < 460) {
            e.shootTimer = e.kind === 'boss' ? 0.85 : e.kind === 'enforcer' ? 1.35 : 1.9;
            const spread = (Math.random() - 0.5) * 0.18;
            const bAngle = angleToPlayer + spread;
            bulletsRef.current.push({
              x: e.x + Math.cos(bAngle) * 20,
              y: e.y + Math.sin(bAngle) * 20,
              vx: Math.cos(bAngle) * 410,
              vy: Math.sin(bAngle) * 410,
              fromPlayer: false,
              damage: e.kind === 'boss' ? 16 : 10,
              life: 1.25,
              color: '#fb7185',
              radius: 4,
            });
            sound.playEnemyShoot();
          }
        }

        // Car Ramming or Melee Collision
        if (distToPlayer < (activeVehicle ? 42 : 28)) {
          if (activeVehicle && Math.abs(activeVehicle.speed) > 150) {
            const ramDamage = Math.round((Math.abs(activeVehicle.speed) / 4) * (1 + upgradesRef.current.carLevel * 0.25));
            e.hp -= ramDamage;
            e.hitFlash = 0.2;
            e.x += Math.cos(activeVehicle.angle) * 34;
            e.y += Math.sin(activeVehicle.angle) * 34;
            sound.playHit();
            cameraRef.current.shake = Math.max(cameraRef.current.shake, 6);
            spawnParticles(e.x, e.y, '#fbbf24', 8, 160);
            spawnFloatingText(e.x, e.y - 20, 'RAMMED!', '#f97316');
          } else if (p.invulnerableTimer <= 0 && !playerSafe) {
            p.hp -= 12;
            p.invulnerableTimer = 0.6;
            sound.playDamage();
            cameraRef.current.shake = Math.max(cameraRef.current.shake, 6);
          }
        }

        remainingEnemies.push(e);
      }
      enemiesRef.current = remainingEnemies;

      // Advance wave when all enemies defeated
      if (enemiesRef.current.length === 0) {
        waveRef.current += 1;
        const bonus = waveRef.current * 75;
        p.gold += bonus;
        p.score += bonus;
        spawnFloatingText(p.x, p.y - 34, `WAVE ${waveRef.current} · +₹${bonus}`, '#fde047');
        showToast(`Wave ${waveRef.current} shuru! Naye dushman shehar mein aa gaye!`);
        spawnWaveEnemies(waveRef.current);
      }

      // 6. Particles & Floating Text update
      particlesRef.current = particlesRef.current.filter((pt) => {
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= Math.pow(0.05, dt);
        pt.vy *= Math.pow(0.05, dt);
        pt.life -= dt;
        return pt.life > 0;
      });

      floatingTextsRef.current = floatingTextsRef.current.filter((ft) => {
        ft.y -= 28 * dt;
        ft.life -= dt;
        return ft.life > 0;
      });

      // 7. Smooth camera centering
      const targetCamX = Math.max(0, Math.min(WORLD_WIDTH - viewW, p.x - viewW / 2));
      const targetCamY = Math.max(0, Math.min(WORLD_HEIGHT - viewH, p.y - viewH / 2));
      cameraRef.current.x += (targetCamX - cameraRef.current.x) * Math.min(1, dt * 8);
      cameraRef.current.y += (targetCamY - cameraRef.current.y) * Math.min(1, dt * 8);

      // 8. Check Game Over
      if (p.hp <= 0) {
        p.hp = 0;
        phaseRef.current = 'GAME_OVER';
        setPhase('GAME_OVER');
        if (p.score > bestScoreRef.current) {
          bestScoreRef.current = p.score;
          setBestScore(p.score);
          saveNumber(BEST_SCORE_KEY, p.score);
        }
        if (p.gold > bestGoldRef.current) {
          bestGoldRef.current = p.gold;
          setBestGold(p.gold);
          saveNumber(BEST_GOLD_KEY, p.gold);
        }
        syncHud();
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [showToast, spawnFloatingText, spawnParticles, spawnWaveEnemies, syncHud, triggerFire]);

  const handleToggleMute = () => {
    sound.muted = !sound.muted;
    setMuted(sound.muted);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.mouseX = e.clientX - rect.left;
    inputRef.current.mouseY = e.clientY - rect.top;
    inputRef.current.mouseActive = true;
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    inputRef.current.mouseX = e.clientX - rect.left;
    inputRef.current.mouseY = e.clientY - rect.top;
    inputRef.current.mouseActive = true;
    inputRef.current.fire = true;
  };

  const handleCanvasPointerUp = () => {
    inputRef.current.fire = false;
  };

  const setDirectionalInput = (dir: 'up' | 'down' | 'left' | 'right', active: boolean) => {
    inputRef.current[dir] = active;
    if (active) {
      inputRef.current.mouseActive = false;
    }
  };

  const hpPct = Math.max(0, Math.min(100, (hud.hp / Math.max(1, hud.maxHp)) * 100));
  const hpStateLabel = hud.hp <= 25 ? 'LOW' : hud.inVillaZone ? 'VILLA HEAL' : 'OK';

  return (
    <div className="flex h-dvh w-screen flex-col overflow-hidden bg-slate-950 text-slate-100">
      {/* Top HUD Bar */}
      <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-800 bg-slate-900 px-4">
        {/* Zone 1: Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <span className="font-display text-xl font-extrabold tracking-wider text-amber-400 whitespace-nowrap sm:text-2xl">
            SHERU BHAI: CITY KING
          </span>
        </div>

        {/* Zone 2: Unboxed Game Telemetry */}
        <div className="flex items-center gap-4 overflow-x-auto text-xs sm:gap-6 sm:text-sm">
          {/* HP */}
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-semibold text-slate-300">HP</span>
            <div className="h-2.5 w-20 overflow-hidden rounded-sm bg-slate-800 sm:w-28">
              <div
                className={`h-full transition-all duration-150 ${
                  hud.hp <= 25 ? 'bg-rose-500' : hud.inVillaZone ? 'bg-emerald-400' : 'bg-emerald-500'
                }`}
                style={{ width: `${hpPct}%` }}
              />
            </div>
            <span className="font-mono-tabular font-bold text-slate-100">
              {hud.hp}/{hud.maxHp}
            </span>
            <span className="hidden text-xs text-slate-400 lg:inline">· {hpStateLabel}</span>
          </div>

          <span className="text-slate-700" aria-hidden="true">/</span>

          {/* Gold */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-slate-400">Gold</span>
            <span className="font-mono-tabular font-bold text-amber-400">₹{hud.gold}</span>
          </div>

          <span className="text-slate-700" aria-hidden="true">/</span>

          {/* Ammo */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-slate-400">Ammo</span>
            <span
              className={`font-mono-tabular font-bold ${
                hud.ammo <= 5 ? 'text-rose-400' : 'text-sky-400'
              }`}
            >
              {hud.ammo}
            </span>
          </div>

          <span className="hidden text-slate-700 md:inline" aria-hidden="true">/</span>

          {/* Wave & Score */}
          <div className="hidden items-center gap-2 md:flex shrink-0">
            <span className="text-slate-400">Wave</span>
            <span className="font-mono-tabular font-bold text-slate-100">{hud.wave}</span>
            <span className="text-slate-600">·</span>
            <span className="text-slate-400">Score</span>
            <span className="font-mono-tabular font-bold text-slate-100">{hud.score}</span>
          </div>
        </div>

        {/* Zone 3: Functional Controls */}
        <div className="flex items-center gap-2 shrink-0">
          {phase === 'PLAYING' && hud.inVillaZone && (
            <button
              onClick={openArmory}
              className="flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>Villa Armory</span>
            </button>
          )}

          <button
            onClick={() => setShowTouchPad((prev) => !prev)}
            className={`hidden items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors sm:flex whitespace-nowrap shrink-0 ${
              showTouchPad
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-300'
                : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
            title="Toggle On-Screen Buttons"
          >
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>Controls</span>
          </button>

          <button
            onClick={handleToggleMute}
            className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>

          {(phase === 'PLAYING' || phase === 'PAUSED') && (
            <button
              onClick={togglePause}
              className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white"
              aria-label={phase === 'PAUSED' ? 'Resume game' : 'Pause game'}
            >
              {phase === 'PAUSED' ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
            </button>
          )}
        </div>
      </header>

      {/* Main Open-World Viewport */}
      <main ref={containerRef} className="relative flex-1 overflow-hidden bg-slate-950">
        <canvas
          ref={canvasRef}
          onPointerMove={handleCanvasPointerMove}
          onPointerDown={handleCanvasPointerDown}
          onPointerUp={handleCanvasPointerUp}
          onPointerLeave={handleCanvasPointerUp}
          className="block h-full w-full cursor-crosshair"
        />

        {/* Subtle Top-Left Contextual Status */}
        {phase === 'PLAYING' && (
          <div className="pointer-events-none absolute left-4 top-3 flex flex-col gap-1.5">
            <div className="rounded-md bg-slate-950/75 px-3 py-1.5 text-xs text-slate-200 backdrop-blur-xs">
              <span>{hud.drivingName ? `Driving ${hud.drivingName}` : 'On Foot'}</span>
              <span className="mx-2 text-slate-500">·</span>
              <span>{hud.inVillaZone ? 'Sheru Villa Safe Zone' : `Street Sector · Kills ${hud.kills}`}</span>
            </div>
            {hud.nearVehicleName && !hud.drivingName && (
              <div className="rounded-md bg-amber-500/90 px-3 py-1 text-xs font-bold text-slate-950 shadow">
                Press E or Car button to drive {hud.nearVehicleName}
              </div>
            )}
          </div>
        )}

        {/* Hinglish Action Toast (Replaces window.alert) */}
        {toast && (
          <div className="pointer-events-none absolute left-1/2 top-4 z-30 -translate-x-1/2 rounded-lg border border-amber-400/50 bg-slate-900/95 px-4 py-2 text-sm font-semibold text-amber-300 shadow-lg">
            {toast}
          </div>
        )}

        {/* On-Screen Touch / Click Controls */}
        {phase === 'PLAYING' && showTouchPad && (
          <>
            {/* Left Directional Pad */}
            <div className="absolute bottom-5 left-4 z-20 grid grid-cols-3 gap-1.5">
              <div />
              <button
                onPointerDown={() => setDirectionalInput('up', true)}
                onPointerUp={() => setDirectionalInput('up', false)}
                onPointerLeave={() => setDirectionalInput('up', false)}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/85 text-amber-400 active:bg-amber-500 active:text-slate-950"
                aria-label="Move Up"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
              <div />
              <button
                onPointerDown={() => setDirectionalInput('left', true)}
                onPointerUp={() => setDirectionalInput('left', false)}
                onPointerLeave={() => setDirectionalInput('left', false)}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/85 text-amber-400 active:bg-amber-500 active:text-slate-950"
                aria-label="Move Left"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <button
                onPointerDown={() => setDirectionalInput('down', true)}
                onPointerUp={() => setDirectionalInput('down', false)}
                onPointerLeave={() => setDirectionalInput('down', false)}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/85 text-amber-400 active:bg-amber-500 active:text-slate-950"
                aria-label="Move Down"
              >
                <ArrowDown className="h-5 w-5" />
              </button>
              <button
                onPointerDown={() => setDirectionalInput('right', true)}
                onPointerUp={() => setDirectionalInput('right', false)}
                onPointerLeave={() => setDirectionalInput('right', false)}
                className="flex h-12 w-12 items-center justify-center rounded-xl border border-slate-700 bg-slate-900/85 text-amber-400 active:bg-amber-500 active:text-slate-950"
                aria-label="Move Right"
              >
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>

            {/* Right Action Cluster (Positioned left of minimap) */}
            <div className="absolute bottom-5 right-48 z-20 flex items-center gap-2.5 sm:right-52">
              <button
                onClick={toggleDrive}
                className="flex h-12 items-center gap-2 rounded-xl border border-slate-700 bg-slate-900/90 px-4 text-sm font-bold text-slate-100 active:bg-slate-700 whitespace-nowrap"
              >
                <Car className="h-4 w-4 text-sky-400" />
                <span>{hud.drivingName ? 'Exit Car' : 'Car'}</span>
              </button>
              <button
                onPointerDown={() => {
                  inputRef.current.fire = true;
                  triggerFire();
                }}
                onPointerUp={() => {
                  inputRef.current.fire = false;
                }}
                onPointerLeave={() => {
                  inputRef.current.fire = false;
                }}
                className="flex h-12 items-center gap-2 rounded-xl bg-amber-500 px-5 text-sm font-extrabold text-slate-950 shadow-lg active:bg-amber-400 whitespace-nowrap"
              >
                <Crosshair className="h-4 w-4" />
                <span>FIRE</span>
              </button>
            </div>
          </>
        )}

        {/* TITLE MENU OVERLAY */}
        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center w-[1008.33px] rounded-[10px] border-[5px] border-double bg-[#4d7868] p-4 text-center text-[19px] leading-[27px] font-bold italic [font-family:'Times_New_Roman',serif] backdrop-blur-sm">
            <div className="w-full max-w-2xl rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl sm:p-8">
              <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
                <SheruPortrait className="h-28 w-28 shrink-0 rounded-xl border border-amber-500/40 shadow-lg" />
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
                    Open World City Action
                  </p>
                  <h1 className="font-display mt-1 text-4xl font-extrabold tracking-wide text-white sm:text-5xl">
                    SHERU BHAI: CITY KING
                  </h1>
                  <p className="mt-2 text-sm leading-relaxed text-slate-300">
                    Rule the city streets, cruise in fast cars, collect gold stashes, defend Sheru
                    Villa, and clear out rival gangsters wave after wave.
                  </p>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-1 gap-4 border-y border-slate-800 py-5 sm:grid-cols-2">
                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Controls
                  </h2>
                  <ul className="mt-2 space-y-1.5 text-sm text-slate-200">
                    <li>
                      <span className="font-mono-tabular font-semibold text-amber-400">WASD / Arrows</span>{' '}
                      — Move or Drive Car
                    </li>
                    <li>
                      <span className="font-mono-tabular font-semibold text-amber-400">Mouse / Space</span>{' '}
                      — Aim &amp; Fire Weapon
                    </li>
                    <li>
                      <span className="font-mono-tabular font-semibold text-amber-400">E</span> — Enter /
                      Exit Nearby Car
                    </li>
                    <li>
                      <span className="font-mono-tabular font-semibold text-amber-400">B</span> — Open
                      Armory inside Sheru Villa
                    </li>
                  </ul>
                </div>

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    City Records
                  </h2>
                  <div className="mt-2 space-y-2 text-sm text-slate-200">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">High Score</span>
                      <span className="font-mono-tabular font-bold text-white">{bestScore}</span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
                      <span className="text-slate-400">Best Gold Haul</span>
                      <span className="font-mono-tabular font-bold text-amber-400">₹{bestGold}</span>
                    </div>
                    <p className="pt-1 text-xs text-slate-400">
                      Tip: Park at Sheru Villa Safe Zone to heal HP and upgrade armor, firepower, and
                      turbo speed.
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                <span className="text-xs text-slate-400">
                  Press P anytime to pause · Touch controls available in-game
                </span>
                <button
                  onClick={startNewGame}
                  className="flex items-center gap-2 rounded-lg bg-amber-500 px-6 py-3 text-base font-extrabold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
                >
                  <Play className="h-5 w-5 fill-current" />
                  <span>Start Game</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* PAUSED OVERLAY */}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-xl border border-slate-800 bg-slate-900 p-6 text-center shadow-2xl">
              <h2 className="font-display text-3xl font-bold tracking-wide text-amber-400">
                Game Paused
              </h2>
              <p className="mt-2 text-sm text-slate-300">
                Wave {hud.wave} · Score {hud.score} · Gold ₹{hud.gold}
              </p>
              <div className="mt-6 flex flex-col gap-3">
                <button
                  onClick={togglePause}
                  className="flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Resume</span>
                </button>
                <button
                  onClick={startNewGame}
                  className="flex items-center justify-center gap-2 rounded-lg border border-slate-700 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-200 transition-colors hover:bg-slate-700"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Restart City</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* GAME OVER OVERLAY */}
        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 z-30 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
              <div className="flex items-center gap-4">
                <SheruPortrait className="h-20 w-20 shrink-0 rounded-xl border border-rose-500/40" />
                <div>
                  <h2 className="font-display text-3xl font-extrabold tracking-wide text-rose-400">
                    Sheru Bhai Down
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    Rival gangs took over the block on Wave {hud.wave}.
                  </p>
                </div>
              </div>

              <div className="mt-5 grid grid-cols-3 gap-3 border-y border-slate-800 py-4 text-center">
                <div>
                  <div className="text-xs text-slate-400">Final Score</div>
                  <div className="font-mono-tabular mt-1 text-xl font-bold text-white">
                    {hud.score}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Gold Collected</div>
                  <div className="font-mono-tabular mt-1 text-xl font-bold text-amber-400">
                    ₹{hud.gold}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Enemies Defeated</div>
                  <div className="font-mono-tabular mt-1 text-xl font-bold text-emerald-400">
                    {hud.kills}
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                <span>Best Score: {bestScore}</span>
                <span>Best Gold: ₹{bestGold}</span>
              </div>

              <button
                onClick={startNewGame}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500 px-5 py-3 text-base font-extrabold text-slate-950 transition-colors hover:bg-amber-400"
              >
                <RotateCcw className="h-5 w-5" />
                <span>Play Again</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Villa Armory Modal */}
      {armoryOpen && (
        <VillaArmoryModal
          gold={hud.gold}
          hp={hud.hp}
          maxHp={hud.maxHp}
          ammo={hud.ammo}
          upgrades={upgrades}
          onClose={closeArmory}
          onBuyAmmo={handleBuyAmmo}
          onBuyMedkit={handleBuyMedkit}
          onUpgradeArmor={handleUpgradeArmor}
          onUpgradeWeapon={handleUpgradeWeapon}
          onUpgradeCar={handleUpgradeCar}
          onSummonSuv={handleSummonSuv}
        />
      )}
    </div>
  );
}
