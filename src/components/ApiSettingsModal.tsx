import { useEffect, useState } from 'react';
import { Cpu, ShieldCheck, Sparkles, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { AiApiSettings } from '../types';

interface ApiSettingsModalProps {
  open: boolean;
  settings: AiApiSettings;
  onSave: (next: AiApiSettings) => void;
  onClose: () => void;
}

const PROVIDER_PRESETS = [
  { label: 'DeepSeek', baseUrl: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { label: 'OpenAI', baseUrl: 'https://api.openai.com/v1', model: 'gpt-4o-mini' },
  { label: '硅基流动', baseUrl: 'https://api.siliconflow.cn/v1', model: 'Qwen/Qwen2.5-7B-Instruct' },
];

export function ApiSettingsModal({
  open,
  settings,
  onSave,
  onClose,
}: ApiSettingsModalProps) {
  const [draft, setDraft] = useState<AiApiSettings>(settings);

  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft);
    onClose();
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="modal-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.div
            className="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-label="生成引擎模式设置"
            initial={{ opacity: 0, scale: 0.92, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 15 }}>
              <h2 className="idle-title-chrome" style={{ margin: 0, fontSize: 19, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Cpu size={19} strokeWidth={2.4} color="#FF8BD2" />
                <span>生成引擎模式设置</span>
              </h2>
              <button
                type="button"
                className="y2k-btn y2k-btn--icon"
                onClick={onClose}
                aria-label="关闭弹窗"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
                <button
                  type="button"
                  className={`y2k-btn ${!draft.enabled ? 'y2k-btn--pink' : ''}`}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', padding: 13, borderRadius: 16 }}
                  onClick={() => setDraft((d) => ({ ...d, enabled: false }))}
                >
                  <span style={{ fontSize: 14, fontWeight: 800 }}>✦ 本地鬼才引擎</span>
                  <span style={{ fontSize: 11.5, fontWeight: 500, opacity: 0.85 }}>
                    免配置 · 零成本 · 毫秒出结果
                  </span>
                </button>

                <button
                  type="button"
                  className={`y2k-btn ${draft.enabled ? 'y2k-btn--cyan' : ''}`}
                  style={{ flexDirection: 'column', alignItems: 'flex-start', padding: 13, borderRadius: 16 }}
                  onClick={() => setDraft((d) => ({ ...d, enabled: true }))}
                >
                  <span style={{ fontSize: 14, fontWeight: 800 }}>✨ 自定义 AI 接口</span>
                  <span style={{ fontSize: 11.5, fontWeight: 500, opacity: 0.85 }}>
                    支持 DeepSeek / OpenAI 兼容
                  </span>
                </button>
              </div>

              {draft.enabled && (
                <div
                  style={{
                    background: 'rgba(9, 5, 22, 0.56)',
                    border: '1px solid rgba(244, 214, 255, 0.22)',
                    borderRadius: 16,
                    padding: 15,
                    marginBottom: 16,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-muted)' }}>
                      一键填模板：
                    </span>
                    {PROVIDER_PRESETS.map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        className="preset-chip"
                        style={{ padding: '4px 10px', fontSize: 11.5 }}
                        onClick={() =>
                          setDraft((d) => ({ ...d, baseUrl: p.baseUrl, model: p.model }))
                        }
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="api-base-url">
                      API Base URL（OpenAI 兼容接口地址）
                    </label>
                    <input
                      id="api-base-url"
                      className="form-input"
                      type="url"
                      required
                      placeholder="https://api.deepseek.com/v1"
                      value={draft.baseUrl}
                      onChange={(e) => setDraft((d) => ({ ...d, baseUrl: e.target.value }))}
                    />
                  </div>

                  <div className="form-field">
                    <label className="form-label" htmlFor="api-key">
                      API Key
                    </label>
                    <input
                      id="api-key"
                      className="form-input"
                      type="password"
                      required
                      placeholder="sk-..."
                      value={draft.apiKey}
                      onChange={(e) => setDraft((d) => ({ ...d, apiKey: e.target.value }))}
                    />
                  </div>

                  <div className="form-field" style={{ marginBottom: 4 }}>
                    <label className="form-label" htmlFor="api-model">
                      模型名称
                    </label>
                    <input
                      id="api-model"
                      className="form-input"
                      type="text"
                      required
                      placeholder="deepseek-chat / gpt-4o-mini"
                      value={draft.model}
                      onChange={(e) => setDraft((d) => ({ ...d, model: e.target.value }))}
                    />
                  </div>

                  <p
                    style={{
                      margin: '10px 0 0',
                      fontSize: 11.5,
                      color: 'var(--ink-subtle)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 5,
                      fontWeight: 500,
                    }}
                  >
                    <ShieldCheck size={14} color="#67E8F9" />
                    密钥仅存于本地浏览器，直连你指定的接口；调用失败时自动无缝切回本地引擎。
                  </p>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button type="button" className="y2k-btn" onClick={onClose}>
                  取消
                </button>
                <button type="submit" className="y2k-btn y2k-btn--pink">
                  <Sparkles size={15} />
                  <span>保存设置</span>
                </button>
              </div>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
