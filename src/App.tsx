import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { SanctuaryArt } from './components/SanctuaryArt';
import { WalkingPets } from './components/WalkingPets';
import { analyzeTargetText, generateLocalClapback } from './engine/localClapback';
import type { FirepowerLevel, PersonaId, SceneType } from './types';
import { playPop } from './utils/soundFx';

type UiTheme = 'abyss' | 'sanctuary';

const THEME_STORAGE_KEY = 'ya_yunyun_ui_theme_v1';

const SCENE_PERSONA_POOL: Record<SceneType, PersonaId[]> = {
  workplace_pie: ['corporate', 'cold', 'debater', 'standup'],
  family_nag: ['daiyu', 'cold', 'debater', 'standup'],
  moral_kidnap: ['debater', 'cold', 'daiyu', 'unhinged'],
  nitpick_troll: ['standup', 'cold', 'debater', 'unhinged'],
  client_absurd: ['unhinged', 'corporate', 'cold', 'standup'],
  excuse_ghosting: ['cold', 'daiyu', 'debater', 'standup'],
  mansplain_preach: ['debater', 'cold', 'standup', 'daiyu'],
  humblebrag: ['daiyu', 'standup', 'cold', 'debater'],
  body_shame: ['cold', 'daiyu', 'debater', 'unhinged'],
  lazy_pass: ['corporate', 'debater', 'cold', 'standup'],
  general: ['cold', 'debater', 'standup', 'daiyu', 'unhinged'],
};

interface ActiveReply {
  id: string;
  content: string;
  target: string;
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
  const [copiedNotice, setCopiedNotice] = useState(false);
  const cycleIdxRef = useRef(0);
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

  const handleToggleTheme = () => {
    const next: UiTheme = theme === 'abyss' ? 'sanctuary' : 'abyss';
    setTheme(next);
    playPop(true, next === 'sanctuary' ? 680 : 390);
  };

  const fireClapback = () => {
    const trimmed = input.trim();
    if (!trimmed) return;

    const analysis = analyzeTargetText(trimmed);
    const pool = SCENE_PERSONA_POOL[analysis.scene] ?? SCENE_PERSONA_POOL.general;
    const personaId = pool[cycleIdxRef.current % pool.length];
    const firepower: FirepowerLevel = cycleIdxRef.current % 2 === 0 ? 4 : 3;
    cycleIdxRef.current += 1;

    const generated = generateLocalClapback(trimmed, personaId, firepower);
    const first = generated.variants[0];
    if (!first) return;

    setCopiedNotice(false);
    setReply({
      id: `${generated.id}-${first.id}`,
      content: first.content,
      target: trimmed,
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      fireClapback();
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
        title={theme === 'abyss' ? '切换至：苍白圣域 · 银翼星仪' : '切换至：极暗深渊 · 血蚀骸骨'}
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
            <p className="abyss-signature">byYA_YUNYUN</p>
          </header>

          <div className="abyss-input-wrap">
            <textarea
              className="abyss-input"
              rows={2}
              value={input}
              maxLength={320}
              placeholder="输入原话，按回车……"
              aria-label="输入让你想反怼的原话，按回车生成"
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
            />
          </div>

          <div className="abyss-output-slot" aria-live="polite">
            <AnimatePresence mode="wait">
              {reply && (
                <motion.div
                  key={reply.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className="abyss-reply"
                  onClick={() => void handleCopyReply()}
                  title="点击复制回怼文案 · 再按回车可换一条"
                >
                  <span className="abyss-reply-bar" aria-hidden="true" />
                  <div className="abyss-reply-body">
                    <p className="abyss-reply-text">{reply.content}</p>
                    <span className={`abyss-reply-hint ${copiedNotice ? 'is-copied' : ''}`}>
                      {copiedNotice ? '已复制' : '点击文字复制 · 回车换一条'}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* Persistent Walking Q-Version Phoebe & Big-Belly Derpy Nailong */}
      <WalkingPets visible />
    </div>
  );
}
