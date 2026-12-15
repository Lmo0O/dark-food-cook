import React from 'react';
import { BookOpen, Play, Settings, Skull } from 'lucide-react';

interface TitleScreenProps {
  unlockedCount: number;
  bestScore: number;
  onStart: () => void;
  onOpenCodex: () => void;
  onOpenSettings: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  unlockedCount,
  bestScore,
  onStart,
  onOpenCodex,
  onOpenSettings,
}) => {
  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col items-center justify-between px-4 py-6 sm:py-10">
      {/* Top Emblem: 深夜暗黑料理王 */}
      <div className="flex flex-col items-center text-center mt-2 sm:mt-4">
        <div className="relative inline-flex flex-col items-center">
          <div className="flex items-center gap-3">
            <Skull className="h-8 w-8 text-slate-200 drop-shadow-[0_4px_0_#1e1b2e] -rotate-12" />
            <h1
              className="text-4xl sm:text-6xl font-black tracking-wide leading-tight"
              style={{
                textShadow: '0 5px 0 #1e132c, 0 10px 20px rgba(0,0,0,0.6)',
              }}
            >
              <span className="text-[#c084fc]">深夜</span>
              <span className="text-[#4ade80]">暗黑</span>
              <br />
              <span className="text-[#fbbf24]">料理王</span>
            </h1>
            <Skull className="h-8 w-8 text-slate-200 drop-shadow-[0_4px_0_#1e1b2e] rotate-12" />
          </div>
          <p className="mt-2 rounded-xl bg-[#161024]/80 px-4 py-1 text-xs sm:text-sm font-bold text-amber-200/95 border border-amber-400/30">
            45 秒深夜暗黑廚房 · 佛系不催單與怪物肢體暗號大挑戰
          </p>
        </div>
      </div>

      {/* Bottom Action Cluster */}
      <div className="pointer-events-auto flex flex-col items-center gap-3.5 mb-1">
        <button
          type="button"
          onClick={onStart}
          className="tavern-btn-gold flex items-center justify-center gap-3 rounded-2xl px-10 py-4 text-2xl sm:text-3xl font-black tracking-wide whitespace-nowrap"
        >
          <Play className="h-7 w-7 fill-current" />
          <span>開始營業！</span>
        </button>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onOpenCodex}
            className="tavern-btn-stone flex items-center gap-2 rounded-xl px-5 py-2.5 text-base font-extrabold whitespace-nowrap"
          >
            <BookOpen className="h-5 w-5" />
            <span>暗黑圖鑑</span>
            <span className="font-mono-tabular text-amber-300 text-sm">
              ({unlockedCount}/120)
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="tavern-btn-stone flex items-center gap-2 rounded-xl px-5 py-2.5 text-base font-extrabold whitespace-nowrap"
          >
            <Settings className="h-5 w-5" />
            <span>設定</span>
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs font-medium text-slate-300/80 mt-1">
          <span>深夜暗黑料理廚房</span>
          {bestScore > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular text-amber-300">最高淨利 ${bestScore}</span>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
