import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { AbyssApiOverlay } from './components/AbyssApiOverlay';
import { SanctuaryArt } from './components/SanctuaryArt';
import { WalkingPets } from './components/WalkingPets';
import {
  generateDualAiReply,
  isAbyssAiConfigured,
  loadAbyssApiConfig,
  saveAbyssApiConfig,
  type AbyssApiConfig,
  type PersonaTheme,
} from './engine/abyssAiClient';
import { generateHumanLocalClapback } from './engine/humanClapback';
import { playModeShift } from './utils/soundFx';

type UiTheme = PersonaTheme;

const THEME_STORAGE_KEY = 'ya_yunyun_ui_theme_v1';

interface ActiveReply {
  id: string;
  content: string;
  target: string;
  theme: UiTheme;
  source: 'api' | 'local';
}

interface ModeShockwave {
  id: number;
  cx: number;
  cy: number;
  radius: number;
  toViolent: boolean;
  fallbackCurtain: boolean;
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
  const [streamText, setStreamText] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);
  const [apiConfig, setApiConfig] = useState<AbyssApiConfig>(loadAbyssApiConfig);
  const [apiOverlayOpen, setApiOverlayOpen] = useState(false);
  const [shockwave, setShockwave] = useState<ModeShockwave | null>(null);
  const [titleKick, setTitleKick] = useState<'violent' | 'calm' | null>(null);

  const switchBtnRef = useRef<HTMLButtonElement | null>(null);
  const activeTransitionRef = useRef<{ skipTransition: () => void } | null>(null);
  const shockwaveTimerRef = useRef<number | null>(null);
  const titleKickTimerRef = useRef<number | null>(null);
  const recentAiRepliesRef = useRef<Record<UiTheme, string[]>>({
    abyss: [],
    sanctuary: [],
  });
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

  useEffect(() => {
    return () => {
      if (shockwaveTimerRef.current) window.clearTimeout(shockwaveTimerRef.current);
      if (titleKickTimerRef.current) window.clearTimeout(titleKickTimerRef.current);
      if (copyTimerRef.current) window.clearTimeout(copyTimerRef.current);
      activeTransitionRef.current?.skipTransition();
      document.documentElement.classList.remove('is-theme-switching', 'vt-to-sanctuary');
    };
  }, []);

  const fireClapbackForTheme = async (targetRaw: string, targetTheme: UiTheme) => {
    const trimmed = targetRaw.trim();
    if (!trimmed) return;

    // Cancel any in-flight AI request
    abortRef.current?.abort();
    setCopiedNotice(false);

    // Both Abyss (dark / 暴力模式) and Sanctuary (white / 苍白圣域) call the live DeepSeek Worker
    // with their own persona, seamlessly falling back to the matching 50-100 char local voice if offline.
    if (isAbyssAiConfigured(apiConfig)) {
      const controller = new AbortController();
      abortRef.current = controller;
      setIsGenerating(true);
      setStreamText('');

      try {
        const streamId = `${targetTheme}-ai-${Date.now()}`;
        // 本地打字机：即使网络把整段一次吐回来（部分手机浏览器会缓冲流），也逐字显示。
        let revealed = 0;
        let wanted = '';
        let ticker: number | null = null;
        const paint = (text: string) => {
          setStreamText(text);
          setReply({
            id: streamId,
            content: text,
            target: trimmed,
            theme: targetTheme,
            source: 'api',
          });
        };
        const tick = () => {
          if (controller.signal.aborted) {
            if (ticker !== null) window.clearInterval(ticker);
            ticker = null;
            return;
          }
          const remaining = wanted.length - revealed;
          if (remaining <= 0) {
            if (ticker !== null) window.clearInterval(ticker);
            ticker = null;
            return;
          }
          revealed = Math.min(wanted.length, revealed + Math.max(2, Math.ceil(remaining / 10)));
          paint(wanted.slice(0, revealed));
        };
        const push = (full: string) => {
          if (full.length <= revealed) return;
          wanted = full;
          if (ticker === null) ticker = window.setInterval(tick, 16);
        };
        const drain = () =>
          new Promise<void>((resolve) => {
            const started = Date.now();
            const check = () => {
              if (revealed >= wanted.length || controller.signal.aborted || Date.now() - started > 2500) {
                resolve();
              } else {
                window.setTimeout(check, 24);
              }
            };
            check();
          });

        const aiLine = await generateDualAiReply(
          trimmed,
          targetTheme,
          recentAiRepliesRef.current[targetTheme],
          apiConfig,
          controller.signal,
          push,
        );
        if (controller.signal.aborted) return;
        push(aiLine);
        await drain();
        if (ticker !== null) {
          window.clearInterval(ticker);
          ticker = null;
        }
        if (controller.signal.aborted) return;

        recentAiRepliesRef.current[targetTheme] = [
          ...recentAiRepliesRef.current[targetTheme],
          aiLine,
        ].slice(-5);
        setIsGenerating(false);
        setReply({
          id: streamId,
          content: aiLine,
          target: trimmed,
          theme: targetTheme,
          source: 'api',
        });
        return;
      } catch (err) {
        if (controller.signal.aborted) return;
        console.warn(`${targetTheme} API fallback to local human voice:`, err);
      } finally {
        if (abortRef.current === controller) {
          setIsGenerating(false);
          setStreamText('');
        }
      }
    }

    const fallbackLine = generateHumanLocalClapback(trimmed, targetTheme);
    setReply({
      id: `${targetTheme}-local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      content: fallbackLine,
      target: trimmed,
      theme: targetTheme,
      source: 'local',
    });
  };

  const triggerVisualWave = (
    cx: number,
    cy: number,
    radius: number,
    toViolent: boolean,
    fallbackCurtain: boolean,
  ) => {
    const waveId = Date.now() + Math.random();
    setShockwave({ id: waveId, cx, cy, radius, toViolent, fallbackCurtain });
    if (shockwaveTimerRef.current) window.clearTimeout(shockwaveTimerRef.current);
    shockwaveTimerRef.current = window.setTimeout(() => {
      setShockwave((prev) => (prev && prev.id === waveId ? null : prev));
    }, 620);

    setTitleKick(toViolent ? 'violent' : 'calm');
    if (titleKickTimerRef.current) window.clearTimeout(titleKickTimerRef.current);
    titleKickTimerRef.current = window.setTimeout(() => setTitleKick(null), 320);
  };

  const handleToggleTheme = (e: React.MouseEvent<HTMLButtonElement>) => {
    const next: UiTheme = theme === 'abyss' ? 'sanctuary' : 'abyss';
    const toViolent = next === 'abyss';
    playModeShift(true, toViolent);

    const btnRect = switchBtnRef.current?.getBoundingClientRect();
    const cx =
      e.clientX > 0 && e.clientY > 0
        ? e.clientX
        : btnRect
          ? btnRect.left + btnRect.width / 2
          : window.innerWidth - 72;
    const cy =
      e.clientX > 0 && e.clientY > 0
        ? e.clientY
        : btnRect
          ? btnRect.top + btnRect.height / 2
          : 54;

    const maxRadius = Math.hypot(
      Math.max(cx, window.innerWidth - cx),
      Math.max(cy, window.innerHeight - cy),
    );

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const maybeRegenerateReply = () => {
      const currentText = input.trim() || reply?.target || '';
      if (currentText && reply) {
        void fireClapbackForTheme(currentText, next);
      }
    };

    if (prefersReducedMotion) {
      setTheme(next);
      maybeRegenerateReply();
      return;
    }

    if (typeof document.startViewTransition === 'function') {
      // Interrupt any mid-flight transition cleanly so rapid toggles never jam
      activeTransitionRef.current?.skipTransition();
      const rootEl = document.documentElement;
      rootEl.classList.add('is-theme-switching');
      if (toViolent) {
        rootEl.classList.remove('vt-to-sanctuary');
      } else {
        rootEl.classList.add('vt-to-sanctuary');
      }

      const transition = document.startViewTransition(() => {
        flushSync(() => {
          setTheme(next);
        });
      });

      activeTransitionRef.current = transition;

      transition.ready
        .then(() => {
          const clipStart = `circle(0px at ${cx}px ${cy}px)`;
          const clipEnd = `circle(${maxRadius}px at ${cx}px ${cy}px)`;

          if (toViolent) {
            // Entering 暴力模式: pitch-black abyss erupts outward from the button
            rootEl.animate(
              { clipPath: [clipStart, clipEnd] },
              {
                duration: 520,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-new(root)',
              },
            );
          } else {
            // Exiting 暴力模式: dark abyss retracts cleanly back into the button
            rootEl.animate(
              { clipPath: [clipEnd, clipStart] },
              {
                duration: 440,
                easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
                pseudoElement: '::view-transition-old(root)',
              },
            );
          }

          triggerVisualWave(cx, cy, maxRadius, toViolent, false);
        })
        .catch(() => {
          // Skipped or aborted mid-flight — ignore cleanly
        });

      transition.finished
        .finally(() => {
          if (activeTransitionRef.current === transition) {
            activeTransitionRef.current = null;
            rootEl.classList.remove('is-theme-switching', 'vt-to-sanctuary');
          }
        })
        .catch(() => {});

      maybeRegenerateReply();
      return;
    }

    // Fallback animation for browsers without View Transitions API
    const rootEl = document.documentElement;
    rootEl.classList.add('is-theme-switching');
    setTheme(next);
    requestAnimationFrame(() => {
      rootEl.classList.remove('is-theme-switching');
    });
    triggerVisualWave(cx, cy, maxRadius, toViolent, true);
    maybeRegenerateReply();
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
  const isViolent = theme === 'abyss';

  return (
    <MotionConfig reducedMotion="user">
      <div className="abyss-root" data-theme={theme}>
        {/* Synchronous Dual-World Backdrop (clean 1-frame capture for View Transitions) */}
        {isViolent ? (
          <div className="abyss-backdrop" aria-hidden="true">
            <div
              className="abyss-art"
              style={{ backgroundImage: 'url("./art/abyss-skull.webp")' }}
            />
            <div className="abyss-vignette" />
            <div className="abyss-scanlines" />
          </div>
        ) : (
          <div className="sanctuary-backdrop-motion" aria-hidden="true">
            <SanctuaryArt />
          </div>
        )}

        {/* Synchronized Radial Shockwave Ring & Edge Flash Layer */}
        {shockwave && (
          <div className="mode-fx-layer" aria-hidden="true">
            {shockwave.fallbackCurtain && (
              <motion.div
                key={`curtain-${shockwave.id}`}
                className={`mode-fallback-curtain ${
                  shockwave.toViolent ? 'is-violent' : 'is-calm'
                }`}
                initial={{
                  clipPath: `circle(0px at ${shockwave.cx}px ${shockwave.cy}px)`,
                  opacity: 0.9,
                }}
                animate={{
                  clipPath: `circle(${shockwave.radius}px at ${shockwave.cx}px ${shockwave.cy}px)`,
                  opacity: 0,
                }}
                transition={{ duration: 0.48, ease: [0.22, 1, 0.36, 1] }}
              />
            )}

            <motion.div
              key={`ring-${shockwave.id}`}
              className={`mode-shockwave-ring ${
                shockwave.toViolent ? 'is-violent' : 'is-calm'
              }`}
              style={{
                left: shockwave.cx,
                top: shockwave.cy,
                width: shockwave.radius * 2,
                height: shockwave.radius * 2,
                marginLeft: -shockwave.radius,
                marginTop: -shockwave.radius,
              }}
              initial={{
                scale: shockwave.toViolent ? 0.01 : 0.96,
                opacity: 0.95,
              }}
              animate={{
                scale: shockwave.toViolent ? 0.96 : 0.01,
                opacity: 0,
              }}
              transition={{
                duration: shockwave.toViolent ? 0.54 : 0.44,
                ease: [0.22, 1, 0.36, 1],
              }}
            />

            <motion.div
              key={`flash-${shockwave.id}`}
              className={`mode-edge-flash ${shockwave.toViolent ? 'is-violent' : 'is-calm'}`}
              initial={{ opacity: 0.72 }}
              animate={{ opacity: 0 }}
              transition={{ duration: 0.38, ease: 'easeOut' }}
            />
          </div>
        )}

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

        {/* The ONLY UI Button: Tactical 暴力模式 Toggle Switch */}
        <button
          ref={switchBtnRef}
          type="button"
          role="switch"
          aria-checked={isViolent}
          className={`ui-switch-btn ${isViolent ? 'is-violent' : ''}`}
          onClick={handleToggleTheme}
          aria-label={isViolent ? '关闭暴力模式，返回苍白圣域' : '开启暴力模式，进入极暗深渊'}
          title={
            isViolent
              ? '暴力模式：已开启（点击切回苍白圣域）'
              : '暴力模式：已关闭（点击开启极暗深渊）'
          }
        >
          <span className="violent-led" aria-hidden="true" />
          <span className="violent-label">暴力模式</span>
          <span className="violent-track" aria-hidden="true">
            <motion.span
              className="violent-thumb"
              layout
              transition={{ type: 'spring', duration: 0.3, bounce: 0 }}
            />
          </span>
        </button>

        {/* Minimal Left Content Stage */}
        <main className="abyss-stage">
          <section className="abyss-left">
            <header className="abyss-header">
              <h1
                className={`abyss-title ${
                  titleKick === 'violent'
                    ? 'is-violent-kick'
                    : titleKick === 'calm'
                      ? 'is-calm-kick'
                      : ''
                }`}
              >
                反怼一切
              </h1>
              <p
                className="abyss-signature"
                onDoubleClick={() => setApiOverlayOpen(true)}
                onClick={() => setApiOverlayOpen(true)}
                title="点一下或按 Alt+K 配置双屏 AI 接口"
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
                placeholder={isViolent ? '输入原话，按回车……' : '写下来，按回车。'}
                aria-label="输入让你想反怼的原话，按回车生成"
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
              />
            </div>

            <div className="abyss-output-slot" aria-live="polite">
              <AnimatePresence mode="wait" initial={false}>
                {isGenerating && !streamText ? (
                  <motion.div
                    key="generating"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.15, ease: 'easeOut' }}
                    className="abyss-reply abyss-reply--loading"
                  >
                    <span className="abyss-reply-bar" aria-hidden="true" />
                    <p className="abyss-reply-text abyss-loading-pulse">
                      {isViolent ? '正在组织狠话……' : '正在组织体面回击……'}
                    </p>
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
                            : !aiReady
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
    </MotionConfig>
  );
}
