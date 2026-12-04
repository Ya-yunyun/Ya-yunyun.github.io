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
    <section className="neo-card section-card">
      <div className="section-head">
        <h2 className="section-title">
          <span className="step-tag">03</span>
          <span>调节火力档位</span>
        </h2>
        <span
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            fontSize: 12.5,
            fontWeight: 900,
            color: current.color,
          }}
        >
          <Flame size={15} strokeWidth={2.8} />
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
                backgroundColor: active ? meta.color : '#FFFFFF',
                color: active ? (lv === 2 ? '#141414' : '#FFFFFF') : '#141414',
              }}
              onClick={() => onChange(lv)}
            >
              <span className="fp-pill-emoji" aria-hidden="true">
                {meta.emoji}
              </span>
              <span
                className="fp-pill-name"
                style={{ color: active ? (lv === 2 ? '#141414' : '#FFFFFF') : '#141414' }}
              >
                {meta.shortLabel}
              </span>
              <span className="fp-pill-sub">Lv.{lv}</span>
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
              backgroundColor: current.color,
            }}
          />
        </div>
        <span
          style={{
            fontFamily: 'var(--font-display)',
            fontSize: 12,
            fontWeight: 700,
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
