import React from 'react';
import { AlertTriangle, Bell, Flame, Sparkles } from 'lucide-react';

interface TutorialModalProps {
  onClose: () => void;
}

export const TutorialModal: React.FC<TutorialModalProps> = ({ onClose }) => {
  const steps = [
    {
      icon: Flame,
      color: 'text-orange-300',
      title: '1. 怪物肢體暗號與鍋內屬性氣泡',
      desc: '滑鼠懸停在桌面食材上時，對面怪物會用動作暗示喜好：喜歡會「雙眼發亮流口水」，禁忌則會「捂嘴發抖搖頭」！食材入鍋後上方會浮出 3 顆預覽氣泡與湯色變化。',
    },
    {
      icon: AlertTriangle,
      color: 'text-rose-300',
      title: '2. 佛系待機・避雷與垃圾桶重做',
      desc: '顧客會永遠耐心等您實驗，不催單也不扣耐心！不滿意可倒入怪物垃圾桶重做 (-$50)，若端出失敗或禁忌料理則扣醫藥費 (-$150) 並重置連擊小費倍率。',
    },
    {
      icon: Sparkles,
      color: 'text-amber-300',
      title: '3. 單局 45 秒・最後 10 秒黃金衝刺',
      desc: '倒數最後 10 秒進入暖金派對「衝刺時刻」（營業額雙倍），只要在 0 秒前按下「上菜！」皆完整計入結算並印出復古發票小票！',
    },
  ];

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4">
      <div className="tavern-stone-panel w-full max-w-lg rounded-2xl p-6 flex flex-col gap-5">
        <div className="text-center">
          <h2 className="text-2xl font-black text-amber-300">深夜暗黑料理指南</h2>
          <p className="mt-1 text-sm text-slate-300">觀察怪物表情、自由混搭與 45 秒黃金結算</p>
        </div>

        <div className="flex flex-col gap-3">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.title}
                className="flex items-start gap-3.5 rounded-xl bg-[#1c1f26] border border-slate-700 p-3.5"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#2a2e39]">
                  <Icon className={`h-6 w-6 ${s.color}`} />
                </div>
                <div>
                  <div className="text-base font-extrabold text-white">{s.title}</div>
                  <div className="mt-0.5 text-sm leading-relaxed text-slate-300">{s.desc}</div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="tavern-btn-gold flex items-center justify-center gap-2 w-full rounded-xl py-3 text-lg font-black"
        >
          <Bell className="h-5 w-5" />
          <span>我知道了，開煮！</span>
        </button>
      </div>
    </div>
  );
};
