import { useState } from 'react';
import { Bookmark, Clock, Copy, RotateCcw, Trash2, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { PERSONA_MAP } from '../engine/personas';
import type { SavedClapbackItem } from '../types';

interface VaultDrawerProps {
  open: boolean;
  onClose: () => void;
  favorites: SavedClapbackItem[];
  history: SavedClapbackItem[];
  onCopy: (text: string) => void;
  onDeleteFavorite: (id: string) => void;
  onClearHistory: () => void;
  onReuseTarget: (targetText: string) => void;
}

export function VaultDrawer({
  open,
  onClose,
  favorites,
  history,
  onCopy,
  onDeleteFavorite,
  onClearHistory,
  onReuseTarget,
}: VaultDrawerProps) {
  const [tab, setTab] = useState<'favorites' | 'history'>('favorites');
  const items = tab === 'favorites' ? favorites : history;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="drawer-backdrop"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <motion.aside
            className="drawer-panel"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            aria-label="Ya_yunyun 嘴替弹药库"
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h2 className="idle-title-chrome" style={{ margin: 0, fontSize: 19 }}>
                ✦ Ya_yunyun 嘴替弹药库
              </h2>
              <button
                type="button"
                className="y2k-btn y2k-btn--icon"
                onClick={onClose}
                aria-label="关闭弹药库"
              >
                <X size={16} strokeWidth={2.5} />
              </button>
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
              <button
                type="button"
                className={`y2k-btn ${tab === 'favorites' ? 'y2k-btn--pink' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setTab('favorites')}
              >
                <Bookmark size={14} strokeWidth={2.4} />
                <span>高光收藏 ({favorites.length})</span>
              </button>
              <button
                type="button"
                className={`y2k-btn ${tab === 'history' ? 'y2k-btn--pink' : ''}`}
                style={{ flex: 1 }}
                onClick={() => setTab('history')}
              >
                <Clock size={14} strokeWidth={2.4} />
                <span>战绩历史 ({history.length})</span>
              </button>
            </div>

            {tab === 'history' && history.length > 0 && (
              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 10 }}>
                <button
                  type="button"
                  onClick={onClearHistory}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#FF8BD2',
                    fontSize: 12.5,
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  清空全部历史
                </button>
              </div>
            )}

            <div className="drawer-list">
              {items.length === 0 ? (
                <div
                  style={{
                    textAlign: 'center',
                    padding: '48px 18px',
                    color: 'var(--ink-subtle)',
                    fontWeight: 600,
                    fontSize: 13.5,
                  }}
                >
                  <div style={{ fontSize: 36, marginBottom: 10 }}>
                    {tab === 'favorites' ? '✦' : '🌙'}
                  </div>
                  {tab === 'favorites'
                    ? '还没收藏任何神回复，遇到解气的文案记得点「收藏」存进弹药库！'
                    : '暂无发射记录，快去主页开怼第一发吧 ✨'}
                </div>
              ) : (
                items.map((item) => {
                  const persona = PERSONA_MAP[item.personaId];
                  return (
                    <div key={item.id} className="vault-item">
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 8,
                          marginBottom: 8,
                        }}
                      >
                        <span
                          style={{
                            fontSize: 11.5,
                            fontWeight: 800,
                            background: persona.accentBg,
                            color: persona.accentText,
                            border: `1px solid ${persona.accentColor}88`,
                            padding: '2px 9px',
                            borderRadius: 999,
                          }}
                        >
                          {persona.emoji} {persona.name} · {item.tacticLabel}
                        </span>
                        <span
                          style={{
                            fontFamily: 'var(--font-mono)',
                            fontSize: 11,
                            color: 'var(--ink-subtle)',
                            fontWeight: 700,
                          }}
                        >
                          Lv.{item.firepower}
                        </span>
                      </div>

                      <div
                        style={{
                          fontSize: 12,
                          color: 'var(--ink-subtle)',
                          fontWeight: 500,
                          marginBottom: 7,
                          paddingLeft: 9,
                          borderLeft: '2.5px solid #FF59B4',
                        }}
                      >
                        原话：「{item.targetText}」
                      </div>

                      <p
                        style={{
                          margin: '0 0 11px',
                          fontSize: 13.5,
                          lineHeight: 1.65,
                          fontWeight: 600,
                          color: '#FFFFFF',
                        }}
                      >
                        {item.content}
                      </p>

                      <div style={{ display: 'flex', gap: 8 }}>
                        <button
                          type="button"
                          className="y2k-btn y2k-btn--pink"
                          style={{ padding: '6px 11px', fontSize: 12 }}
                          onClick={() => onCopy(item.content)}
                        >
                          <Copy size={13} strokeWidth={2.4} />
                          <span>复制</span>
                        </button>
                        <button
                          type="button"
                          className="y2k-btn"
                          style={{ padding: '6px 11px', fontSize: 12 }}
                          onClick={() => {
                            onReuseTarget(item.targetText);
                            onClose();
                          }}
                        >
                          <RotateCcw size={13} strokeWidth={2.4} />
                          <span>再怼一次</span>
                        </button>
                        {tab === 'favorites' && (
                          <button
                            type="button"
                            className="y2k-btn y2k-btn--icon"
                            style={{ marginLeft: 'auto', padding: '6px 9px', color: '#FF8BD2' }}
                            onClick={() => onDeleteFavorite(item.id)}
                            aria-label="删除收藏"
                          >
                            <Trash2 size={14} strokeWidth={2.4} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </motion.aside>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
