import { useEffect, useState } from 'react';
import { Download, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PERSONA_MAP } from '../engine/personas';
import type { ClapbackResult, ClapbackVariant } from '../types';
import { renderShareCardDataUrl } from '../utils/cardExporter';

interface ShareCardModalProps {
  open: boolean;
  result: ClapbackResult | null;
  variant: ClapbackVariant | null;
  onClose: () => void;
  onDownloaded: () => void;
}

export function ShareCardModal({
  open,
  result,
  variant,
  onClose,
  onDownloaded,
}: ShareCardModalProps) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !result || !variant) {
      setDataUrl(null);
      return;
    }
    const persona = PERSONA_MAP[result.personaId];
    const url = renderShareCardDataUrl({
      targetText: result.targetText,
      sceneLabel: result.sceneLabel,
      persona,
      firepower: result.firepower,
      variant,
    });
    setDataUrl(url);
  }, [open, result, variant]);

  const handleDownload = () => {
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `clapback-card-${Date.now()}.png`;
    link.click();
    onDownloaded();
  };

  return (
    <AnimatePresence>
      {open && result && variant && (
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
            aria-label="反击海报预览"
            style={{ maxWidth: 500 }}
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <h2 style={{ margin: 0, fontSize: 18, fontWeight: 900 }}>
                🖼️ 专属反击海报已就绪
              </h2>
              <button
                type="button"
                className="neo-btn neo-btn--icon"
                onClick={onClose}
                aria-label="关闭分享弹窗"
              >
                <X size={17} strokeWidth={2.8} />
              </button>
            </div>

            {dataUrl && (
              <div
                style={{
                  border: '2.5px solid var(--ink)',
                  borderRadius: 14,
                  overflow: 'hidden',
                  boxShadow: '4px 4px 0 var(--ink)',
                  marginBottom: 16,
                  background: '#FFFBF0',
                }}
              >
                <img
                  src={dataUrl}
                  alt="生成的回怼分享海报预览"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="neo-btn" onClick={onClose}>
                关闭
              </button>
              <button
                type="button"
                className="neo-btn neo-btn--coral"
                onClick={handleDownload}
              >
                <Download size={16} strokeWidth={2.6} />
                <span>下载高清 PNG 海报</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
