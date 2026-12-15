import React from 'react';
import { ArrowRight, BookOpen, Home, Receipt } from 'lucide-react';
import { SIGNATURE_RECIPE_COUNT, TOTAL_RECIPE_COUNT } from '../data/gameData';
import { RecipeEntry, ShiftStats } from '../types/game';

interface ReceiptModalProps {
  stats: ShiftStats;
  codex: RecipeEntry[];
  onNextDay: () => void;
  onOpenCodex: () => void;
  onBackHome: () => void;
}

function formatMoney(val: number): string {
  const abs = Math.abs(Math.round(val));
  return `${val < 0 ? '-' : ''}$${abs.toLocaleString('en-US')}`;
}

function getSystemHumorRemark(stats: ShiftStats): string {
  if (stats.dishesServed === 0 && stats.explosionCount === 0) {
    return '「主廚整整 45 秒都在跟湯鍋深情對望，客人們只好自己回家煮泡麵。」';
  }
  if (stats.netRevenue < 0) {
    return '「賺的營業額還不夠賠怪物們的急診掛號費，老闆考慮明天改行賣薄荷牙膏嗎？」';
  }
  if (stats.explosionCount >= 2) {
    return '「本日炸鍋次數過高！異世界消防局強烈建議您為湯鍋投保高額火災險。」';
  }
  if (stats.mistakeCount >= 3) {
    return '「怪物急診室今天床位爆滿，但顧客們表示下次還想再來挑戰味覺極限！」';
  }
  if (stats.mistakeCount === 0 && stats.netRevenue >= 1500) {
    return '「零失誤神乎其技！連挑剔的章魚大廚都偷偷把您的配方抄進小本本裡了！」';
  }
  if (stats.newRecipesCount >= 3) {
    return '「瘋狂煉金術士認證！您今天發明的黑暗新菜色足以寫成一本奇幻百科全書。」';
  }
  if (stats.maxCombo >= 2.0) {
    return '「連擊節奏像交響樂一樣流暢，怪物們邊流口水邊敲碗等下一碗！」';
  }
  return '「穩紮穩打的深夜食堂！今天沒人住院，對暗黑廚房來說就是奇蹟。」';
}

export const ReceiptModal: React.FC<ReceiptModalProps> = ({
  stats,
  codex,
  onNextDay,
  onOpenCodex,
  onBackHome,
}) => {
  const isLoss = stats.netRevenue < 0;
  const isMichelin = stats.netRevenue >= 1200;
  const humorRemark = getSystemHumorRemark(stats);
  const signatureUnlocked = codex.filter((r) => r.dish.isSignature).length;
  const signaturePct = Math.min(100, Math.round((signatureUnlocked / SIGNATURE_RECIPE_COUNT) * 100));

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-black/65 p-4 overflow-y-auto">
      <div className="animate-receipt-slide flex w-full max-w-md flex-col items-center">
        <div className="w-full drop-shadow-[0_22px_38px_rgba(0,0,0,0.7)]">
          <div className="receipt-zig-top w-full" />

          <div className="relative bg-[#fbf7ea] px-6 py-5 text-[#1c1917]">
            {/* Store Header */}
            <div className="border-b-2 border-dashed border-stone-400 pb-3 text-center">
              <div className="flex items-center justify-center gap-1.5 text-stone-600 text-xs font-bold tracking-wider">
                <Receipt className="h-4 w-4" />
                <span>DAY {String(stats.dayNumber).padStart(2, '0')} · 營業收銀結算</span>
              </div>
              <h2 className="mt-1 text-xl font-black tracking-tight text-stone-900">
                深夜暗黑料理廚房
              </h2>
              <div className="text-xs font-bold text-stone-500">45 秒熱感應結算小票</div>
            </div>

            {/* Line Items */}
            <div className="my-3.5 flex flex-col gap-2 text-sm font-bold">
              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-700">
                  料理營業收入（成功 {stats.successfulDishes}/{stats.dishesServed} 道）
                </span>
                <span className="font-mono-tabular text-emerald-700 font-extrabold">
                  +{formatMoney(stats.dishRevenue)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-700">
                  新食譜研發獎金（解鎖 {stats.newRecipesCount} 道）
                </span>
                <span className="font-mono-tabular text-amber-700 font-extrabold">
                  +{formatMoney(stats.researchBonus)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-700">
                  醫藥費與失誤扣款（做錯 {stats.mistakeCount} 次）
                </span>
                <span className="font-mono-tabular text-rose-700 font-extrabold">
                  {stats.medicalPenalty > 0 ? `-${formatMoney(stats.medicalPenalty)}` : '$0'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-stone-700">
                  報廢／炸鍋清潔（重做 {stats.trashCount} · 炸鍋 {stats.explosionCount}）
                </span>
                <span className="font-mono-tabular text-rose-700 font-extrabold">
                  {stats.wasteAndExplosionFee > 0
                    ? `-${formatMoney(stats.wasteAndExplosionFee)}`
                    : '$0'}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 text-xs text-stone-600 pt-0.5">
                <span>最高連擊小費倍率</span>
                <span className="font-mono-tabular font-bold">{stats.maxCombo.toFixed(1)}x</span>
              </div>
            </div>

            {/* Dashed Divider & Net Total */}
            <div className="border-t-2 border-dashed border-stone-400 pt-3 pb-3">
              <div className="flex items-baseline justify-between">
                <span className="text-base font-black text-stone-900">今日總淨營業額</span>
                <span
                  className={`font-mono-tabular text-3xl font-black ${
                    isLoss ? 'text-rose-700' : 'text-stone-900'
                  }`}
                >
                  {formatMoney(stats.netRevenue)}
                </span>
              </div>
            </div>

            {/* Codex Progress & Humorous Summary */}
            <div className="border-t-2 border-dashed border-stone-400 pt-3 flex flex-col gap-2.5">
              <div className="rounded-lg bg-stone-200/75 px-3 py-2">
                <div className="flex items-center justify-between text-xs font-black text-stone-800">
                  <span>暗黑食譜圖鑑解鎖進度</span>
                  <span className="font-mono-tabular text-amber-800">
                    招牌 {signatureUnlocked} / {SIGNATURE_RECIPE_COUNT} 種
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-stone-300">
                  <div
                    className="h-full rounded-full bg-amber-600 transition-all"
                    style={{ width: `${signaturePct}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] font-bold text-stone-600 font-mono-tabular">
                  <span>全實驗組合收集</span>
                  <span>
                    已解鎖 {codex.length} / {TOTAL_RECIPE_COUNT} 種
                  </span>
                </div>
              </div>

              <div>
                <div className="text-[11px] font-black uppercase tracking-wider text-stone-500">
                  幽默總評
                </div>
                <p className="mt-0.5 text-xs font-bold leading-relaxed text-stone-800">
                  {humorRemark}
                </p>
              </div>

              <div className="flex items-center justify-between text-[11px] font-bold text-stone-500 font-mono-tabular">
                <span>BASE SHIFT: 45.0s</span>
                <span>MIDNIGHT DARK KITCHEN</span>
              </div>
            </div>

            {/* Dynamic Rubber Stamp Overlay */}
            <div
              className={`animate-stamp-slam pointer-events-none absolute right-5 bottom-36 rounded-lg border-4 px-3 py-1 text-lg font-black tracking-widest uppercase ${
                isLoss
                  ? 'border-rose-700 text-rose-700 bg-rose-50/75'
                  : isMichelin
                    ? 'border-amber-600 text-amber-700 bg-amber-50/80'
                    : 'border-emerald-700 text-emerald-700 bg-emerald-50/75'
              }`}
            >
              {isLoss ? '虧損倒閉' : isMichelin ? '暗黑米其林' : '營業達標'}
            </div>
          </div>

          <div className="receipt-zig-bottom w-full" />
        </div>

        {/* Action Buttons */}
        <div className="mt-4 flex w-full flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackHome}
              className="tavern-btn-stone flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-bold"
            >
              <Home className="h-4 w-4" />
              <span>主畫面</span>
            </button>
            <button
              type="button"
              onClick={onOpenCodex}
              className="tavern-btn-stone flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-bold"
            >
              <BookOpen className="h-4 w-4" />
              <span>查看暗黑圖鑑</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onNextDay}
            className="tavern-btn-gold flex items-center gap-2 rounded-xl px-6 py-3 text-base font-black"
          >
            <span>下一天</span>
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
};
