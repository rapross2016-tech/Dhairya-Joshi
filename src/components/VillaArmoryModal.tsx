import { Car, Heart, Shield, Sparkles, X, Zap } from 'lucide-react';
import type { Upgrades } from '../game/types';

interface VillaArmoryModalProps {
  gold: number;
  hp: number;
  maxHp: number;
  ammo: number;
  upgrades: Upgrades;
  onClose: () => void;
  onBuyAmmo: () => void;
  onBuyMedkit: () => void;
  onUpgradeArmor: () => void;
  onUpgradeWeapon: () => void;
  onUpgradeCar: () => void;
  onSummonSuv: () => void;
}

export function VillaArmoryModal({
  gold,
  hp,
  maxHp,
  ammo,
  upgrades,
  onClose,
  onBuyAmmo,
  onBuyMedkit,
  onUpgradeArmor,
  onUpgradeWeapon,
  onUpgradeCar,
  onSummonSuv,
}: VillaArmoryModalProps) {
  const armorCost = 150 + upgrades.maxHpLevel * 100;
  const weaponCost = 200 + upgrades.weaponLevel * 120;
  const carCost = 180 + upgrades.carLevel * 110;

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="villa-armory-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-700 bg-slate-900 p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <h2
              id="villa-armory-title"
              className="font-display text-2xl font-bold tracking-wide text-amber-400"
            >
              Sheru Villa Armory &amp; Garage
            </h2>
            <p className="mt-1 text-sm text-slate-300">
              Available Gold:{' '}
              <span className="font-mono-tabular font-bold text-amber-400">₹{gold}</span>
              <span className="mx-2 text-slate-600">·</span>
              HP:{' '}
              <span className="font-mono-tabular text-slate-100">
                {Math.round(hp)}/{maxHp}
              </span>
              <span className="mx-2 text-slate-600">·</span>
              Ammo: <span className="font-mono-tabular text-slate-100">{ammo}</span>
            </p>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg border border-slate-700 bg-slate-800 p-2 text-slate-300 transition-colors hover:bg-slate-700 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-400"
            aria-label="Close Armory"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {/* Ammo Refill */}
          <button
            onClick={onBuyAmmo}
            disabled={gold < 50}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/60 p-4 text-left transition-colors hover:border-amber-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-500/15 text-sky-400">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-slate-100">Ammo Crate (+30)</div>
                <div className="text-xs text-slate-400">Stock up bullets for street fights</div>
              </div>
            </div>
            <span className="font-mono-tabular shrink-0 font-bold text-amber-400">₹50</span>
          </button>

          {/* Medkit */}
          <button
            onClick={onBuyMedkit}
            disabled={gold < 75 || hp >= maxHp}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/60 p-4 text-left transition-colors hover:border-amber-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Heart className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-slate-100">First Aid (+50 HP)</div>
                <div className="text-xs text-slate-400">Instant health recovery</div>
              </div>
            </div>
            <span className="font-mono-tabular shrink-0 font-bold text-amber-400">₹75</span>
          </button>

          {/* Armor Upgrade */}
          <button
            onClick={onUpgradeArmor}
            disabled={gold < armorCost || upgrades.maxHpLevel >= 5}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/60 p-4 text-left transition-colors hover:border-amber-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-400">
                <Shield className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-slate-100">
                  Body Armor (Lv.{upgrades.maxHpLevel}/5)
                </div>
                <div className="text-xs text-slate-400">+25 Max HP permanently</div>
              </div>
            </div>
            <span className="font-mono-tabular shrink-0 font-bold text-amber-400">
              {upgrades.maxHpLevel >= 5 ? 'MAX' : `₹${armorCost}`}
            </span>
          </button>

          {/* Weapon Upgrade */}
          <button
            onClick={onUpgradeWeapon}
            disabled={gold < weaponCost || upgrades.weaponLevel >= 5}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/60 p-4 text-left transition-colors hover:border-amber-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-500/15 text-rose-400">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-slate-100">
                  Firepower (Lv.{upgrades.weaponLevel}/5)
                </div>
                <div className="text-xs text-slate-400">Higher damage &amp; faster fire</div>
              </div>
            </div>
            <span className="font-mono-tabular shrink-0 font-bold text-amber-400">
              {upgrades.weaponLevel >= 5 ? 'MAX' : `₹${weaponCost}`}
            </span>
          </button>

          {/* Car Turbo Upgrade */}
          <button
            onClick={onUpgradeCar}
            disabled={gold < carCost || upgrades.carLevel >= 5}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/60 p-4 text-left transition-colors hover:border-amber-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-400">
                <Car className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-slate-100">
                  Turbo Engine (Lv.{upgrades.carLevel}/5)
                </div>
                <div className="text-xs text-slate-400">+15% Top speed &amp; ram force</div>
              </div>
            </div>
            <span className="font-mono-tabular shrink-0 font-bold text-amber-400">
              {upgrades.carLevel >= 5 ? 'MAX' : `₹${carCost}`}
            </span>
          </button>

          {/* Summon SUV */}
          <button
            onClick={onSummonSuv}
            disabled={gold < 40}
            className="flex items-center justify-between rounded-lg border border-slate-800 bg-slate-800/60 p-4 text-left transition-colors hover:border-amber-500/60 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-45"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-cyan-500/15 text-cyan-400">
                <Car className="h-5 w-5" />
              </div>
              <div>
                <div className="font-semibold text-slate-100">Deliver Sheru SUV</div>
                <div className="text-xs text-slate-400">Park repaired SUV at Villa gate</div>
              </div>
            </div>
            <span className="font-mono-tabular shrink-0 font-bold text-amber-400">₹40</span>
          </button>
        </div>

        <div className="mt-5 flex justify-end border-t border-slate-800 pt-4">
          <button
            onClick={onClose}
            className="rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 transition-colors hover:bg-amber-400 whitespace-nowrap shrink-0"
          >
            Back to Street
          </button>
        </div>
      </div>
    </div>
  );
}
