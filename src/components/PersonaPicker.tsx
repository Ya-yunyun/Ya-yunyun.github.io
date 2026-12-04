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
    <section className="neo-card section-card">
      <div className="section-head">
        <h2 className="section-title">
          <span className="step-tag">02</span>
          <span>选择嘴替流派</span>
        </h2>
        <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink-subtle)' }}>
          6 种毒舌人格随时切换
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
                backgroundColor: isActive ? persona.accentBg : '#FFFFFF',
                boxShadow: isActive ? `5px 5px 0 ${persona.accentColor}` : undefined,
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
