import React from 'react';
import {
  AlertTriangle,
  Bell,
  BookOpen,
  DollarSign,
  Flame,
  Home,
  RotateCcw,
  Settings,
  Snowflake,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import { getDonenessZone, INGREDIENTS, MONSTERS } from '../data/gameData';
import { HoverTarget } from '../three/KitchenScene';
import {
  FloatingToast,
  IngredientId,
  OrderSpec,
  PotionId,
  ShiftEventType,
} from '../types/game';
import { IngredientIcon, MonsterAvatar } from './IconVisuals';

interface GameHUDProps {
  order: OrderSpec;
  shiftTimeLeft: number;
  comboMultiplier: number;
  comboStreak: number;
  netRevenue: number;
  dayNumber: number;
  potIngredients: IngredientId[];
  stirProgress: number;
  potHeat: number;
  overheatCountdown: number | null;
  activeEvent: ShiftEventType;
  potionsAvailable: Record<PotionId, boolean>;
  appliedPotion: PotionId | null;
  hoverTarget: HoverTarget;
  cauldronScreenPos: { x: number; y: number };
  toasts: FloatingToast[];
  onServe: () => void;
  onTrashDump: () => void;
  onUsePotion: (id: PotionId) => void;
  onOpenSettings: () => void;
  onOpenCodex: () => void;
  onBackHome: () => void;
}

export const GameHUD: React.FC<GameHUDProps> = ({
  order,
  shiftTimeLeft,
  comboMultiplier,
  comboStreak,
  netRevenue,
  dayNumber,
  potIngredients,
  stirProgress,
  potHeat,
  overheatCountdown,
  activeEvent,
  potionsAvailable,
  appliedPotion,
  hoverTarget,
  cauldronScreenPos,
  toasts,
  onServe,
  onTrashDump,
  onUsePotion,
  onOpenSettings,
  onOpenCodex,
  onBackHome,
}) => {
  const monster = MONSTERS[order.monsterId];
  const isPotFull = potIngredients.length === 3;
  const doneness = getDonenessZone(stirProgress);

  const matchedIndices = new Set<number>();
  if (!order.isMystery) {
    const tempPot = [...potIngredients];
    order.cravings.forEach((cravingId, idx) => {
      const foundIdx = tempPot.indexOf(cravingId);
      if (foundIdx !== -1) {
        matchedIndices.add(idx);
        tempPot.splice(foundIdx, 1);
      }
    });
  }

  // Zero-text ingredient design: no text labels on ingredient hover; monster 3D body language gives hints!
  let hoverLabel: string | null = null;
  if (hoverTarget?.kind === 'trash') {
    hoverLabel = '怪物垃圾桶：清空鍋內食材 (-$50)';
  } else if (hoverTarget?.kind === 'potion') {
    hoverLabel =
      hoverTarget.id === 'giant_potion'
        ? '變大藥水：成功 2 倍價 / 失敗 2 倍罰！'
        : '彩虹發光粉：成功 2 倍價 / 失敗 2 倍罰！';
  } else if (hoverTarget?.kind === 'bell') {
    hoverLabel = '吧台紅鈴：立即上菜！';
  }

  const urgentShift = shiftTimeLeft <= 10;

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-3 sm:p-4">
      {/* CAULDRON OVERHEAD ATTRIBUTE PREVIEW BUBBLES (Max 3 zero-text mini icon bubbles) */}
      {potIngredients.length > 0 && (
        <div
          className="pointer-events-none fixed z-10 flex items-center gap-2 -translate-x-1/2 -translate-y-1/2"
          style={{
            left: `${Math.max(20, Math.min(80, cauldronScreenPos.x))}%`,
            top: `${Math.max(24, Math.min(68, cauldronScreenPos.y))}%`,
          }}
        >
          {potIngredients.slice(0, 3).map((ingId, idx) => {
            const meta = INGREDIENTS[ingId];
            const isHot = meta.heatDelta > 0.25;
            const isCool = meta.heatDelta < -0.2;
            const isElectric = ingId === 'aa_battery';
            return (
              <div
                key={`bubble-${ingId}-${idx}`}
                className="animate-bubble-float relative flex h-11 w-11 items-center justify-center rounded-full border-2 shadow-[0_6px_18px_rgba(0,0,0,0.55)]"
                style={{
                  animationDelay: `${idx * 0.28}s`,
                  borderColor: meta.color,
                  background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.28), rgba(20,16,34,0.88))`,
                }}
              >
                <IngredientIcon id={ingId} size={26} />
                {(isHot || isCool || isElectric) && (
                  <span
                    className={`absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full border border-slate-900 ${
                      isElectric
                        ? 'bg-amber-400 text-slate-950'
                        : isHot
                          ? 'bg-orange-500 text-white'
                          : 'bg-cyan-400 text-slate-950'
                    }`}
                  >
                    {isElectric ? (
                      <Zap className="h-2.5 w-2.5" />
                    ) : isHot ? (
                      <Flame className="h-2.5 w-2.5" />
                    ) : (
                      <Snowflake className="h-2.5 w-2.5" />
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* TOP ROW */}
      <div className="flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2 sm:gap-3">
          {/* Left Controls */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onBackHome}
              title="返回主畫面"
              className="tavern-btn-stone flex h-10 w-10 items-center justify-center rounded-xl"
            >
              <Home className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onOpenCodex}
              title="暗黑圖鑑"
              className="tavern-btn-stone flex h-10 items-center gap-1 rounded-xl px-2.5 text-xs font-bold whitespace-nowrap"
            >
              <BookOpen className="h-4 w-4" />
              <span className="hidden sm:inline">圖鑑</span>
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              title="設定"
              className="tavern-btn-stone flex h-10 w-10 items-center justify-center rounded-xl"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>

          {/* Center: Relaxed Hanging Wooden Order Sign (No Patience Timer, Pure Icon Cravings) */}
          <div className="pointer-events-auto tavern-wood-panel flex items-center gap-3 rounded-2xl px-3.5 py-2 sm:px-5">
            <div className="flex items-center gap-2">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#2a170c] border-2 border-[#8c5938]">
                <MonsterAvatar id={order.monsterId} size={38} />
              </div>
              <div className="hidden md:block">
                <div className="text-[11px] font-bold text-amber-200/85">
                  {monster.name}
                </div>
                <div className="text-xs font-black text-amber-400">
                  {monster.title}
                </div>
              </div>
            </div>

            <div className="h-8 w-0.5 bg-[#2b180e]" />

            {/* Pure Icon Cravings */}
            <div className="flex items-center gap-1.5">
              {order.isMystery ? (
                <div className="flex items-center gap-1.5 rounded-xl bg-[#2a170c] px-3 py-1.5 border border-amber-400/50">
                  <Sparkles className="h-5 w-5 text-amber-300" />
                  <span className="text-sm font-black text-amber-200">自由特調</span>
                </div>
              ) : (
                order.cravings.map((ingId, idx) => {
                  const matched = matchedIndices.has(idx);
                  return (
                    <div
                      key={`${ingId}-${idx}`}
                      className={`relative flex h-11 w-11 items-center justify-center rounded-xl border-2 ${
                        matched
                          ? 'border-emerald-400 bg-emerald-950/80'
                          : 'border-[#8c5938] bg-[#2a170c]'
                      }`}
                    >
                      <IngredientIcon id={ingId} size={30} />
                      {matched && (
                        <span className="absolute -right-1.5 -top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-[10px] font-black text-white">
                          ✓
                        </span>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Single Global 45s Timer, Combo Multiplier & Net Revenue */}
          <div className="tavern-stone-panel relative flex items-center gap-2.5 sm:gap-3.5 rounded-2xl px-3.5 py-2">
            {/* Combo Multiplier */}
            <div className="hidden sm:flex flex-col items-end">
              <div className="text-[10px] font-bold text-slate-300">連擊小費</div>
              <div
                className={`font-mono-tabular text-sm font-black ${
                  comboMultiplier >= 2
                    ? 'text-amber-300'
                    : comboMultiplier >= 1.5
                      ? 'text-cyan-300'
                      : 'text-slate-300'
                }`}
              >
                {comboMultiplier.toFixed(1)}x
                {comboStreak > 0 && <span className="ml-1 text-[11px] opacity-85">({comboStreak})</span>}
              </div>
            </div>

            <div className="hidden sm:block h-8 w-0.5 bg-slate-700" />

            {/* Net Revenue */}
            <div className="text-right">
              <div className="text-[10px] font-bold text-slate-300">DAY {dayNumber} 淨利</div>
              <div
                className={`font-mono-tabular flex items-center justify-end text-base sm:text-lg font-black ${
                  netRevenue < 0 ? 'text-rose-400' : 'text-emerald-300'
                }`}
              >
                <DollarSign className="h-4 w-4 -mr-0.5" />
                {netRevenue}
              </div>
            </div>

            <div className="h-8 w-0.5 bg-slate-700" />

            {/* Global 45s Countdown */}
            <div className="relative text-center min-w-[48px]">
              <div className="text-[10px] font-bold text-slate-300">總營業</div>
              <div
                className={`font-mono-tabular text-xl sm:text-2xl font-black leading-none ${
                  activeEvent === 'rush'
                    ? 'text-amber-300'
                    : urgentShift
                      ? 'text-amber-300'
                      : 'text-white'
                }`}
              >
                {shiftTimeLeft}s
              </div>
            </div>
          </div>
        </div>

        {/* EVENT & OVERHEAT ALERTS */}
        <div className="flex flex-col items-center gap-1.5">
          {activeEvent === 'blackout' && (
            <div className="flex items-center gap-2 rounded-xl bg-slate-950/90 border-2 border-cyan-400 px-4 py-1 text-xs sm:text-sm font-black text-cyan-200 shadow-lg">
              <Zap className="h-4 w-4 text-cyan-300" />
              <span>突發停電！靠螢光湯汁與發光食材照明繼續料理！</span>
            </div>
          )}
          {activeEvent === 'rush' && (
            <div className="flex items-center gap-2 rounded-xl bg-amber-950/90 border-2 border-amber-400 px-4 py-1 text-xs sm:text-sm font-black text-amber-100 shadow-lg">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>衝刺時刻！最後 10 秒暖金派對・營業額雙倍・0 秒前上菜皆計入結算！</span>
            </div>
          )}
          {overheatCountdown !== null && (
            <div className="flex items-center gap-2 rounded-xl bg-rose-950/95 border-2 border-rose-500 px-4 py-1.5 text-xs sm:text-sm font-black text-rose-100 shadow-lg">
              <AlertTriangle className="h-4 w-4 text-rose-400" />
              <span>
                過熱紅光警告 ({overheatCountdown.toFixed(1)}s)！快用冰冷食材降溫或立即上菜！
              </span>
            </div>
          )}
        </div>
      </div>

      {/* FLOATING NON-BLOCKING TOASTS */}
      <div className="flex flex-col items-center justify-end gap-1.5 my-auto pointer-events-none">
        {toasts.slice(-3).map((t) => (
          <div
            key={t.id}
            className={`rounded-xl border-2 px-4 py-1.5 text-center shadow-lg ${
              t.tone === 'positive'
                ? 'border-emerald-400 bg-emerald-950/90 text-emerald-100'
                : t.tone === 'negative'
                  ? 'border-rose-400 bg-rose-950/90 text-rose-100'
                  : t.tone === 'gold'
                    ? 'border-amber-400 bg-amber-950/95 text-amber-200'
                    : 'border-orange-400 bg-orange-950/90 text-orange-100'
            }`}
          >
            <div className="text-sm font-black">{t.text}</div>
            {t.subtext && <div className="text-[11px] font-bold opacity-90">{t.subtext}</div>}
          </div>
        ))}
      </div>

      {/* BOTTOM DOCK */}
      <div className="flex flex-col items-center gap-2">
        {hoverLabel && (
          <div className="rounded-xl bg-[#191326]/95 border-2 border-amber-400/70 px-3.5 py-1 text-xs sm:text-sm font-bold text-amber-200 shadow-md">
            {hoverLabel}
          </div>
        )}

        <div className="pointer-events-auto tavern-stone-panel flex flex-wrap items-center justify-center gap-2.5 sm:gap-3.5 rounded-2xl px-3.5 py-2.5">
          {/* 3 Pot Slots */}
          <div className="flex items-center gap-1.5">
            {[0, 1, 2].map((slot) => {
              const id = potIngredients[slot];
              return (
                <div
                  key={slot}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 ${
                    id ? 'border-amber-400 bg-[#2b1f3b]' : 'border-slate-600 bg-[#1c1f26]'
                  }`}
                >
                  {id ? (
                    <IngredientIcon id={id} size={30} />
                  ) : (
                    <span className="text-xs font-bold text-slate-500">{slot + 1}</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Trash Can Dump (-$50) */}
          <button
            type="button"
            disabled={potIngredients.length === 0}
            onClick={onTrashDump}
            title="倒入怪物垃圾桶重做 (-$50)"
            className={`flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-black whitespace-nowrap ${
              potIngredients.length > 0
                ? 'tavern-btn-crimson'
                : 'tavern-btn-stone opacity-40 cursor-not-allowed'
            }`}
          >
            <Trash2 className="h-4 w-4" />
            <span className="hidden sm:inline">重做 -$50</span>
            <RotateCcw className="h-3.5 w-3.5 sm:hidden" />
          </button>

          {/* Doneness Pointer Gauge */}
          <div className="flex flex-col gap-1 min-w-[165px] sm:min-w-[205px]">
            <div className="flex items-center justify-between text-[11px] font-bold">
              <span className="text-slate-300">
                熟度指針：
                <span
                  className={
                    doneness === 'perfect'
                      ? 'text-amber-300 font-black'
                      : doneness === 'burnt'
                        ? 'text-rose-400 font-black'
                        : 'text-cyan-300'
                  }
                >
                  {doneness === 'perfect' ? '完美融合區!' : doneness === 'burnt' ? '焦黑過熟!' : '生食區'}
                </span>
              </span>
              <span className="flex items-center gap-1 font-mono-tabular text-[11px]">
                <Flame
                  className={`h-3.5 w-3.5 ${
                    potHeat >= 0.85 ? 'text-rose-400' : potHeat >= 0.45 ? 'text-orange-400' : 'text-cyan-300'
                  }`}
                />
                <span className={potHeat >= 0.85 ? 'text-rose-300' : 'text-slate-300'}>
                  {Math.round(potHeat * 100)}%
                </span>
              </span>
            </div>

            <div className="relative h-4 w-full overflow-hidden rounded-lg border-2 border-[#14161c] flex">
              <div className="h-full w-[52%] bg-sky-700/70" title="生食區" />
              <div
                className={`h-full w-[32%] ${
                  doneness === 'perfect' ? 'bg-amber-400 shadow-[0_0_12px_#fbbf24]' : 'bg-amber-500/80'
                }`}
                title="完美融合區"
              />
              <div className="h-full w-[16%] bg-stone-800" title="焦黑過熟區" />
              <div
                className="absolute top-0 bottom-0 w-1.5 bg-white shadow-[0_0_6px_#fff] transition-all duration-75"
                style={{ left: `calc(${Math.min(98, Math.round(stirProgress * 100))}% - 3px)` }}
              />
            </div>
          </div>

          {/* Secret Potions (2x Risk Multiplier) */}
          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'giant_potion', label: '變大2x', color: 'border-pink-400 bg-pink-950/70 text-pink-200' },
                { id: 'rainbow_dust', label: '虹粉2x', color: 'border-cyan-400 bg-cyan-950/70 text-cyan-200' },
              ] as Array<{ id: PotionId; label: string; color: string }>
            ).map((p) => {
              const isApplied = appliedPotion === p.id;
              const isAvail = potionsAvailable[p.id];
              return (
                <button
                  key={p.id}
                  type="button"
                  disabled={!isAvail || Boolean(appliedPotion)}
                  onClick={() => onUsePotion(p.id)}
                  className={`flex h-11 items-center gap-1 rounded-xl border-2 px-2.5 text-xs font-black whitespace-nowrap transition-transform ${
                    isApplied
                      ? 'border-amber-300 bg-amber-500 text-slate-950 scale-105'
                      : isAvail && !appliedPotion
                        ? `${p.color} hover:scale-105`
                        : 'border-slate-700 bg-slate-800/60 text-slate-500 opacity-45 cursor-not-allowed'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{isApplied ? '已加 2x' : p.label}</span>
                </button>
              );
            })}
          </div>

          {/* Primary Serve Button */}
          <button
            type="button"
            disabled={!isPotFull}
            onClick={onServe}
            className={`flex h-11 items-center gap-1.5 rounded-xl px-5 text-sm sm:text-base font-black whitespace-nowrap ${
              isPotFull && doneness === 'perfect'
                ? 'tavern-btn-gold shadow-[0_0_24px_rgba(251,191,36,0.65)]'
                : isPotFull
                  ? 'tavern-btn-emerald'
                  : 'tavern-btn-stone opacity-50 cursor-not-allowed'
            }`}
          >
            <Bell className="h-4 w-4" />
            <span>上菜！</span>
          </button>
        </div>
      </div>
    </div>
  );
};
