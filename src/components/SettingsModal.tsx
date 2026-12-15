import React, { useState } from 'react';
import { HelpCircle, Music, Settings, Volume2 } from 'lucide-react';
import { CameraMode, GameSettings, Handedness, QualityLevel } from '../types/game';

interface SettingsModalProps {
  settings: GameSettings;
  onSave: (next: GameSettings) => void;
  onOpenTutorial: () => void;
  onClose: () => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onSave,
  onOpenTutorial,
  onClose,
}) => {
  const [draft, setDraft] = useState<GameSettings>(settings);

  const setField = <K extends keyof GameSettings>(key: K, val: GameSettings[K]) => {
    setDraft((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/65 p-4">
      <div className="relative w-full max-w-md pt-6">
        {/* Wooden Signboard Header */}
        <div className="tavern-wood-panel relative z-10 mx-auto -mb-5 flex w-60 items-center justify-center gap-2 rounded-xl px-5 py-2.5">
          <Settings className="h-6 w-6 text-amber-300" />
          <h2 className="text-2xl font-black tracking-wider text-amber-200">遊戲設定</h2>
        </div>

        {/* Stone-Framed Panel */}
        <div className="tavern-stone-panel rounded-2xl px-6 pb-6 pt-9 flex flex-col gap-5">
          {/* Sound Volume */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-sm font-bold text-slate-100">
              <span className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-amber-400" />
                音效音量
              </span>
              <span className="font-mono-tabular text-amber-300">{draft.sfxVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={draft.sfxVolume}
              onChange={(e) => setField('sfxVolume', Number(e.target.value))}
              className="tavern-slider w-full"
            />
          </div>

          {/* Music Volume */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between text-sm font-bold text-slate-100">
              <span className="flex items-center gap-2">
                <Music className="h-4 w-4 text-teal-400" />
                背景音樂
              </span>
              <span className="font-mono-tabular text-teal-300">{draft.bgmVolume}%</span>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={draft.bgmVolume}
              onChange={(e) => setField('bgmVolume', Number(e.target.value))}
              className="tavern-slider w-full"
            />
          </div>

          {/* Camera & Handedness */}
          <div className="flex flex-col gap-2">
            <div className="text-sm font-bold text-slate-100">視角與手部操作</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="flex rounded-xl bg-[#181a20] p-1 border border-slate-700">
                {(
                  [
                    { val: 'smooth', label: '平滑跟隨' },
                    { val: 'fixed', label: '固定視角' },
                  ] as Array<{ val: CameraMode; label: string }>
                ).map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setField('cameraMode', item.val)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors ${
                      draft.cameraMode === item.val
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <div className="flex rounded-xl bg-[#181a20] p-1 border border-slate-700">
                {(
                  [
                    { val: 'right', label: '右手操作' },
                    { val: 'left', label: '左手操作' },
                  ] as Array<{ val: Handedness; label: string }>
                ).map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => setField('handedness', item.val)}
                    className={`flex-1 rounded-lg py-1.5 text-xs font-bold transition-colors ${
                      draft.handedness === item.val
                        ? 'bg-amber-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quality Selection */}
          <div className="flex flex-col gap-2">
            <div className="text-sm font-bold text-slate-100">畫質設定</div>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { val: 'lowpoly', title: '極速', sub: 'Low-Poly' },
                  { val: 'stylized', title: '精緻', sub: 'Stylized' },
                  { val: 'performance', title: '流暢', sub: 'Performance' },
                ] as Array<{ val: QualityLevel; title: string; sub: string }>
              ).map((q) => {
                const active = draft.quality === q.val;
                return (
                  <button
                    key={q.val}
                    type="button"
                    onClick={() => setField('quality', q.val)}
                    className={`flex flex-col items-center rounded-xl border-2 py-2 px-1 transition-colors ${
                      active
                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                        : 'border-slate-700 bg-[#1c1f26] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <span className="text-sm font-extrabold">{q.title}</span>
                    <span className="text-[11px] opacity-80">{q.sub}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tutorial Button */}
          <button
            type="button"
            onClick={onOpenTutorial}
            className="tavern-btn-stone flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-extrabold"
          >
            <HelpCircle className="h-4 w-4" />
            <span>操作教學</span>
          </button>

          {/* Footer Save / Return */}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => onSave(draft)}
              className="tavern-btn-emerald rounded-xl py-3 text-base font-black"
            >
              儲存設定
            </button>
            <button
              type="button"
              onClick={onClose}
              className="tavern-btn-crimson rounded-xl py-3 text-base font-black"
            >
              返回
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
