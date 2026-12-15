import React from 'react';
import { IngredientId, MonsterId } from '../types/game';

export const IngredientIcon: React.FC<{ id: IngredientId; size?: number; className?: string }> = ({
  id,
  size = 36,
  className = '',
}) => {
  switch (id) {
    case 'tentacle_fruit':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="發光觸手果">
          <circle cx="24" cy="30" r="11" fill="#0ea5e9" stroke="#0c4a6e" strokeWidth="2.5" />
          <circle cx="20" cy="28" r="2.2" fill="#a5f3fc" />
          <circle cx="27" cy="33" r="1.8" fill="#a5f3fc" />
          <path d="M18 21 C12 12, 10 10, 14 7" stroke="#22d3ee" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M24 19 C24 10, 26 7, 29 6" stroke="#67e8f9" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <path d="M30 21 C36 13, 39 12, 36 8" stroke="#22d3ee" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          <circle cx="14" cy="7" r="2.6" fill="#cffafe" />
          <circle cx="29" cy="6" r="2.6" fill="#cffafe" />
          <circle cx="36" cy="8" r="2.6" fill="#cffafe" />
        </svg>
      );
    case 'crystal_mushroom':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="紫水晶蘑菇">
          <rect x="20" y="25" width="8" height="15" rx="2" fill="#e9d5ff" stroke="#581c87" strokeWidth="2.2" />
          <polygon points="24,6 40,26 8,26" fill="#a855f7" stroke="#581c87" strokeWidth="2.5" strokeLinejoin="round" />
          <polygon points="24,6 32,26 17,26" fill="#c084fc" />
          <polygon points="12,18 18,28 6,28" fill="#9333ea" stroke="#581c87" strokeWidth="2" />
        </svg>
      );
    case 'jelly_eyeball':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="果凍大眼珠">
          <ellipse cx="24" cy="35" rx="17" ry="6" fill="#84cc16" stroke="#365314" strokeWidth="2" />
          <circle cx="24" cy="23" r="13" fill="#f8fafc" stroke="#1e293b" strokeWidth="2.5" />
          <circle cx="24" cy="23" r="7" fill="#22c55e" />
          <circle cx="24" cy="23" r="3.4" fill="#0f172a" />
          <circle cx="21" cy="20" r="2.2" fill="#ffffff" />
        </svg>
      );
    case 'toothpaste':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="薄荷牙膏">
          <path d="M12 35 C12 29, 34 29, 36 35 C37 39, 13 40, 12 35 Z" fill="#2dd4bf" stroke="#115e59" strokeWidth="2" />
          <polygon points="10,12 22,8 34,26 25,31" fill="#06b6d4" stroke="#164e63" strokeWidth="2.2" strokeLinejoin="round" />
          <rect x="27" y="26" width="6" height="6" rx="1" transform="rotate(-32 30 29)" fill="#f8fafc" stroke="#164e63" strokeWidth="1.8" />
        </svg>
      );
    case 'devil_fruit':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="帶角惡魔果">
          <polygon points="15,17 9,7 19,13" fill="#facc15" stroke="#713f12" strokeWidth="2" strokeLinejoin="round" />
          <polygon points="33,17 39,7 29,13" fill="#facc15" stroke="#713f12" strokeWidth="2" strokeLinejoin="round" />
          <circle cx="24" cy="28" r="13" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" />
          <path d="M24 23 A5 5 0 1 1 19 28 A3 3 0 1 1 24 31" stroke="#fde047" strokeWidth="2.5" fill="none" strokeLinecap="round" />
          <rect x="22" y="10" width="4" height="6" rx="1" fill="#22c55e" />
        </svg>
      );
    case 'worm_can':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="蠕蟲罐頭">
          <path d="M10 30 Q17 18, 24 28 T38 24" stroke="#fb7185" strokeWidth="5.5" fill="none" strokeLinecap="round" />
          <path d="M12 36 Q20 26, 28 34 T39 32" stroke="#f43f5e" strokeWidth="5.5" fill="none" strokeLinecap="round" />
          <path d="M15 21 Q22 12, 31 19" stroke="#fda4af" strokeWidth="5" fill="none" strokeLinecap="round" />
        </svg>
      );
    case 'flame_chili':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="烈焰辣椒">
          <rect x="21" y="6" width="6" height="8" rx="2" fill="#16a34a" />
          <path d="M14 16 C12 30, 19 42, 24 42 C29 42, 36 30, 34 16 Z" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.5" strokeLinejoin="round" />
          <line x1="17" y1="22" x2="22" y2="24" stroke="#7f1d1d" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="31" y1="22" x2="26" y2="24" stroke="#7f1d1d" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="19.5" cy="25.5" r="2" fill="#fef08a" />
          <circle cx="28.5" cy="25.5" r="2" fill="#fef08a" />
        </svg>
      );
    case 'aa_battery':
      return (
        <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="AA 電池">
          <rect x="19" y="5" width="10" height="5" rx="1.5" fill="#fbbf24" stroke="#451a03" strokeWidth="2" />
          <rect x="13" y="10" width="22" height="32" rx="3" fill="#1f2937" stroke="#0f172a" strokeWidth="2.5" />
          <rect x="13" y="10" width="22" height="11" rx="2" fill="#facc15" />
          <polygon points="26,22 20,31 25,31 22,39 29,29 24,29" fill="#facc15" />
        </svg>
      );
  }
};

export const MonsterAvatar: React.FC<{ id: MonsterId; size?: number; className?: string }> = ({
  id,
  size = 44,
  className = '',
}) => {
  if (id === 'octopus_chef') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="獨眼章魚主廚">
        <path d="M16 14 L15 7 Q24 3, 33 7 L32 14 Z" fill="#f8fafc" stroke="#334155" strokeWidth="2" />
        <circle cx="24" cy="27" r="13" fill="#22c55e" stroke="#14532d" strokeWidth="2.4" />
        <circle cx="19" cy="25" r="3.4" fill="#fef9c3" />
        <circle cx="29" cy="25" r="3.4" fill="#fef9c3" />
        <circle cx="19" cy="25" r="1.6" fill="#0f172a" />
        <circle cx="29" cy="25" r="1.6" fill="#0f172a" />
        <path d="M19 32 Q24 36, 29 32" stroke="#14532d" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </svg>
    );
  }
  if (id === 'purple_fuzz') {
    return (
      <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="三眼紫毛怪">
        <polygon points="14,15 10,6 19,12" fill="#e2e8f0" stroke="#3b0764" strokeWidth="2" />
        <polygon points="34,15 38,6 29,12" fill="#e2e8f0" stroke="#3b0764" strokeWidth="2" />
        <circle cx="24" cy="27" r="14" fill="#9333ea" stroke="#3b0764" strokeWidth="2.4" />
        <circle cx="24" cy="18" r="3" fill="#fef9c3" />
        <circle cx="24" cy="18" r="1.4" fill="#0f172a" />
        <circle cx="18" cy="24" r="3.2" fill="#fef9c3" />
        <circle cx="18" cy="24" r="1.5" fill="#0f172a" />
        <circle cx="30" cy="24" r="3.2" fill="#fef9c3" />
        <circle cx="30" cy="24" r="1.5" fill="#0f172a" />
        <rect x="17" y="31" width="14" height="5" rx="2" fill="#3b0764" />
        <path d="M23 34 Q26 40, 29 34" fill="#fb7185" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" className={className} aria-label="古木樹精">
      <path d="M13 13 L8 6 M35 13 L40 6" stroke="#7c4a2d" strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="8" cy="6" r="3" fill="#4ade80" />
      <circle cx="40" cy="6" r="3" fill="#4ade80" />
      <polygon points="13,12 35,12 38,40 10,40" fill="#7c4a2d" stroke="#3b2010" strokeWidth="2.4" strokeLinejoin="round" />
      <polygon points="16,24 22,22 20,27" fill="#fef08a" />
      <polygon points="32,24 26,22 28,27" fill="#fef08a" />
      <path d="M16 33 L20 31 L24 34 L28 31 L32 33" stroke="#2b170b" strokeWidth="2.6" fill="none" strokeLinejoin="round" />
    </svg>
  );
};
