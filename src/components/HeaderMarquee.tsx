import { Bookmark, Cpu, Sparkles, Volume2, VolumeX } from 'lucide-react';
import { motion } from 'motion/react';
import { ChromeStar } from './Y2KDecor';

interface HeaderMarqueeProps {
  soundEnabled: boolean;
  onToggleSound: () => void;
  petsVisible: boolean;
  onTogglePets: () => void;
  aiEnabled: boolean;
  onOpenAiSettings: () => void;
  vaultCount: number;
  onOpenVault: () => void;
}

const TICKER_ITEMS = [
  '✦ YA_YUNYUN.GITHUB.IO ✦',
  '♡ 甜酷紫粉 · 液态银 Y2K 嘴替终端',
  '⚡ 粘贴对方原话，一键生成 3 种角度精准反杀',
  '✧ 保持可爱，绝不内耗 · 当场优雅创飞',
  '★ CLAPBACK_OS v2.0 · MADE FOR Ya_yunyun',
];

export function HeaderMarquee({
  soundEnabled,
  onToggleSound,
  petsVisible,
  onTogglePets,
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
        {/* Y2K Millennium Window Bar */}
        <div className="y2k-window-bar">
          <div className="y2k-win-dots" aria-hidden="true">
            <span className="y2k-dot" style={{ background: '#FF59B4', color: '#FF59B4' }} />
            <span className="y2k-dot" style={{ background: '#C084FC', color: '#C084FC' }} />
            <span className="y2k-dot" style={{ background: '#67E8F9', color: '#67E8F9' }} />
          </div>

          <div className="y2k-win-path">
            <span>♡</span>
            <span>Ya_yunyun // CLAPBACK_OS.EXE</span>
          </div>

          <div className="y2k-win-status">
            <span className="status-pulse" />
            <span>ONLINE · Y2K</span>
          </div>
        </div>

        {/* Frosted Glass Brand Header */}
        <header className="top-header-glass">
          <div className="brand-lockup">
            <motion.div
              className="brand-orb"
              whileHover={{ rotate: 18, scale: 1.07 }}
              whileTap={{ scale: 0.94 }}
            >
              <ChromeStar size={32} />
            </motion.div>

            <div className="brand-title-wrap">
              <div className="brand-title-row">
                <h1 className="brand-title">嘴替反击实验室</h1>
                <span className="brand-signature-pill">✦ by Ya_yunyun</span>
              </div>
              <p className="brand-subtitle">
                投喂那句让你血压飙升的话，甜酷满级嘴替立刻替你反杀 ✨
              </p>
            </div>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className={`y2k-btn ${petsVisible ? 'y2k-btn--pink' : ''}`}
              onClick={onTogglePets}
              title={petsVisible ? '隐藏底部菲比和奶龙' : '召唤底部菲比和奶龙'}
            >
              <Sparkles size={14} strokeWidth={2.4} />
              <span>{petsVisible ? '菲比&奶龙' : '召唤桌宠'}</span>
            </button>

            <button
              type="button"
              className={`y2k-btn y2k-btn--icon ${soundEnabled ? 'y2k-btn--cyan' : ''}`}
              onClick={onToggleSound}
              title={soundEnabled ? '关闭交互音效' : '开启交互音效'}
              aria-label={soundEnabled ? '关闭交互音效' : '开启交互音效'}
            >
              {soundEnabled ? (
                <Volume2 size={17} strokeWidth={2.3} />
              ) : (
                <VolumeX size={17} strokeWidth={2.3} />
              )}
            </button>

            <button
              type="button"
              className={`y2k-btn ${aiEnabled ? 'y2k-btn--cyan' : ''}`}
              onClick={onOpenAiSettings}
            >
              <Cpu size={15} strokeWidth={2.3} />
              <span>{aiEnabled ? 'AI 增强已开' : '引擎模式'}</span>
            </button>

            <button
              type="button"
              className="y2k-btn y2k-btn--chrome"
              onClick={onOpenVault}
            >
              <Bookmark size={15} strokeWidth={2.5} />
              <span>弹药库</span>
              {vaultCount > 0 && <span className="badge-count">{vaultCount}</span>}
            </button>
          </div>
        </header>
      </div>
    </>
  );
}
