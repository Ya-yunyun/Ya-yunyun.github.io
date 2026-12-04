import { Flame } from 'lucide-react';
import { motion } from 'motion/react';
import { FIREPOWER_META } from '../engine/personas';
import type { FirepowerLevel } from '../types';

interface FirepowerMeterProps {
  level: FirepowerLevel;
  onChange: (level: FirepowerLevel) => void;
}

const LEVELS: FirepowerLevel[] = [1, 2, 3, 4];

export function FirepowerMeter({ level, onChange }: FirepowerMeterProps) {
  const current = FIREPOWER_META[level];

  return (
    <section className="glass-card section-card">
      <div className="section-head">
        <h2 className="section-title">
          <span className="step-tag">03</span>
          <span>调节火力能量</span>
        </h2>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 5,
            fontSize: 12.5,
            fontWeight: 800,
            color: current.color,
            textShadow: `0 0 12px ${current.color}66`,
          }}
        >
          <Flame size={15} strokeWidth={2.5} />
          {current.label}
        </span>
      </div>

      <div className="firepower-pills" role="radiogroup" aria-label="火力档位">
        {LEVELS.map((lv) => {
          const meta = FIREPOWER_META[lv];
          const active = lv === level;
          return (
            <motion.button
              key={lv}
              type="button"
              role="radio"
              aria-checked={active}
              whileTap={{ scale: 0.94 }}
              className={`fp-pill ${active ? 'is-active' : ''}`}
              style={{
                background: active
                  ? `linear-gradient(145deg, ${meta.color}42, rgba(255, 255, 255, 0.08))`
                  : undefined,
                borderColor: active ? meta.color : undefined,
                boxShadow: active
                  ? `inset 0 1px 0 rgba(255,255,255,0.35), 0 0 18px ${meta.color}55`
                  : undefined,
              }}
              onClick={() => onChange(lv)}
            >
              <span className="fp-pill-emoji" aria-hidden="true">
                {meta.emoji}
              </span>
              <span className="fp-pill-name" style={{ color: active ? '#FFFFFF' : '#E9D5FF' }}>
                {meta.shortLabel}
              </span>
              <span className="fp-pill-sub" style={{ color: active ? meta.color : 'var(--ink-subtle)' }}>
                Lv.{lv}
              </span>
            </motion.button>
          );
        })}
      </div>

      <div className="fp-bar-wrap">
        <div className="fp-bar-track">
          <div
            className="fp-bar-fill"
            style={{
              width: `${current.barPct}%`,
              background: `linear-gradient(90deg, #67E8F9 0%, #C084FC 48%, ${current.color} 100%)`,
              boxShadow: `0 0 14px ${current.color}`,
            }}
          />
        </div>
        <span
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            fontWeight: 700,
            color: current.color,
            minWidth: 42,
            textAlign: 'right',
          }}
        >
          {current.barPct}%
        </span>
      </div>

      <p className="fp-desc-text">{current.desc}</p>
    </section>
  );
}
