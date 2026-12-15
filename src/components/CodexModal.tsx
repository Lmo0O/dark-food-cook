import React, { useMemo, useState } from 'react';
import { BookOpen, Lock, Star, X } from 'lucide-react';
import { INGREDIENTS, MONSTERS, SIGNATURE_RECIPE_COUNT, TOTAL_RECIPE_COUNT } from '../data/gameData';
import { DishPreviewCanvas } from '../three/DishPreviewCanvas';
import { RecipeEntry } from '../types/game';
import { IngredientIcon, MonsterAvatar } from './IconVisuals';

interface CodexModalProps {
  recipes: RecipeEntry[];
  onClose: () => void;
}

type CodexFilter = 'all' | 'signature' | 'mutation';

export const CodexModal: React.FC<CodexModalProps> = ({ recipes, onClose }) => {
  const [filter, setFilter] = useState<CodexFilter>('all');
  const [selectedId, setSelectedId] = useState<string | null>(recipes[0]?.dish.id ?? null);

  const signatureCount = useMemo(
    () => recipes.filter((r) => r.dish.isSignature).length,
    [recipes],
  );

  const filtered = useMemo(() => {
    const sorted = [...recipes].sort((a, b) => b.discoveredAt - a.discoveredAt);
    if (filter === 'signature') return sorted.filter((r) => r.dish.isSignature);
    if (filter === 'mutation') return sorted.filter((r) => r.dish.isMutation);
    return sorted;
  }, [recipes, filter]);

  const activeEntry =
    filtered.find((r) => r.dish.id === selectedId) || filtered[0] || recipes[0] || null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/70 p-4">
      <div className="tavern-stone-panel w-full max-w-4xl h-[min(86vh,680px)] rounded-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-[#16181c] bg-[#2f333b] px-5 py-3.5">
          <div className="flex items-center gap-3">
            <BookOpen className="h-6 w-6 text-amber-300" />
            <div>
              <h2 className="text-xl font-black text-white">暗黑料理圖鑑</h2>
            </div>
            <span className="font-mono-tabular text-xs sm:text-sm font-bold text-amber-300">
              招牌 {signatureCount}/{SIGNATURE_RECIPE_COUNT} · 全圖鑑 {recipes.length}/{TOTAL_RECIPE_COUNT}
            </span>
          </div>

          <div className="flex items-center gap-2">
            {/* Segmented Filter Tabs */}
            <div className="hidden sm:flex items-center gap-1 rounded-xl bg-[#181a20] p-1 border border-slate-700">
              {(
                [
                  { id: 'all', label: '全部料理' },
                  { id: 'signature', label: '招牌名菜' },
                  { id: 'mutation', label: '混沌突變' },
                ] as Array<{ id: CodexFilter; label: string }>
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-lg px-3 py-1 text-xs font-bold transition-colors whitespace-nowrap ${
                    filter === tab.id
                      ? 'bg-amber-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="關閉圖鑑"
              className="tavern-btn-crimson flex h-9 w-9 items-center justify-center rounded-xl"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        {recipes.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <Lock className="h-12 w-12 text-slate-500" />
            <div className="text-xl font-black text-slate-200">圖鑑目前還是空白的！</div>
            <p className="max-w-sm text-sm text-slate-400">
              進入廚房隨意混合 3 種獵奇食材並上菜，每一道前所未見的暗黑料理都會自動收錄到這裡。
            </p>
          </div>
        ) : (
          <div className="grid flex-1 grid-cols-1 md:grid-cols-12 overflow-hidden">
            {/* Left Grid of Discovered Dishes */}
            <div className="md:col-span-7 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 content-start border-b-2 md:border-b-0 md:border-r-2 border-[#16181c]">
              {filtered.length === 0 ? (
                <div className="col-span-full py-12 text-center text-sm text-slate-400">
                  此分類尚未解鎖任何料理，繼續實驗吧！
                </div>
              ) : (
                filtered.map((entry) => {
                  const isSelected = activeEntry?.dish.id === entry.dish.id;
                  return (
                    <button
                      key={entry.dish.id}
                      type="button"
                      onClick={() => setSelectedId(entry.dish.id)}
                      className={`flex flex-col gap-2 rounded-xl border-2 p-3 text-left transition-colors ${
                        isSelected
                          ? 'border-amber-400 bg-[#322947]'
                          : 'border-slate-700 bg-[#1e2128] hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-sm font-black text-white line-clamp-1">
                          {entry.dish.name}
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0 text-xs font-bold text-amber-300">
                          <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                          <span className="font-mono-tabular">{entry.bestStars}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {entry.dish.ingredients.map((id, i) => (
                          <div
                            key={`${id}-${i}`}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#14161c] border border-slate-700"
                          >
                            <IngredientIcon id={id} size={22} />
                          </div>
                        ))}
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span>
                          {entry.dish.isMutation
                            ? '突變生物'
                            : entry.dish.isSignature
                              ? '招牌名菜'
                              : '實驗特調'}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono-tabular">製作 {entry.cookCount} 次</span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>

            {/* Right: 3D Model Viewer & Formula Details */}
            {activeEntry && (
              <div className="md:col-span-5 flex flex-col justify-between p-4 bg-[#1c1f26] overflow-y-auto">
                <div>
                  <div className="h-52 w-full rounded-xl bg-[#13151b] border border-slate-700">
                    <DishPreviewCanvas dish={activeEntry.dish} />
                  </div>

                  <div className="mt-3">
                    <h3 className="text-xl font-black text-amber-300">{activeEntry.dish.name}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {activeEntry.dish.subtitle}
                    </p>
                  </div>

                  {/* Formula */}
                  <div className="mt-3 rounded-xl bg-[#15171e] border border-slate-700 p-3">
                    <div className="text-xs font-bold text-slate-400 mb-2">配方公式</div>
                    <div className="flex items-center justify-around gap-1">
                      {activeEntry.dish.ingredients.map((ingId, idx) => (
                        <React.Fragment key={`${ingId}-${idx}`}>
                          {idx > 0 && <span className="text-slate-500 font-black">+</span>}
                          <div className="flex flex-col items-center gap-1">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#232732]">
                              <IngredientIcon id={ingId} size={28} />
                            </div>
                            <span className="text-[11px] font-bold text-slate-300">
                              {INGREDIENTS[ingId].name}
                            </span>
                          </div>
                        </React.Fragment>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Monster Review */}
                <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-[#241b35] border border-purple-400/30 p-3">
                  <div className="shrink-0 rounded-lg bg-[#161024] p-1">
                    <MonsterAvatar id={activeEntry.lastMonsterId} size={34} />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-purple-300">
                      {MONSTERS[activeEntry.lastMonsterId].name} 評語
                    </div>
                    <p className="mt-0.5 text-xs text-white leading-snug">
                      {activeEntry.lastComment}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
