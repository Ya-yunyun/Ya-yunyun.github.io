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
    link.download = `Ya_yunyun-clapback-${Date.now()}.png`;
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
            aria-label="Ya_yunyun 拍立得反击海报预览"
            style={{ maxWidth: 490 }}
            initial={{ opacity: 0, scale: 0.9, y: 18 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.93 }}
            transition={{ type: 'spring', stiffness: 360, damping: 28 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <h2 className="idle-title-chrome" style={{ margin: 0, fontSize: 18 }}>
                ✦ Ya_yunyun 星空拍立得海报
              </h2>
              <button
                type="button"
                className="y2k-btn y2k-btn--icon"
                onClick={onClose}
                aria-label="关闭分享弹窗"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>

            {dataUrl && (
              <div
                style={{
                  border: '1px solid rgba(255, 186, 232, 0.45)',
                  borderRadius: 18,
                  overflow: 'hidden',
                  boxShadow: '0 14px 36px rgba(0, 0, 0, 0.55), 0 0 24px rgba(255, 89, 180, 0.25)',
                  marginBottom: 16,
                  background: '#0B0716',
                }}
              >
                <img
                  src={dataUrl}
                  alt="生成的 Ya_yunyun 星空拍立得反击海报预览"
                  style={{ width: '100%', height: 'auto', display: 'block' }}
                />
              </div>
            )}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button type="button" className="y2k-btn" onClick={onClose}>
                关闭
              </button>
              <button
                type="button"
                className="y2k-btn y2k-btn--pink"
                onClick={handleDownload}
              >
                <Download size={15} strokeWidth={2.5} />
                <span>保存高清拍立得 PNG</span>
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
