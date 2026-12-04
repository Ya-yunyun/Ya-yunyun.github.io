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
    // Stop speech synthesis whenever variant or result changes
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
    utter.pitch = 1.05;
    utter.onend = () => setIsSpeaking(false);
    utter.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utter);
  };

  if (isLoading) {
    return (
      <section className="neo-card result-stage-card" aria-live="polite">
        <div className="loading-stage">
          <motion.div
            className="spin-zap"
            animate={{ rotate: [0, -12, 12, -8, 0], scale: [1, 1.12, 1] }}
            transition={{ duration: 0.7, repeat: Infinity }}
          >
            ⚡
          </motion.div>
          <h3 style={{ margin: 0, fontSize: 20, fontWeight: 900 }}>
            正在扫描逻辑漏洞、装填高能嘴替...
          </h3>
          <p style={{ margin: 0, fontSize: 13.5, color: 'var(--ink-muted)', fontWeight: 600 }}>
            正在为您调配 3 套不同角度的反击方案
          </p>
        </div>
      </section>
    );
  }

  if (!result) {
    return (
      <section className="neo-card result-stage-card">
        <div className="idle-stage">
          <div className="idle-radar-ring" aria-hidden="true">
            🎯
          </div>

          <div>
            <h2 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 900 }}>
              嘴替发射靶场 · 待命中
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: 14,
                color: 'var(--ink-muted)',
                fontWeight: 600,
                maxWidth: 390,
                lineHeight: 1.6,
              }}
            >
              在左侧粘贴一句让你无语的话，选好流派与火力，按下「开怼」即刻生成 3 条针锋相对的回击！
            </p>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={idleQuoteIdx}
              initial={{ opacity: 0, y: 10, rotate: -2 }}
              animate={{ opacity: 1, y: 0, rotate: -1 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.28 }}
              className="idle-quote-sticker"
            >
              {IDLE_STICKER_QUOTES[idleQuoteIdx]}
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            className="neo-btn neo-btn--yellow"
            onClick={onTryRandomPreset}
            style={{ marginTop: 4 }}
          >
            <Sparkles size={16} strokeWidth={2.5} />
            <span>先随机试一发经典名场面</span>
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
    <section className="neo-card result-stage-card" aria-live="polite">
      {errorMessage && (
        <div
          style={{
            marginBottom: 12,
            padding: '10px 13px',
            borderRadius: 12,
            border: '2px solid var(--ink)',
            background: '#FFE4E6',
            color: '#9F1239',
            fontSize: 12.5,
            fontWeight: 700,
          }}
        >
          ⚠️ {errorMessage}（已自动降级使用本地鬼才引擎生成）
        </div>
      )}

      {/* Target Echo Strip */}
      <div className="target-echo-bar">
        <p className="target-echo-text">
          <strong style={{ color: 'var(--ink)' }}>靶子原话：</strong>「{result.targetText}」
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
            fontWeight: 800,
            color: 'var(--ink-subtle)',
          }}
        >
          {result.source === 'ai' ? '✨ AI 引擎' : '⚡ 本地鬼才引擎'} · {fpMeta.shortLabel}
        </span>
      </div>

      {/* Main Clapback Poster */}
      <AnimatePresence mode="wait">
        <motion.div
          key={`${result.id}-${variant.id}`}
          initial={{ opacity: 0, y: 14, scale: 0.97, rotate: -0.6 }}
          animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
          exit={{ opacity: 0, y: -10, scale: 0.98 }}
          transition={{ type: 'spring', stiffness: 360, damping: 26 }}
          className="clapback-poster"
          style={{ backgroundColor: persona.accentBg }}
        >
          <div className="poster-header">
            <span
              className="persona-ribbon"
              style={{
                backgroundColor: persona.accentColor,
                color: persona.id === 'cold' ? '#FFE135' : '#FFFFFF',
              }}
            >
              <span>{persona.emoji}</span>
              <span>
                {persona.name} · {variant.tacticLabel}
              </span>
            </span>

            <span className="stamp-seal">{persona.stampText}</span>
          </div>

          <p className="clapback-body-text">{variant.content}</p>

          <div className="delivery-tip-box">
            <Lightbulb size={15} strokeWidth={2.5} style={{ flexShrink: 0, color: '#D97706' }} />
            <span>{variant.deliveryTip}</span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Battle Metrics */}
      <div className="metrics-row">
        {[
          { label: '💥 杀伤力', value: variant.metrics.damage, color: '#FF3B6B' },
          { label: '🍵 阴阳度', value: variant.metrics.sarcasm, color: '#7C3AED' },
          { label: '🎩 体面值', value: variant.metrics.elegance, color: '#00C896' },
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
                style={{ backgroundColor: m.color }}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Action Toolbar */}
      <div className="result-actions">
        <button
          type="button"
          className={`neo-btn ${isCopied ? 'neo-btn--mint' : 'neo-btn--yellow'}`}
          onClick={() => handleCopyClick(variant)}
        >
          {isCopied ? <Check size={16} strokeWidth={3} /> : <Copy size={16} strokeWidth={2.5} />}
          <span>{isCopied ? '已复制，快去发！' : '一键复制'}</span>
        </button>

        <button
          type="button"
          className="neo-btn"
          onClick={onReroll}
        >
          <RefreshCw size={15} strokeWidth={2.6} />
          <span>再换三发</span>
        </button>

        <button
          type="button"
          className={`neo-btn ${saved ? 'neo-btn--coral' : ''}`}
          onClick={() => onToggleFavorite(variant)}
          title={saved ? '移出弹药库' : '收藏到弹药库'}
        >
          <Bookmark size={15} strokeWidth={2.5} fill={saved ? 'currentColor' : 'none'} />
          <span>{saved ? '已收藏' : '收藏'}</span>
        </button>

        <button
          type="button"
          className={`neo-btn neo-btn--icon ${isSpeaking ? 'neo-btn--mint' : ''}`}
          onClick={() => handleSpeakToggle(variant.content)}
          title={isSpeaking ? '停止朗读' : '听听回怼语气'}
          aria-label={isSpeaking ? '停止朗读' : '听听回怼语气'}
        >
          {isSpeaking ? <VolumeX size={16} strokeWidth={2.5} /> : <Volume2 size={16} strokeWidth={2.5} />}
        </button>

        <button
          type="button"
          className="neo-btn neo-btn--dark"
          onClick={() => onOpenShareCard(variant)}
        >
          <ImageIcon size={15} strokeWidth={2.5} />
          <span>生成卡片图</span>
        </button>
      </div>
    </section>
  );
}
