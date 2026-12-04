import { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  Image as ImageIcon,
  Lightbulb,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { FIREPOWER_META, IDLE_STICKER_QUOTES, PERSONA_MAP } from '../engine/personas';
import type { ClapbackResult, ClapbackVariant } from '../types';
import { ChromeStar, Y2KOrbitalEmblem } from './Y2KDecor';

interface ResultStageProps {
  result: ClapbackResult | null;
  isLoading: boolean;
  errorMessage: string | null;
  activeVariantIdx: number;
  onSelectVariant: (idx: number) => void;
  onReroll: () => void;
  onCopy: (text: string) => void;
  onToggleFavorite: (variant: ClapbackVariant) => void;
  isVariantSaved: (content: string) => boolean;
  onOpenShareCard: (variant: ClapbackVariant) => void;
  onTryRandomPreset: () => void;
}

export function ResultStage({
  result,
  isLoading,
  errorMessage,
  activeVariantIdx,
  onSelectVariant,
  onReroll,
  onCopy,
  onToggleFavorite,
  isVariantSaved,
  onOpenShareCard,
  onTryRandomPreset,
}: ResultStageProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [idleQuoteIdx, setIdleQuoteIdx] = useState(0);
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    if (result) return;
    const timer = window.setInterval(() => {
      setIdleQuoteIdx((prev) => (prev + 1) % IDLE_STICKER_QUOTES.length);
    }, 4200);
    return () => window.clearInterval(timer);
  }, [result]);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [result?.id, activeVariantIdx]);

  const handleCopyClick = (variant: ClapbackVariant) => {
    onCopy(variant.content);
    setCopiedId(variant.id);
    window.setTimeout(() => {
      setCopiedId((cur) => (cur === variant.id ? null : cur));
    }, 1800);
  };

  const handleSpeakToggle = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = 1.06;
    utter.pitch = 1.06;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  if (isLoading) {
    return (
      <section className="glass-card result-stage-card" aria-live="polite">
        <div className="loading-stage">
          <motion.div
            className="spin-zap"
            animate={{ rotate: [0, 90, 180, 270, 360], scale: [1, 1.12, 1] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <ChromeStar size={40} />
          </motion.div>
          <h3 className="idle-title-chrome" style={{ margin: 0, fontSize: 20 }}>
            正在扫描逻辑漏洞 · 装填高能嘴替...
          </h3>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 500 }}>
            Ya_yunyun 终端正在调配 3 套不同角度的反击方案 ✨
          </p>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="glass-card result-stage-card">
        <div className="idle-stage">
          <Y2KOrbitalEmblem />

          <div>
            <h2 className="idle-title-chrome">Ya_yunyun 反击靶场 · 待命中</h2>
            <p
              style={{
                margin: 0,
                fontSize: 13.5,
                color: 'var(--ink-muted)',
                fontWeight: 500,
                maxWidth: 400,
                lineHeight: 1.65,
              }}
            >
              在左侧粘贴一句让你无语的话，挑好人格和火力，按下「开怼」即刻生成 3 条针锋相对的甜酷回击！
            </p>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={idleQuoteIdx}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28 }}
              className="idle-quote-sticker"
            >
              {IDLE_STICKER_QUOTES[idleQuoteIdx]}
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            className="y2k-btn y2k-btn--pink"
            onClick={onTryRandomPreset}
            style={{ marginTop: 4, padding: '11px 20px' }}
          >
            <Sparkles size={15} strokeWidth={2.5} />
            <span>先随机试一发名场面</span>
          </button>
        </div>
      </section>
    );
  }

  const persona = PERSONA_MAP[result.personaId];
  const fpMeta = FIREPOWER_META[result.firepower];
  const variant = result.variants[activeVariantIdx] ?? result.variants[0];
  const saved = isVariantSaved(variant.content);
  const isCopied = copiedId === variant.id;

  return (
    <section className="glass-card result-stage-card" aria-live="polite">
      {errorMessage && (
        <div
          style={{
            marginBottom: 12,
            padding: '10px 14px',
            borderRadius: 14,
            border: '1px solid rgba(255, 89, 180, 0.55)',
            background: 'rgba(255, 46, 147, 0.16)',
            color: '#FBCFE8',
            fontSize: 12.5,
            fontWeight: 600,
          }}
        >
          ⚠️ {errorMessage}（已自动降级使用本地鬼才引擎生成）
        </div>
      )}

      {/* Target Echo Strip */}
      <div className="target-echo-bar">
        <p className="target-echo-text">
          <strong style={{ color: '#FBCFE8' }}>靶子原话：</strong>「{result.targetText}」
        </p>
        <span className="scene-badge">{result.sceneLabel}</span>
      </div>

      {/* 3 Tactic Variant Switcher */}
      <div className="variant-tabs" role="tablist" aria-label="切换反击角度">
        {result.variants.map((v, idx) => (
          <button
            key={v.id}
            type="button"
            role="tab"
            aria-selected={idx === activeVariantIdx}
            className={`variant-tab ${idx === activeVariantIdx ? 'is-active' : ''}`}
            onClick={() => onSelectVariant(idx)}
          >
            <span>{v.tacticEmoji}</span>
            <span>{v.tacticLabel}</span>
          </button>
        ))}

        <span
          style={{
            marginLeft: 'auto',
            fontSize: 11.5,
            fontWeight: 700,
            color: 'var(--ink-subtle)',
          }}
        >
          {result.source === 'ai' ? '✨ AI 引擎' : '✦ 本地鬼才'} · {fpMeta.shortLabel}
        </span>
      </div>

      {/* Main Clapback Holo Card */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${result.id}-${variant.id}`}
          initial={{ opacity: 0, y: 12, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 360, damping: 28 }}
          className="clapback-poster"
          style={{
            background: `linear-gradient(145deg, ${persona.accentBg}, rgba(23, 12, 44, 0.92))`,
            borderColor: `${persona.accentColor}80`,
          }}
        >
          <div className="poster-header">
            <span
              className="persona-ribbon"
              style={{
                background: `linear-gradient(135deg, ${persona.accentColor}40, rgba(15, 7, 32, 0.72))`,
                color: persona.accentText,
                borderColor: `${persona.accentColor}99`,
              }}
            >
              <span>{persona.emoji}</span>
              <span>
                {persona.name} · {variant.tacticLabel}
              </span>
            </span>

            <span className="stamp-seal">✦ {persona.stampText}</span>
          </div>

          <p className="clapback-body-text">{variant.content}</p>

          <div className="delivery-tip-box">
            <Lightbulb size={15} strokeWidth={2.3} style={{ flexShrink: 0, color: '#F9A8D4' }} />
            <span>{variant.deliveryTip}</span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Battle Metrics */}
      <div className="metrics-row">
        {[
          {
            label: '💥 杀伤力',
            value: variant.metrics.damage,
            color: '#FF59B4',
            grad: 'linear-gradient(90deg, #FF59B4, #F43F5E)',
          },
          {
            label: '🎀 阴阳度',
            value: variant.metrics.sarcasm,
            color: '#C084FC',
            grad: 'linear-gradient(90deg, #C084FC, #818CF8)',
          },
          {
            label: '✨ 体面值',
            value: variant.metrics.elegance,
            color: '#67E8F9',
            grad: 'linear-gradient(90deg, #67E8F9, #34D399)',
          },
        ].map((m) => (
          <div key={m.label} className="metric-box">
            <div className="metric-head">
              <span className="metric-label">{m.label}</span>
              <span className="metric-val" style={{ color: m.color }}>
                {m.value}
              </span>
            </div>
            <div className="metric-track">
              <motion.div
                className="metric-fill"
                initial={{ width: 0 }}
                animate={{ width: `${m.value}%` }}
                transition={{ duration: 0.45, ease: 'easeOut' }}
                style={{ background: m.grad, boxShadow: `0 0 10px ${m.color}99` }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Action Toolbar */}
      <div className="result-actions">
        <button
          type="button"
          className={`y2k-btn ${isCopied ? 'y2k-btn--cyan' : 'y2k-btn--pink'}`}
          onClick={() => handleCopyClick(variant)}
        >
          {isCopied ? <Check size={15} strokeWidth={2.8} /> : <Copy size={15} strokeWidth={2.3} />}
          <span>{isCopied ? '已复制，快去发！' : '一键复制'}</span>
        </button>

        <button type="button" className="y2k-btn" onClick={onReroll}>
          <RefreshCw size={14} strokeWidth={2.4} />
          <span>再换三发</span>
        </button>

        <button
          type="button"
          className={`y2k-btn ${saved ? 'y2k-btn--pink' : ''}`}
          onClick={() => onToggleFavorite(variant)}
          title={saved ? '移出弹药库' : '收藏到弹药库'}
        >
          <Bookmark size={14} strokeWidth={2.4} fill={saved ? 'currentColor' : 'none'} />
          <span>{saved ? '已收藏' : '收藏'}</span>
        </button>

        <button
          type="button"
          className={`y2k-btn y2k-btn--icon ${isSpeaking ? 'y2k-btn--cyan' : ''}`}
          onClick={() => handleSpeakToggle(variant.content)}
          title={isSpeaking ? '停止朗读' : '听听回怼语气'}
          aria-label={isSpeaking ? '停止朗读' : '听听回怼语气'}
        >
          {isSpeaking ? <VolumeX size={15} strokeWidth={2.3} /> : <Volume2 size={15} strokeWidth={2.3} />}
        </button>

        <button
          type="button"
          className="y2k-btn y2k-btn--chrome"
          onClick={() => onOpenShareCard(variant)}
        >
          <ImageIcon size={15} strokeWidth={2.4} />
          <span>拍立得海报</span>
        </button>
      </div>
    </section>
  );
}
