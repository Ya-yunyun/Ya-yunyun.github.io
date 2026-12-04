import { Check } from 'lucide-react';
import { motion } from 'motion/react';
import { PERSONAS } from '../engine/personas';
import type { PersonaId } from '../types';

interface PersonaPickerProps {
  selected: PersonaId;
  onSelect: (id: PersonaId) => void;
}

export function PersonaPicker({ selected, onSelect }: PersonaPickerProps) {
  return (
    <section className="glass-card section-card">
      <div className="section-head">
        <h2 className="section-title">
          <span className="step-tag">02</span>
          <span>选择嘴替人格</span>
        </h2>
        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--ink-subtle)' }}>
          ✦ 6 种毒舌模式随心切
        </span>
      </div>

      <div className="persona-grid" role="radiogroup" aria-label="选择回怼流派">
        {PERSONAS.map((persona) => {
          const isActive = persona.id === selected;
          return (
            <motion.button
              key={persona.id}
              type="button"
              role="radio"
              aria-checked={isActive}
              whileTap={{ scale: 0.96 }}
              className={`persona-card ${isActive ? 'is-active' : ''}`}
              style={{
                background: isActive
                  ? `linear-gradient(145deg, ${persona.accentBg}, rgba(255, 255, 255, 0.06))`
                  : undefined,
                borderColor: isActive ? persona.accentColor : undefined,
                boxShadow: isActive
                  ? `inset 0 1px 0 rgba(255,255,255,0.32), 0 0 22px ${persona.shadowColor}`
                  : undefined,
              }}
              onClick={() => onSelect(persona.id)}
            >
              <div className="persona-card-top">
                <span className="persona-emoji" aria-hidden="true">
                  {persona.emoji}
                </span>
                {isActive && (
                  <motion.span
                    initial={{ scale: 0, rotate: -30 }}
                    animate={{ scale: 1, rotate: 0 }}
                    className="persona-check"
                    style={{
                      background: persona.accentColor,
                      boxShadow: `0 0 12px ${persona.accentColor}`,
                    }}
                  >
                    <Check size={12} strokeWidth={3.5} />
                  </motion.span>
                )}
              </div>
              <div className="persona-name">{persona.name}</div>
              <div className="persona-desc">{persona.shortDesc}</div>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
