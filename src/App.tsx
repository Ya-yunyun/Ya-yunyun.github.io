import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { Dices, Eraser, Flame, Sparkles } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { ApiSettingsModal } from './components/ApiSettingsModal';
import { FirepowerMeter } from './components/FirepowerMeter';
import { HeaderMarquee } from './components/HeaderMarquee';
import { PersonaPicker } from './components/PersonaPicker';
import { ResultStage } from './components/ResultStage';
import { ShareCardModal } from './components/ShareCardModal';
import { VaultDrawer } from './components/VaultDrawer';
import { WalkingPets } from './components/WalkingPets';
import { ChromeStar, StarfieldBackdrop } from './components/Y2KDecor';
import { generateAiClapback } from './engine/llmClient';
import { analyzeTargetText, generateLocalClapback } from './engine/localClapback';
import { PERSONA_MAP, PRESET_PROMPTS, SCENE_LABELS } from './engine/personas';
import type {
  AiApiSettings,
  ClapbackResult,
  ClapbackVariant,
  FirepowerLevel,
  PersonaId,
  PresetPrompt,
  SavedClapbackItem,
} from './types';
import {
  playClapbackLaunch,
  playCopyDing,
  playFirepowerClick,
  playPop,
} from './utils/soundFx';

const STORAGE_KEYS = {
  vault: 'clapback_lab_vault_v1',
  history: 'clapback_lab_history_v1',
  ai: 'clapback_lab_ai_v1',
  sound: 'clapback_lab_sound_v1',
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [targetText, setTargetText] = useState('');
  const [personaId, setPersonaId] = useState<PersonaId>('daiyu');
  const [firepower, setFirepower] = useState<FirepowerLevel>(3);
  const [result, setResult] = useState<ClapbackResult | null>(null);
  const [activeVariantIdx, setActiveVariantIdx] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [soundEnabled, setSoundEnabled] = useState<boolean>(() =>
    loadJson(STORAGE_KEYS.sound, true),
  );
  const [favorites, setFavorites] = useState<SavedClapbackItem[]>(() =>
    loadJson(STORAGE_KEYS.vault, []),
  );
  const [history, setHistory] = useState<SavedClapbackItem[]>(() =>
    loadJson(STORAGE_KEYS.history, []),
  );
  const [aiSettings, setAiSettings] = useState<AiApiSettings>(() =>
    loadJson(STORAGE_KEYS.ai, {
      enabled: false,
      baseUrl: 'https://api.deepseek.com/v1',
      apiKey: '',
      model: 'deepseek-chat',
    }),
  );

  const [vaultOpen, setVaultOpen] = useState(false);
  const [petsVisible, setPetsVisible] = useState(true);
  const [apiModalOpen, setApiModalOpen] = useState(false);
  const [shareVariant, setShareVariant] = useState<ClapbackVariant | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.sound, JSON.stringify(soundEnabled));
  }, [soundEnabled]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.vault, JSON.stringify(favorites));
  }, [favorites]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  }, [history]);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEYS.ai, JSON.stringify(aiSettings));
  }, [aiSettings]);

  const liveSceneLabel = useMemo(() => {
    if (targetText.trim().length < 2) return null;
    const analysis = analyzeTargetText(targetText);
    return SCENE_LABELS[analysis.scene];
  }, [targetText]);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2300);
  };

  const fireBurstConfetti = (pId: PersonaId, fp: FirepowerLevel) => {
    const persona = PERSONA_MAP[pId];
    confetti({
      particleCount: fp >= 3 ? 52 : 30,
      spread: fp >= 3 ? 78 : 56,
      startVelocity: fp >= 3 ? 34 : 24,
      origin: { y: 0.62, x: 0.52 },
      colors: [persona.accentColor, '#FF59B4', '#C084FC', '#67E8F9', '#F8FAFC'],
      disableForReducedMotion: true,
    });
  };

  const recordHistory = (res: ClapbackResult) => {
    const first = res.variants[0];
    if (!first) return;
    const entry: SavedClapbackItem = {
      id: `hist-${res.id}`,
      savedAt: Date.now(),
      targetText: res.targetText,
      personaId: res.personaId,
      firepower: res.firepower,
      sceneLabel: res.sceneLabel,
      content: first.content,
      tacticLabel: first.tacticLabel,
      isFavorite: false,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 30));
  };

  const handleGenerate = async (
    overrideText?: string,
    overridePersona?: PersonaId,
  ) => {
    const input = (overrideText ?? targetText).trim();
    const chosenPersona = overridePersona ?? personaId;

    if (!input) {
      playPop(soundEnabled, 280);
      showToast('先输入一句让你血压飙升的话吧 ✨');
      textareaRef.current?.focus();
      return;
    }

    setErrorMessage(null);
    setIsLoading(true);
    playClapbackLaunch(soundEnabled, firepower);

    const useAi = aiSettings.enabled && aiSettings.apiKey.trim().length > 0;

    if (useAi) {
      try {
        const aiRes = await generateAiClapback(
          input,
          chosenPersona,
          firepower,
          aiSettings,
        );
        setResult(aiRes);
        setActiveVariantIdx(0);
        recordHistory(aiRes);
        fireBurstConfetti(chosenPersona, firepower);
        setIsLoading(false);
        return;
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'AI 接口调用异常';
        setErrorMessage(msg);
      }
    }

    window.setTimeout(() => {
      const localRes = generateLocalClapback(input, chosenPersona, firepower);
      setResult(localRes);
      setActiveVariantIdx(0);
      recordHistory(localRes);
      fireBurstConfetti(chosenPersona, firepower);
      setIsLoading(false);
    }, 240);
  };

  const handleApplyPreset = (preset: PresetPrompt, autoLaunch = false) => {
    playPop(soundEnabled, 560);
    setTargetText(preset.text);
    setPersonaId(preset.recommendedPersona);
    if (autoLaunch) {
      void handleGenerate(preset.text, preset.recommendedPersona);
    }
  };

  const handleRandomPreset = (autoLaunch = false) => {
    const others = PRESET_PROMPTS.filter((p) => p.text !== targetText);
    const pick = others[Math.floor(Math.random() * others.length)] ?? PRESET_PROMPTS[0];
    handleApplyPreset(pick, autoLaunch);
  };

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    playCopyDing(soundEnabled);
    showToast('已复制回怼文案，直接去反杀！✦');
  };

  const isVariantSaved = (content: string) =>
    favorites.some((item) => item.content === content);

  const handleToggleFavorite = (variant: ClapbackVariant) => {
    if (!result) return;
    playPop(soundEnabled, 640);
    const exists = favorites.find((item) => item.content === variant.content);
    if (exists) {
      setFavorites((prev) => prev.filter((item) => item.id !== exists.id));
      showToast('已移出 Ya_yunyun 弹药库');
    } else {
      const item: SavedClapbackItem = {
        id: `fav-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        savedAt: Date.now(),
        targetText: result.targetText,
        personaId: result.personaId,
        firepower: result.firepower,
        sceneLabel: result.sceneLabel,
        content: variant.content,
        tacticLabel: variant.tacticLabel,
        isFavorite: true,
      };
      setFavorites((prev) => [item, ...prev]);
      showToast('已收入 Ya_yunyun 弹药库 ✨');
    }
  };

  return (
    <>
      <StarfieldBackdrop />

      <div className="page-layer">
        <HeaderMarquee
          soundEnabled={soundEnabled}
          onToggleSound={() => {
            const next = !soundEnabled;
            setSoundEnabled(next);
            if (next) playPop(true, 620);
          }}
          petsVisible={petsVisible}
          onTogglePets={() => {
            const next = !petsVisible;
            setPetsVisible(next);
            playPop(soundEnabled, next ? 660 : 420);
            showToast(next ? '菲比和奶龙出来逛街啦 ✨' : '菲比和奶龙先去休息了 🌙');
          }}
          aiEnabled={aiSettings.enabled && Boolean(aiSettings.apiKey.trim())}
          onOpenAiSettings={() => {
            playPop(soundEnabled, 520);
            setApiModalOpen(true);
          }}
          vaultCount={favorites.length}
          onOpenVault={() => {
            playPop(soundEnabled, 520);
            setVaultOpen(true);
          }}
        />

        <main className="app-shell" style={{ paddingTop: 0 }}>
          <div className="workbench-grid">
            {/* Left Control Column */}
            <div className="left-stack">
              {/* Step 01: Target Input */}
              <section className="glass-card section-card">
                <div className="section-head">
                  <h2 className="section-title">
                    <span className="step-tag">01</span>
                    <span>粘贴让你想回怼的原话</span>
                  </h2>

                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className="preset-chip"
                      style={{ padding: '4px 10px', fontSize: 12 }}
                      onClick={() => handleRandomPreset(false)}
                      title="随机换一句常见离谱发言"
                    >
                      <Dices size={14} strokeWidth={2.3} />
                      <span>随机靶子</span>
                    </button>
                    {targetText && (
                      <button
                        type="button"
                        className="preset-chip"
                        style={{ padding: '4px 9px', fontSize: 12 }}
                        onClick={() => {
                          playPop(soundEnabled, 360);
                          setTargetText('');
                          textareaRef.current?.focus();
                        }}
                        title="清空输入"
                      >
                        <Eraser size={13} strokeWidth={2.3} />
                        <span>清空</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="target-textarea-wrap">
                  <textarea
                    ref={textareaRef}
                    className="target-textarea"
                    placeholder="把对方发来的奇葩言论粘贴到这里，比如：「年轻人不要太看重钱，加班是福报」「大家都是朋友帮个忙计较什么」..."
                    value={targetText}
                    maxLength={320}
                    onChange={(e) => setTargetText(e.target.value)}
                    onKeyDown={(e) => {
                      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                        e.preventDefault();
                        void handleGenerate();
                      }
                    }}
                  />
                  <div className="textarea-footer-meta">
                    {liveSceneLabel && (
                      <span className="detected-scene-mini">✦ {liveSceneLabel}</span>
                    )}
                    <span className="char-counter">{targetText.length} / 320</span>
                  </div>
                </div>

                <div className="preset-label-row">
                  <span>✦ 一键填入高频血压飙升场景：</span>
                </div>
                <div className="preset-chips">
                  {PRESET_PROMPTS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      className="preset-chip"
                      onClick={() => handleApplyPreset(preset, false)}
                    >
                      <span>{preset.emoji}</span>
                      <span>{preset.label}</span>
                    </button>
                  ))}
                </div>
              </section>

              {/* Step 02: Persona Picker */}
              <PersonaPicker
                selected={personaId}
                onSelect={(id) => {
                  playPop(soundEnabled, 540);
                  setPersonaId(id);
                }}
              />

              {/* Step 03: Firepower Meter */}
              <FirepowerMeter
                level={firepower}
                onChange={(lv) => {
                  playFirepowerClick(soundEnabled, lv);
                  setFirepower(lv);
                }}
              />

              {/* Glossy Y2K Launch CTA */}
              <motion.button
                type="button"
                className="launch-cta"
                whileTap={{ scale: 0.98 }}
                disabled={isLoading}
                onClick={() => void handleGenerate()}
              >
                {isLoading ? (
                  <>
                    <Sparkles size={19} strokeWidth={2.5} />
                    <span>能量装填中...</span>
                  </>
                ) : (
                  <>
                    <ChromeStar size={21} />
                    <span>{result ? '重新开怼！再来三发' : '立刻开怼！发射反击'}</span>
                    <Flame size={18} strokeWidth={2.4} />
                    <span className="kbd-hint">Ctrl + Enter</span>
                  </>
                )}
              </motion.button>
            </div>

            {/* Right Result Stage */}
            <ResultStage
              result={result}
              isLoading={isLoading}
              errorMessage={errorMessage}
              activeVariantIdx={activeVariantIdx}
              onSelectVariant={(idx) => {
                playPop(soundEnabled, 580 + idx * 45);
                setActiveVariantIdx(idx);
              }}
              onReroll={() => void handleGenerate()}
              onCopy={handleCopy}
              onToggleFavorite={handleToggleFavorite}
              isVariantSaved={isVariantSaved}
              onOpenShareCard={(v) => {
                playPop(soundEnabled, 600);
                setShareVariant(v);
              }}
              onTryRandomPreset={() => handleRandomPreset(true)}
            />
          </div>

          <footer className="y2k-footer">
            <span>✦</span>
            <span>Ya_yunyun · 嘴替反击实验室</span>
            <span>//</span>
            <span>ya-yunyun.github.io</span>
            <span>✦</span>
          </footer>
        </main>

        <VaultDrawer
          open={vaultOpen}
          onClose={() => setVaultOpen(false)}
          favorites={favorites}
          history={history}
          onCopy={handleCopy}
          onDeleteFavorite={(id) => {
            setFavorites((prev) => prev.filter((item) => item.id !== id));
            showToast('已删除该条收藏');
          }}
          onClearHistory={() => {
            setHistory([]);
            showToast('历史记录已清空');
          }}
          onReuseTarget={(txt) => {
            setTargetText(txt);
            textareaRef.current?.focus();
          }}
        />

        <ApiSettingsModal
          open={apiModalOpen}
          settings={aiSettings}
          onSave={(next) => {
            setAiSettings(next);
            playCopyDing(soundEnabled);
            showToast(next.enabled ? '已切换至自定义 AI 引擎 ✨' : '已切换至本地鬼才引擎 ✦');
          }}
          onClose={() => setApiModalOpen(false)}
        />

        <ShareCardModal
          open={Boolean(shareVariant)}
          result={result}
          variant={shareVariant}
          onClose={() => setShareVariant(null)}
          onDownloaded={() => {
            playCopyDing(soundEnabled);
            showToast('Ya_yunyun 拍立得海报 PNG 已保存 ✨');
          }}
        />

        <WalkingPets visible={petsVisible} />

        <AnimatePresence>
          {toast && (
            <motion.div
              className="toast-float"
              initial={{ opacity: 0, y: 20, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.94 }}
            >
              {toast}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}
