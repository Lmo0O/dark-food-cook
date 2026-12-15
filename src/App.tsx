import React, { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { CodexModal } from './components/CodexModal';
import { GameHUD } from './components/GameHUD';
import { ReceiptModal } from './components/ReceiptModal';
import { SettingsModal } from './components/SettingsModal';
import { TitleScreen } from './components/TitleScreen';
import { TutorialModal } from './components/TutorialModal';
import {
  evaluateShiftDish,
  generateOrder,
  getDonenessZone,
  INGREDIENTS,
  synthesizeDish,
} from './data/gameData';
import { HoverTarget, KitchenScene } from './three/KitchenScene';
import {
  FloatingToast,
  GamePhase,
  GameSettings,
  IngredientId,
  OrderSpec,
  PotionId,
  RecipeEntry,
  ShiftEventType,
  ShiftStats,
} from './types/game';

const STORAGE_SETTINGS = 'midnight_kitchen_settings_v1';
const STORAGE_CODEX = 'midnight_kitchen_codex_v1';
const STORAGE_BEST = 'midnight_kitchen_best_v1';
const BASE_SHIFT_MS = 45000;

const DEFAULT_SETTINGS: GameSettings = {
  sfxVolume: 75,
  bgmVolume: 45,
  handedness: 'right',
  cameraMode: 'smooth',
  quality: 'stylized',
};

function createEmptyShiftStats(dayNumber: number): ShiftStats {
  return {
    dayNumber,
    dishesServed: 0,
    successfulDishes: 0,
    dishRevenue: 0,
    newRecipesCount: 0,
    researchBonus: 0,
    medicalPenalty: 0,
    mistakeCount: 0,
    trashCount: 0,
    explosionCount: 0,
    wasteAndExplosionFee: 0,
    maxCombo: 1.0,
    netRevenue: 0,
  };
}

function getComboMultiplier(streak: number): number {
  if (streak >= 2) return 2.0;
  if (streak === 1) return 1.5;
  return 1.0;
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadCodex(): RecipeEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_CODEX);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function loadBestScore(): number {
  try {
    return Number(localStorage.getItem(STORAGE_BEST) || '0') || 0;
  } catch {
    return 0;
  }
}

export default function App() {
  const canvasMountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<KitchenScene | null>(null);

  const [settings, setSettings] = useState<GameSettings>(loadSettings);
  const [codex, setCodex] = useState<RecipeEntry[]>(loadCodex);
  const [bestScore, setBestScore] = useState<number>(loadBestScore);

  const [phase, setPhase] = useState<GamePhase>('title');
  const [showCodex, setShowCodex] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);

  // Single Global 45s Shift Timer (Customers Wait Patiently Forever!)
  const [dayNumber, setDayNumber] = useState(1);
  const [shiftTimeMs, setShiftTimeMs] = useState(BASE_SHIFT_MS);
  const [activeEvent, setActiveEvent] = useState<ShiftEventType>('none');
  const [blackoutTriggered, setBlackoutTriggered] = useState(false);

  const [comboStreak, setComboStreak] = useState(0);
  const [orderIndex, setOrderIndex] = useState(0);
  const [order, setOrder] = useState<OrderSpec>(() => generateOrder(0));

  const [potIngredients, setPotIngredients] = useState<IngredientId[]>([]);
  const [stirProgress, setStirProgress] = useState(0);
  const [potHeat, setPotHeat] = useState(0);
  const [overheatCountdown, setOverheatCountdown] = useState<number | null>(null);

  const [potionsAvailable, setPotionsAvailable] = useState<Record<PotionId, boolean>>({
    giant_potion: true,
    rainbow_dust: true,
  });
  const [appliedPotion, setAppliedPotion] = useState<PotionId | null>(null);

  const [stats, setStats] = useState<ShiftStats>(() => createEmptyShiftStats(1));
  const [hoverTarget, setHoverTarget] = useState<HoverTarget>(null);
  const [cauldronScreenPos, setCauldronScreenPos] = useState({ x: 50, y: 50 });
  const [toasts, setToasts] = useState<FloatingToast[]>([]);
  const [webglError, setWebglError] = useState(false);

  // Synchronous Refs so even a dish served at 0.05s is guaranteed to count in receipt!
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const shiftTimeMsRef = useRef(shiftTimeMs);
  shiftTimeMsRef.current = shiftTimeMs;
  const codexRef = useRef(codex);
  codexRef.current = codex;
  const statsRef = useRef(stats);
  statsRef.current = stats;
  const potRef = useRef(potIngredients);
  potRef.current = potIngredients;
  const stirRef = useRef(stirProgress);
  stirRef.current = stirProgress;
  const potHeatRef = useRef(potHeat);
  potHeatRef.current = potHeat;
  const orderRef = useRef(order);
  orderRef.current = order;
  const orderIndexRef = useRef(orderIndex);
  orderIndexRef.current = orderIndex;
  const comboStreakRef = useRef(comboStreak);
  comboStreakRef.current = comboStreak;
  const eventRef = useRef(activeEvent);
  eventRef.current = activeEvent;
  const potionRef = useRef(appliedPotion);
  potionRef.current = appliedPotion;
  const potionsAvailRef = useRef(potionsAvailable);
  potionsAvailRef.current = potionsAvailable;
  const blackoutDoneRef = useRef(blackoutTriggered);
  blackoutDoneRef.current = blackoutTriggered;
  const perfectChimedRef = useRef(false);
  const toastIdRef = useRef(1);

  const pushToast = useCallback(
    (text: string, tone: FloatingToast['tone'], subtext?: string) => {
      const id = toastIdRef.current++;
      setToasts((prev) => [...prev.slice(-3), { id, text, subtext, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 2200);
    },
    [],
  );

  const advanceNextCustomer = useCallback(() => {
    const nextIdx = orderIndexRef.current + 1;
    const nextOrder = generateOrder(nextIdx);
    orderIndexRef.current = nextIdx;
    orderRef.current = nextOrder;
    setOrderIndex(nextIdx);
    setOrder(nextOrder);
    sceneRef.current?.setActiveMonster(nextOrder.monsterId);
  }, []);

  const resetCurrentPotState = useCallback(() => {
    potRef.current = [];
    stirRef.current = 0;
    potHeatRef.current = 0;
    potionRef.current = null;
    setPotIngredients([]);
    setStirProgress(0);
    setPotHeat(0);
    setOverheatCountdown(null);
    setAppliedPotion(null);
    perfectChimedRef.current = false;
    sceneRef.current?.resetPot();
  }, []);

  const handleIngredientAdded = useCallback(
    (id: IngredientId) => {
      if (phaseRef.current !== 'playing') return;
      const meta = INGREDIENTS[id];

      setPotIngredients((prev) => {
        if (prev.length >= 3) return prev;
        const next = [...prev, id];
        potRef.current = next;
        return next;
      });

      const prevHeat = potHeatRef.current;
      const nextHeat = Math.max(0, Math.min(1.2, prevHeat + meta.heatDelta));
      potHeatRef.current = nextHeat;
      setPotHeat(nextHeat);

      if (meta.heatDelta < -0.2 && prevHeat > 0.45) {
        sceneRef.current?.triggerCoolBurst();
        pushToast('冰火中和！成功降溫', 'positive', `${meta.name} 穩定了鍋內湯汁`);
      } else if (id === 'aa_battery' && nextHeat >= 0.85) {
        pushToast('高壓警告！鍋溫急速飆升', 'warning');
      }
    },
    [pushToast],
  );

  const handleStirProgress = useCallback((progress: number) => {
    stirRef.current = progress;
    setStirProgress(progress);
    const zone = getDonenessZone(progress);
    if (zone === 'perfect' && !perfectChimedRef.current) {
      perfectChimedRef.current = true;
      soundEngine.playPerfectZoneChime();
    }
    if (zone === 'burnt') {
      const nextH = Math.max(potHeatRef.current, 0.96);
      potHeatRef.current = nextH;
      setPotHeat(nextH);
    }
  }, []);

  const handleTrashDump = useCallback(() => {
    if (phaseRef.current !== 'playing' || potRef.current.length === 0) return;
    sceneRef.current?.triggerTrashDump();
    resetCurrentPotState();

    const prev = statsRef.current;
    const wasteAndExplosionFee = prev.wasteAndExplosionFee + 50;
    const netRevenue =
      prev.dishRevenue +
      prev.researchBonus -
      prev.medicalPenalty -
      wasteAndExplosionFee;
    const nextStats: ShiftStats = {
      ...prev,
      trashCount: prev.trashCount + 1,
      wasteAndExplosionFee,
      netRevenue,
    };
    statsRef.current = nextStats;
    setStats(nextStats);
    pushToast('倒入怪物垃圾桶 -$50', 'warning', '安心重做（不中斷連擊）');
  }, [pushToast, resetCurrentPotState]);

  const handleUsePotion = useCallback(
    (id: PotionId) => {
      if (phaseRef.current !== 'playing') return;
      if (!potionsAvailRef.current[id] || potionRef.current) return;

      const nextAvail = { ...potionsAvailRef.current, [id]: false };
      potionsAvailRef.current = nextAvail;
      potionRef.current = id;
      setPotionsAvailable(nextAvail);
      setAppliedPotion(id);
      sceneRef.current?.setPotionsStock(nextAvail);
      sceneRef.current?.triggerPotionSprinkle(id);

      const label = id === 'giant_potion' ? '變大藥水已灑入！' : '彩虹發光粉已灑入！';
      pushToast(label, 'gold', '本道料理收益 & 懲罰 2 倍');
    },
    [pushToast],
  );

  const handleServeDish = useCallback(() => {
    if (phaseRef.current !== 'playing' || shiftTimeMsRef.current <= 0) return;
    const items = potRef.current;
    if (items.length < 3) return;

    const currentOrder = orderRef.current;
    const doneness = getDonenessZone(stirRef.current);
    const isRush = eventRef.current === 'rush';
    const currentCombo = getComboMultiplier(comboStreakRef.current);

    const dish = synthesizeDish(items, doneness, potionRef.current);
    const evalResult = evaluateShiftDish(dish, currentOrder, doneness, currentCombo, isRush);

    sceneRef.current?.serveDish(dish, currentOrder.monsterId, evalResult.reaction);

    let unlockedNew = false;
    if (!dish.isFailed) {
      const prevCodex = codexRef.current;
      const idx = prevCodex.findIndex((r) => r.dish.id === dish.id);
      let updatedCodex: RecipeEntry[];
      if (idx === -1) {
        unlockedNew = true;
        updatedCodex = [
          ...prevCodex,
          {
            dish,
            discoveredAt: Date.now(),
            bestStars: evalResult.stars,
            lastMonsterId: currentOrder.monsterId,
            lastComment: evalResult.comment,
            cookCount: 1,
          },
        ];
      } else {
        updatedCodex = prevCodex.map((e, i) =>
          i === idx
            ? {
                ...e,
                bestStars: Math.max(e.bestStars, evalResult.stars),
                lastMonsterId: currentOrder.monsterId,
                lastComment: evalResult.comment,
                cookCount: e.cookCount + 1,
              }
            : e,
        );
      }
      codexRef.current = updatedCodex;
      setCodex(updatedCodex);
      try {
        localStorage.setItem(STORAGE_CODEX, JSON.stringify(updatedCodex));
      } catch {
        // ignore
      }
    }

    const researchGain = unlockedNew ? 150 : 0;
    if (unlockedNew) {
      soundEngine.playNewRecipeFanfare();
    }

    let nextStreak = 0;
    if (evalResult.success) {
      nextStreak = comboStreakRef.current + 1;
    }
    comboStreakRef.current = nextStreak;
    setComboStreak(nextStreak);
    const nextComboMult = getComboMultiplier(nextStreak);

    // Synchronous stats update guarantees dishes served right before 0s count in receipt
    const prevStats = statsRef.current;
    const dishesServed = prevStats.dishesServed + 1;
    const successfulDishes = prevStats.successfulDishes + (evalResult.success ? 1 : 0);
    const dishRevenue = prevStats.dishRevenue + (evalResult.moneyDelta > 0 ? evalResult.moneyDelta : 0);
    const newRecipesCount = prevStats.newRecipesCount + (unlockedNew ? 1 : 0);
    const researchBonus = prevStats.researchBonus + researchGain;
    const medicalPenalty =
      prevStats.medicalPenalty + (evalResult.moneyDelta < 0 ? Math.abs(evalResult.moneyDelta) : 0);
    const mistakeCount = prevStats.mistakeCount + (evalResult.isMistake ? 1 : 0);
    const maxCombo = Math.max(prevStats.maxCombo, currentCombo);
    const netRevenue = dishRevenue + researchBonus - medicalPenalty - prevStats.wasteAndExplosionFee;

    const nextStats: ShiftStats = {
      ...prevStats,
      dishesServed,
      successfulDishes,
      dishRevenue,
      newRecipesCount,
      researchBonus,
      medicalPenalty,
      mistakeCount,
      maxCombo,
      netRevenue,
    };
    statsRef.current = nextStats;
    setStats(nextStats);

    if (evalResult.success) {
      const totalGain = evalResult.moneyDelta + researchGain;
      const comboMsg = `下次小費 ${nextComboMult.toFixed(1)}x`;
      pushToast(
        `${dish.name} +$${totalGain}`,
        unlockedNew ? 'gold' : 'positive',
        unlockedNew
          ? `新食譜解鎖！研發獎金 +$${researchGain}`
          : evalResult.rareHint ?? comboMsg,
      );
    } else {
      pushToast(
        `醫藥費賠償 -$${Math.abs(evalResult.moneyDelta)}`,
        'negative',
        `${evalResult.comment} (連擊倍率已重置)`,
      );
    }

    resetCurrentPotState();
    advanceNextCustomer();
  }, [advanceNextCustomer, pushToast, resetCurrentPotState]);

  const refsBundle = useRef({
    handleIngredientAdded,
    handleStirProgress,
    handleServeDish,
    handleTrashDump,
    handleUsePotion,
  });
  refsBundle.current = {
    handleIngredientAdded,
    handleStirProgress,
    handleServeDish,
    handleTrashDump,
    handleUsePotion,
  };

  // Mount Three.js Scene once
  useEffect(() => {
    const container = canvasMountRef.current;
    if (!container) return;

    soundEngine.setVolumes(settings.sfxVolume, settings.bgmVolume);

    try {
      const kitchen = new KitchenScene(container, settings, {
        onHoverTarget: (t) => setHoverTarget(t),
        onIngredientAdded: (id) => refsBundle.current.handleIngredientAdded(id),
        onStirProgress: (prog) => refsBundle.current.handleStirProgress(prog),
        onBellClicked: () => {
          if (potRef.current.length === 3 && phaseRef.current === 'playing') {
            refsBundle.current.handleServeDish();
          } else {
            soundEngine.playBell();
          }
        },
        onTrashClicked: () => refsBundle.current.handleTrashDump(),
        onPotionClicked: (pid) => refsBundle.current.handleUsePotion(pid),
        onCauldronScreenPos: (pos) => setCauldronScreenPos(pos),
      });
      sceneRef.current = kitchen;
      kitchen.setMode('title');
      return () => {
        kitchen.dispose();
        sceneRef.current = null;
      };
    } catch {
      setWebglError(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync audio & 3D scene settings
  useEffect(() => {
    soundEngine.setVolumes(settings.sfxVolume, settings.bgmVolume);
    sceneRef.current?.updateSettings(settings);
    try {
      localStorage.setItem(STORAGE_SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }, [settings]);

  // Sync pot overheat glow with Three.js
  useEffect(() => {
    sceneRef.current?.setPotDanger(potHeat, overheatCountdown !== null);
  }, [potHeat, overheatCountdown]);

  // 100ms Precision Game Loop: Single Global 45s Timer + Final 10s Golden Rush + Overheat Explosion
  useEffect(() => {
    if (phase !== 'playing' || showCodex || showSettings || showTutorial) return;

    const timer = window.setInterval(() => {
      const nextMs = Math.max(0, shiftTimeMsRef.current - 100);
      shiftTimeMsRef.current = nextMs;
      setShiftTimeMs(nextMs);

      const secLeft = nextMs / 1000;

      // Final 10s Golden Rush ('rush'), plus optional 5s blackout on even days at 28s-23s
      let nextEv: ShiftEventType = 'none';
      if (secLeft <= 10 && secLeft > 0) {
        nextEv = 'rush';
      } else if (dayNumber % 2 === 0 && secLeft <= 28 && secLeft > 23) {
        nextEv = 'blackout';
      }

      if (nextEv !== eventRef.current) {
        eventRef.current = nextEv;
        setActiveEvent(nextEv);
        sceneRef.current?.setEventMode(nextEv);
        if (nextEv === 'blackout' && !blackoutDoneRef.current) {
          blackoutDoneRef.current = true;
          setBlackoutTriggered(true);
          soundEngine.playBlackout();
          pushToast('突發事件：停電時刻！', 'warning', '5 秒內靠螢光湯汁照明料理！');
        } else if (nextEv === 'rush') {
          soundEngine.playNewRecipeFanfare();
          pushToast('衝刺時刻！最後 10 秒！', 'gold', '暖金派對氛圍・營業額雙倍・0 秒前上菜皆計入結算！');
        }
      }

      if (nextMs === 0) {
        soundEngine.playCashRegister();
        sceneRef.current?.setEventMode('none');
        eventRef.current = 'none';
        setActiveEvent('none');
        phaseRef.current = 'receipt';
        setPhase('receipt');

        const finalNet = statsRef.current.netRevenue;
        setBestScore((prevBest) => {
          const nextBest = Math.max(prevBest, finalNet);
          try {
            localStorage.setItem(STORAGE_BEST, String(nextBest));
          } catch {
            // ignore
          }
          return nextBest;
        });
        return;
      }

      // Pot Overheat & 3s Explosion Crisis (disabled during final 10s Golden Rush!)
      const isDangerHot = potHeatRef.current >= 0.94 && eventRef.current !== 'rush';
      if (isDangerHot) {
        setOverheatCountdown((prevOd) => {
          const nextOd = prevOd === null ? 3.0 : prevOd - 0.1;
          if (nextOd > 0) {
            soundEngine.playOverheatBeep();
            return nextOd;
          }
          sceneRef.current?.triggerExplosion();
          resetCurrentPotState();
          comboStreakRef.current = 0;
          setComboStreak(0);

          const prev = statsRef.current;
          const wasteAndExplosionFee = prev.wasteAndExplosionFee + 150;
          const netRevenue =
            prev.dishRevenue +
            prev.researchBonus -
            prev.medicalPenalty -
            wasteAndExplosionFee;
          const nextStats: ShiftStats = {
            ...prev,
            explosionCount: prev.explosionCount + 1,
            wasteAndExplosionFee,
            netRevenue,
          };
          statsRef.current = nextStats;
          setStats(nextStats);
          pushToast('炸鍋大爆炸！-$150 清潔費', 'negative', '連擊倍率已重置，請重新開鍋！');
          return null;
        });
      } else {
        setOverheatCountdown(null);
      }
    }, 100);

    return () => clearInterval(timer);
  }, [
    phase,
    dayNumber,
    showCodex,
    showSettings,
    showTutorial,
    pushToast,
    resetCurrentPotState,
  ]);

  const startShift = useCallback(
    (nextDay: number) => {
      soundEngine.unlock();
      soundEngine.startBgm();

      const firstOrder = generateOrder(0);
      const freshPotions: Record<PotionId, boolean> = {
        giant_potion: true,
        rainbow_dust: true,
      };
      const emptyStats = createEmptyShiftStats(nextDay);

      shiftTimeMsRef.current = BASE_SHIFT_MS;
      blackoutDoneRef.current = false;
      eventRef.current = 'none';
      comboStreakRef.current = 0;
      orderIndexRef.current = 0;
      orderRef.current = firstOrder;
      potionsAvailRef.current = freshPotions;
      statsRef.current = emptyStats;

      setDayNumber(nextDay);
      setShiftTimeMs(BASE_SHIFT_MS);
      setBlackoutTriggered(false);
      setActiveEvent('none');
      setComboStreak(0);
      setOrderIndex(0);
      setOrder(firstOrder);
      setPotionsAvailable(freshPotions);
      setStats(emptyStats);
      setToasts([]);
      resetCurrentPotState();

      sceneRef.current?.setPotionsStock(freshPotions);
      sceneRef.current?.setEventMode('none');
      sceneRef.current?.setMode('play', firstOrder.monsterId);
      phaseRef.current = 'playing';
      setPhase('playing');
    },
    [resetCurrentPotState],
  );

  const handleBackHome = () => {
    phaseRef.current = 'title';
    setPhase('title');
    eventRef.current = 'none';
    setActiveEvent('none');
    resetCurrentPotState();
    sceneRef.current?.setEventMode('none');
    sceneRef.current?.setMode('title');
  };

  return (
    <div className="relative h-full w-full overflow-hidden bg-[#14101d]">
      <div ref={canvasMountRef} className="absolute inset-0 h-full w-full" />

      {webglError && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14101d] p-6 text-center">
          <div className="tavern-stone-panel max-w-md rounded-2xl p-6">
            <h2 className="text-xl font-black text-amber-300">WebGL 初始化失敗</h2>
            <p className="mt-2 text-sm text-slate-300">
              您的瀏覽器環境目前無法啟用 3D 繪圖加速，請確認已開啟硬體加速或更換支援 WebGL 的瀏覽器。
            </p>
          </div>
        </div>
      )}

      {phase === 'title' && (
        <TitleScreen
          unlockedCount={codex.length}
          bestScore={bestScore}
          onStart={() => startShift(1)}
          onOpenCodex={() => {
            soundEngine.unlock();
            setShowCodex(true);
          }}
          onOpenSettings={() => {
            soundEngine.unlock();
            setShowSettings(true);
          }}
        />
      )}

      {phase === 'playing' && (
        <GameHUD
          order={order}
          shiftTimeLeft={Math.ceil(shiftTimeMs / 1000)}
          comboMultiplier={getComboMultiplier(comboStreak)}
          comboStreak={comboStreak}
          netRevenue={stats.netRevenue}
          dayNumber={dayNumber}
          potIngredients={potIngredients}
          stirProgress={stirProgress}
          potHeat={potHeat}
          overheatCountdown={overheatCountdown}
          activeEvent={activeEvent}
          potionsAvailable={potionsAvailable}
          appliedPotion={appliedPotion}
          hoverTarget={hoverTarget}
          cauldronScreenPos={cauldronScreenPos}
          toasts={toasts}
          onServe={handleServeDish}
          onTrashDump={handleTrashDump}
          onUsePotion={handleUsePotion}
          onOpenCodex={() => setShowCodex(true)}
          onOpenSettings={() => setShowSettings(true)}
          onBackHome={handleBackHome}
        />
      )}

      {phase === 'receipt' && (
        <ReceiptModal
          stats={stats}
          codex={codex}
          onNextDay={() => startShift(dayNumber + 1)}
          onOpenCodex={() => setShowCodex(true)}
          onBackHome={handleBackHome}
        />
      )}

      {showCodex && <CodexModal recipes={codex} onClose={() => setShowCodex(false)} />}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onSave={(next) => {
            setSettings(next);
            setShowSettings(false);
          }}
          onOpenTutorial={() => setShowTutorial(true)}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showTutorial && <TutorialModal onClose={() => setShowTutorial(false)} />}
    </div>
  );
}
