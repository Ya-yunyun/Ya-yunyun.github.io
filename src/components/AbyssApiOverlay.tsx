import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import type { AbyssApiConfig } from '../engine/abyssAiClient';

interface AbyssApiOverlayProps {
  open: boolean;
  config: AbyssApiConfig;
  onSave: (next: AbyssApiConfig) => void;
  onClose: () => void;
}

const DIRECT_PRESETS = [
  { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: '硅基流动', baseUrl: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
];

export function AbyssApiOverlay({
  open,
  config,
  onSave,
  onClose,
}: AbyssApiOverlayProps) {
  const [draft, setDraft] = useState<AbyssApiConfig>(config);

  useEffect(() => {
    if (open) setDraft(config);
  }, [open, config]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="secret-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="secret-panel"
            role="dialog"
            aria-modal="true"
            aria-label="极暗深渊 API 配置"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="secret-head">
              <span className="secret-title">双屏 AI 接口配置</span>
              <span className="secret-sub">
                黑屏（暗黑毒舌）与白屏（苍白高冷）共用此接口 · 人设在 Worker 顶部随时改
              </span>
            </div>

            <form onSubmit={handleSubmit} className="secret-form">
              <div className="secret-tabs">
                <button
                  type="button"
                  className={`secret-tab ${draft.mode === 'worker' ? 'is-active' : ''}`}
                  onClick={() => setDraft((d) => ({ ...d, mode: 'worker' }))}
                >
                  Cloudflare Worker（公网安全）
                </button>
                <button
                  type="button"
                  className={`secret-tab ${draft.mode === 'direct' ? 'is-active' : ''}`}
                  onClick={() => setDraft((d) => ({ ...d, mode: 'direct' }))}
                  disabled
                  title="已关闭：直连模式出的回复偏软，现在统一走 Worker"
                >
                  浏览器直连（已停用）
                </button>
              </div>

              {draft.mode === 'worker' ? (
                <label className="secret-field">
                  <span>Worker 地址（部署完 worker/ 后填在这里）</span>
                  <input
                    type="url"
                    placeholder="https://ya-yunyun-clapback-api.你的子域.workers.dev"
                    value={draft.workerUrl}
                    onChange={(e) => setDraft((d) => ({ ...d, workerUrl: e.target.value }))}
                  />
                </label>
              ) : (
                <>
                  <div className="secret-presets">
                    {DIRECT_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        className="secret-preset-btn"
                        onClick={() =>
                          setDraft((d) => ({ ...d, baseUrl: p.baseUrl, model: p.model }))
                        }
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                  <label className="secret-field">
                    <span>API Base URL</span>
                    <input
                      type="url"
                      placeholder="https://api.deepseek.com/v1"
                      value={draft.baseUrl}
                      onChange={(e) => setDraft((d) => ({ ...d, baseUrl: e.target.value }))}
                    />
                  </label>
                  <label className="secret-field">
                    <span>API Key（仅保存在当前浏览器本地）</span>
                    <input
                      type="password"
                      placeholder="sk-..."
                      value={draft.apiKey}
                      onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                    />
                  </label>
                  <label className="secret-field">
                    <span>模型名</span>
                    <input
                      type="text"
                      placeholder="deepseek-chat"
                      value={draft.model}
                      onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
                    />
                  </label>
                </>
              )}

              <div className="secret-actions">
                <button type="button" className="secret-btn" onClick={onClose}>
                  取消
                </button>
                <button type="submit" className="secret-btn secret-btn--primary">
                  保存生效
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
