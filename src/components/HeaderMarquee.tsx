import { Bookmark, Cpu, Volume2, VolumeX, Zap } from 'lucide-react';
import { motion } from 'motion/react';

interface HeaderMarqueeProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  aiEnabled: boolean;
  onOpenAiSettings: () => void;
  vaultCount: number;
  onOpenVault: () => void;
}

const TICKER_ITEMS = [
  '⚡ 拒绝内耗，当场回怼',
  '🍵 林黛玉阴阳 · 职场太极 · 发疯创飞 · 逻辑拆台',
  '🎯 粘贴对方原话，一键生成 3 种角度精准反杀',
  '💥 别等深夜洗澡才想起怎么吵赢',
  '✨ CLAPBACK LAB · 你的随身满级嘴替',
];

export function HeaderMarquee({
  soundEnabled,
  onToggleSound,
  aiEnabled,
  onOpenAiSettings,
  vaultCount,
  onOpenVault,
}: HeaderMarqueeProps) {
  return (
    <>
      <div className="marquee-strip" aria-hidden="true">
        <div className="marquee-track">
          {[...TICKER_ITEMS, ...TICKER_ITEMS].map((item, idx) => (
            <span key={idx}>{item}</span>
          ))}
        </div>
      </div>

      <div className="app-shell" style={{ paddingBottom: 0 }}>
        <header className="top-header">
        <div className="brand-lockup">
          <motion.div
            className="brand-badge"
            whileHover={{ rotate: 10, scale: 1.08 }}
            whileTap={{ scale: 0.94 }}
          >
            <Zap size={28} strokeWidth={2.8} fill="#FF3B6B" color="#141414" />
          </motion.div>

          <div className="brand-title-wrap">
            <div className="brand-title-row">
              <h1 className="brand-title">嘴替反击实验室</h1>
              <span className="brand-pill">CLAPBACK LAB</span>
            </div>
            <p className="brand-subtitle">
              投喂那句让你血压飙升的话，立刻发射高能回怼弹药
            </p>
          </div>
        </div>

        <div className="header-actions">
          <button
            type="button"
            className={`neo-btn neo-btn--icon ${soundEnabled ? 'neo-btn--yellow' : ''}`}
            onClick={onToggleSound}
            title={soundEnabled ? '关闭交互音效' : '开启交互音效'}
            aria-label={soundEnabled ? '关闭交互音效' : '开启交互音效'}
          >
            {soundEnabled ? <Volume2 size={17} strokeWidth={2.5} /> : <VolumeX size={17} strokeWidth={2.5} />}
          </button>

          <button
            type="button"
            className={`neo-btn ${aiEnabled ? 'neo-btn--mint' : ''}`}
            onClick={onOpenAiSettings}
          >
            <Cpu size={16} strokeWidth={2.5} />
            <span>{aiEnabled ? 'AI 增强已开' : '引擎模式'}</span>
          </button>

          <button
            type="button"
            className="neo-btn neo-btn--dark"
            onClick={onOpenVault}
          >
            <Bookmark size={16} strokeWidth={2.5} />
            <span>弹药库</span>
            {vaultCount > 0 && <span className="badge-count">{vaultCount}</span>}
          </button>
        </div>
      </header>
      </div>
    </>
  );
}
