import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { AbyssApiOverlay } from './components/AbyssApiOverlay';
import { SanctuaryArt } from './components/SanctuaryArt';
import { WalkingPets } from './components/WalkingPets';
import {
  generateAbyssAiReply,
  isAbyssAiConfigured,
  loadAbyssApiConfig,
  saveAbyssApiConfig,
  type AbyssApiConfig,
} from './engine/abyssAiClient';
import { generateHumanLocalClapback } from './engine/humanClapback';
import { playPop } from './utils/soundFx';

type UiTheme = 'abyss' | 'sanctuary';

const THEME_STORAGE_KEY = 'ya_yunyun_ui_theme_v1';

interface ActiveReply {
  id: string;
  content: string;
  target: string;
  theme: UiTheme;
  source: 'api' | 'local';
}

function loadTheme(): UiTheme {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return saved === 'sanctuary' ? 'sanctuary' : 'abyss';
  } catch {
    return 'abyss';
  }
}

export default function App() {
  const [theme, setTheme] = useState<UiTheme>(loadTheme);
  const [input, setInput] = useState('');
  const [reply, setReply] = useState<ActiveReply | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [apiConfig, setApiConfig] = useState<AbyssApiConfig>(loadAbyssApiConfig);
  const [apiOverlayOpen, setApiOverlayOpen] = useState(false);

  const recentAiRepliesRef = useRef<string[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore storage errors
    }
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'abyss' ? '#040405' : '#F4F4F7');
    }
  }, [theme]);

  // Secret keyboard shortcut Alt + K opens API configuration without adding UI buttons
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && (e.key === 'k' || e.key === 'K')) {
        e.preventDefault();
        setApiOverlayOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const fireClapbackForTheme = async (targetRaw: string, targetTheme: UiTheme) => {
    const trimmed = targetRaw.trim();
    if (!trimmed) return;

    // Cancel any in-flight AI request
    abortRef.current?.abort();
    setCopiedNotice(false);

    // White UI (Sanctuary): Always instant, ice-cold detached local human one-liner
    if (targetTheme === 'sanctuary') {
      setIsGenerating(false);
      const line = generateHumanLocalClapback(trimmed, 'sanctuary');
      setReply({
        id: `sanc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        content: line,
        target: trimmed,
        theme: 'sanctuary',
        source: 'local',
      });
      return;
    }

    // Black UI (Abyss): Route to user's live AI API (Cloudflare Worker or direct key), with sharp human local fallback
    if (isAbyssAiConfigured(apiConfig)) {
      const controller = new AbortController();
      abortRef.current = controller;
      setIsGenerating(true);

      try {
        const aiLine = await generateAbyssAiReply(
          trimmed,
          recentAiRepliesRef.current,
          apiConfig,
          controller.signal,
        );
        if (controller.signal.aborted) return;

        recentAiRepliesRef.current = [...recentAiRepliesRef.current, aiLine].slice(-5);
        setIsGenerating(false);
        setReply({
          id: `abyss-ai-${Date.now()}`,
          content: aiLine,
          target: trimmed,
          theme: 'abyss',
          source: 'api',
        });
        return;
      } catch (err) {
        if (controller.signal.aborted) return;
        console.warn('Abyss API fallback to local human voice:', err);
      } finally {
        if (abortRef.current === controller) {
          setIsGenerating(false);
        }
      }
    }

    const fallbackLine = generateHumanLocalClapback(trimmed, 'abyss');
    setReply({
      id: `abyss-local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      content: fallbackLine,
      target: trimmed,
      theme: 'abyss',
      source: 'local',
    });
  };

  const handleToggleTheme = () => {
    const next: UiTheme = theme === 'abyss' ? 'sanctuary' : 'abyss';
    setTheme(next);
    playPop(true, next === 'sanctuary' ? 680 : 390);

    // If user already has a sentence entered and a reply shown, switch the reply voice to match the new UI!
    const currentText = input.trim() || reply?.target || '';
    if (currentText && reply) {
      void fireClapbackForTheme(currentText, next);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void fireClapbackForTheme(input, theme);
    }
  };

  const handleCopyReply = async () => {
    if (!reply) return;
    try {
      await navigator.clipboard.writeText(reply.content);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = reply.content;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedNotice(true);
    if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopiedNotice(false), 1600);
  };

  const aiReady = isAbyssAiConfigured(apiConfig);

  return (
    <div className="abyss-root" data-theme={theme}>
      {/* Dynamic Dual-World Backdrop */}
      <AnimatePresence mode="wait">
        {theme === 'abyss' ? (
          <motion.div
            key="bg-abyss"
            className="abyss-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            aria-hidden="true"
          >
            <div
              className="abyss-art"
              style={{ backgroundImage: 'url("./art/abyss-skull.webp")' }}
            />
            <div className="abyss-vignette" />
            <div className="abyss-scanlines" />
          </motion.div>
        ) : (
          <motion.div
            key="bg-sanctuary"
            className="sanctuary-backdrop-motion"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            aria-hidden="true"
          >
            <SanctuaryArt />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Crisp Architectural Registration Frame & Crosshairs */}
      <div className="abyss-frame" aria-hidden="true">
        <span className="reg-cross reg-cross--tl" />
        <span className="reg-cross reg-cross--tc" />
        <span className="reg-cross reg-cross--tr" />
        <span className="reg-cross reg-cross--ml" />
        <span className="reg-cross reg-cross--bl" />
        <span className="reg-cross reg-cross--bc" />
        <span className="reg-cross reg-cross--br" />
      </div>

      {/* The ONLY UI Button: Minimal Corner Theme Switcher */}
      <button
        type="button"
        className="ui-switch-btn"
        onClick={handleToggleTheme}
        aria-label={theme === 'abyss' ? '切换到苍白圣域 UI' : '切换到极暗深渊 UI'}
        title={theme === 'abyss' ? '切换至：苍白圣域（高冷封喉）' : '切换至：极暗深渊（API 毒舌）'}
      >
        <span className="ui-switch-glyph" aria-hidden="true">
          {theme === 'abyss' ? '◑' : '◐'}
        </span>
        <span>切换 UI</span>
      </button>

      {/* Minimal Left Content Stage */}
      <main className="abyss-stage">
        <section className="abyss-left">
          <header className="abyss-header">
            <h1 className="abyss-title">反怼一切</h1>
            <p
              className="abyss-signature"
              onDoubleClick={() => setApiOverlayOpen(true)}
              title="双击或按 Alt+K 配置黑屏 API"
            >
              byYA_YUNYUN
            </p>
          </header>

          <div className="abyss-input-wrap">
            <textarea
              className="abyss-input"
              rows={2}
              value={input}
              maxLength={320}
              placeholder={
                theme === 'abyss' ? '输入原话，按回车……' : '写下来，按回车。'
              }
              aria-label="输入让你想反怼的原话，按回车生成"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>

          <div className="abyss-output-slot" aria-live="polite">
            <AnimatePresence mode="wait">
              {isGenerating ? (
                <motion.div
                  key="generating"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="abyss-reply abyss-reply--loading"
                >
                  <span className="abyss-reply-bar" aria-hidden="true" />
                  <p className="abyss-reply-text abyss-loading-pulse">正在组织狠话……</p>
                </motion.div>
              ) : (
                reply && (
                  <motion.div
                    key={reply.id}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                    className="abyss-reply"
                    onClick={() => void handleCopyReply()}
                    title="点击复制回怼文案 · 再按回车可换一条"
                  >
                    <span className="abyss-reply-bar" aria-hidden="true" />
                    <div className="abyss-reply-body">
                      <p className="abyss-reply-text">{reply.content}</p>
                      <span className={`abyss-reply-hint ${copiedNotice ? 'is-copied' : ''}`}>
                        {copiedNotice
                          ? '已复制'
                          : theme === 'abyss' && !aiReady
                            ? '点击复制 · 回车换一条 · Alt+K 接你的 API'
                            : '点击文字复制 · 回车换一条'}
                      </span>
                    </div>
                  </motion.div>
                )
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* Hidden Alt+K / Double-click Signature API Config Overlay */}
      <AbyssApiOverlay
        open={apiOverlayOpen}
        config={apiConfig}
        onSave={(next) => {
          setApiConfig(next);
          saveAbyssApiConfig(next);
        }}
        onClose={() => setApiOverlayOpen(false)}
      />

      {/* Persistent Walking Q-Version Phoebe & Big-Belly Derpy Nailong */}
      <WalkingPets visible />
    </div>
  );
}
