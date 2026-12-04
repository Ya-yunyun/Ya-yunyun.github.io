import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { playPop } from '../utils/soundFx';

type PetAction = 'idle' | 'run-right' | 'run-left' | 'wave' | 'jump' | 'dragged' | 'patted';

interface FloatingHeart {
  id: string;
  emoji: string;
  offsetX: number;
  driftX: number;
  createdAt: number;
}

interface PetRuntime {
  id: 'phoebe' | 'nailong';
  name: string;
  sheetUrl: string;
  x: number;
  y: number; // height above ground in px (>= 0)
  vx: number;
  vy: number;
  tilt: number;
  dir: 1 | -1;
  speed: number;
  action: PetAction;
  actionUntil: number;
  frame: number;
  frameTimer: number;
  isDragging: boolean;
  isFalling: boolean;
  hasBounced: boolean;
  patSquishUntil: number;
  patCount: number;
  lastPatAt: number;
  patRubAccum: number;
  lastHoverX: number | null;
  bubble: string | null;
  bubbleUntil: number;
  bubbleSeq: number;
  hearts: FloatingHeart[];
}

const SHEET_COLS = 8;
const SHEET_ROWS = 7;

const ACTION_META: Record<PetAction, { row: number; frames: number; fps: number }> = {
  idle: { row: 0, frames: 6, fps: 6 },
  'run-right': { row: 1, frames: 8, fps: 11 },
  'run-left': { row: 2, frames: 8, fps: 11 },
  wave: { row: 3, frames: 4, fps: 7 },
  jump: { row: 4, frames: 5, fps: 10 },
  dragged: { row: 5, frames: 8, fps: 11 },
  patted: { row: 6, frames: 6, fps: 8 },
};

const PHOEBE_CHUPI_VOICES = [
  { src: './audio/phoebe-chupi-1.mp3', bubble: '菲比丘比~ ✨' },
  { src: './audio/phoebe-chupi-2.mp3', bubble: '菲比啾比！💛' },
  { src: './audio/phoebe-chupi-3.mp3', bubble: '菲比丘比！！✨' },
];

const PHOEBE_FEIBA_VOICES = [
  { src: './audio/phoebe-feiba-1.mp3', bubble: '菲八！！💫' },
  { src: './audio/phoebe-feiba-2.mp3', bubble: '菲八啾比！⚡' },
  { src: './audio/phoebe-feiba-3.mp3', bubble: '菲八~！✨' },
];

const NAILONG_LAUGH_BUBBLES = [
  '哈哈哈哈哈！！🤣',
  '咕哈哈哈哈哈！💛',
  '捧腹大笑哈哈哈！✨',
];

const DRAG_BUBBLES = {
  phoebe: ['呜哇！放我下来啦~ 💦', '别拎着菲比飞呀！✨', '晕乎乎的啦~ 😵‍💫'],
  nailong: ['救命啊别拎本龙！😱', '放开那只大肚皮奶龙！！', '我要掉下去啦呜哇！💦'],
};

const PAT_BUBBLES = {
  phoebe: ['嘿嘿，摸头好舒服呀~ ♡', '菲比最乖啦~ 💕', '再多摸摸头嘛~ ✨'],
  nailong: ['哼哼，算你识相~ 💛', '摸头要给本龙买小零食哦！✨', '嘿嘿舒服~ 再摸两下 🐉'],
};

const HEART_EMOJIS = {
  phoebe: ['💖', '💕', '✨', '🌸', '♡'],
  nailong: ['💛', '✨', '💖', '⭐', '💕'],
};

function randRange(min: number, max: number) {
  return min + Math.random() * (max - min);
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function WalkingPets({ visible }: { visible: boolean }) {
  const [viewportW, setViewportW] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1280,
  );
  const [, setTick] = useState(0);

  const isCompact = viewportW < 640;
  const spriteW = isCompact ? 78 : 98;
  const spriteH = isCompact ? 84 : 106;

  const petsRef = useRef<PetRuntime[] | null>(null);
  if (!petsRef.current) {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const now = performance.now();
    petsRef.current = [
      {
        id: 'phoebe',
        name: '菲比',
        sheetUrl: './pets/phoebe-sheet.webp?v=2',
        x: Math.max(24, Math.min(w - 140, w * 0.18)),
        y: 0,
        vx: 0,
        vy: 0,
        tilt: 0,
        dir: 1,
        speed: 68,
        action: 'run-right',
        actionUntil: now + randRange(5000, 9000),
        frame: 0,
        frameTimer: 0,
        isDragging: false,
        isFalling: false,
        hasBounced: false,
        patSquishUntil: 0,
        patCount: 0,
        lastPatAt: 0,
        patRubAccum: 0,
        lastHoverX: null,
        bubble: null,
        bubbleUntil: 0,
        bubbleSeq: 0,
        hearts: [],
      },
      {
        id: 'nailong',
        name: '奶龙',
        sheetUrl: './pets/nailong-sheet.webp?v=2',
        x: Math.max(130, Math.min(w - 120, w * 0.74)),
        y: 0,
        vx: 0,
        vy: 0,
        tilt: 0,
        dir: -1,
        speed: 56,
        action: 'run-left',
        actionUntil: now + randRange(4500, 8500),
        frame: 0,
        frameTimer: 0,
        isDragging: false,
        isFalling: false,
        hasBounced: false,
        patSquishUntil: 0,
        patCount: 0,
        lastPatAt: 0,
        patRubAccum: 0,
        lastHoverX: null,
        bubble: null,
        bubbleUntil: 0,
        bubbleSeq: 0,
        hearts: [],
      },
    ];
  }

  // Active pointer drag tracking
  const dragSessionRef = useRef<{
    petId: 'phoebe' | 'nailong';
    pointerId: number;
    startClientX: number;
    startClientY: number;
    lastClientX: number;
    lastClientY: number;
    lastMoveTime: number;
    startPetX: number;
    startPetY: number;
    moved: boolean;
  } | null>(null);

  const audioMapRef = useRef<Record<string, HTMLAudioElement>>({});

  const playAudioClip = (src: string, petKey: 'phoebe' | 'nailong', volume?: number) => {
    const prev = audioMapRef.current[petKey];
    if (prev) {
      prev.pause();
      prev.currentTime = 0;
    }
    const audio = new Audio(src);
    audio.volume = volume ?? (petKey === 'nailong' ? 0.86 : 0.92);
    audioMapRef.current[petKey] = audio;
    audio.play().catch(() => {});
  };

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!visible) return;

    let rafId = 0;
    let lastTime = performance.now();
    let renderAccum = 0;

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      renderAccum += dt;

      const pets = petsRef.current!;
      const maxX = Math.max(20, window.innerWidth - spriteW - 18);
      const minX = 18;

      for (const pet of pets) {
        // Expire speech bubbles & floating hearts
        if (pet.bubble && now > pet.bubbleUntil) {
          pet.bubble = null;
        }
        if (pet.hearts.length > 0) {
          pet.hearts = pet.hearts.filter((h) => now - h.createdAt < 1050);
        }

        if (pet.isDragging) {
          // Ease tilt gently back toward 0 when held still
          pet.tilt *= Math.pow(0.08, dt);
        } else if (pet.isFalling) {
          // Realistic gravity drop back to bottom runway with soft bounce!
          const gravity = 1780;
          pet.vy -= gravity * dt;
          pet.y += pet.vy * dt;
          pet.x += pet.vx * dt;
          pet.vx *= Math.pow(0.28, dt);
          pet.tilt *= Math.pow(0.06, dt);

          if (pet.x < minX) {
            pet.x = minX;
            pet.vx = Math.abs(pet.vx) * 0.55;
          } else if (pet.x > maxX) {
            pet.x = maxX;
            pet.vx = -Math.abs(pet.vx) * 0.55;
          }

          if (pet.y <= 0) {
            pet.y = 0;
            if (!pet.hasBounced && Math.abs(pet.vy) > 220) {
              pet.vy = Math.abs(pet.vy) * 0.34;
              pet.hasBounced = true;
              pet.patSquishUntil = now + 180;
            } else {
              pet.vy = 0;
              pet.vx = 0;
              pet.tilt = 0;
              pet.isFalling = false;
              pet.hasBounced = false;
              pet.action = 'idle';
              pet.actionUntil = now + 950;
              pet.frame = 0;
              pet.patSquishUntil = now + 170;
            }
          }
        } else {
          pet.tilt = 0;

          // Autonomous walking state machine
          if (now >= pet.actionUntil) {
            if (
              pet.action === 'jump' ||
              pet.action === 'idle' ||
              pet.action === 'wave' ||
              pet.action === 'patted'
            ) {
              if (Math.random() < 0.35) {
                pet.dir = pet.dir === 1 ? -1 : 1;
              }
              pet.action = pet.dir === 1 ? 'run-right' : 'run-left';
              pet.speed = pet.id === 'phoebe' ? randRange(58, 76) : randRange(48, 64);
              pet.actionUntil = now + randRange(5000, 9500);
              pet.frame = 0;
            } else {
              const pauseType: PetAction = Math.random() < 0.45 ? 'wave' : 'idle';
              pet.action = pauseType;
              pet.actionUntil = now + randRange(1700, 3000);
              pet.frame = 0;
            }
          }

          if (pet.action === 'run-right' || pet.action === 'run-left') {
            pet.x += pet.dir * pet.speed * dt;
            if (pet.x >= maxX) {
              pet.x = maxX;
              pet.dir = -1;
              pet.action = 'run-left';
            } else if (pet.x <= minX) {
              pet.x = minX;
              pet.dir = 1;
              pet.action = 'run-right';
            }
          } else {
            pet.x = Math.max(minX, Math.min(maxX, pet.x));
          }
        }

        // Advance sprite sheet animation frame
        const meta = ACTION_META[pet.action];
        pet.frameTimer += dt;
        const frameInterval = 1 / meta.fps;
        if (pet.frameTimer >= frameInterval) {
          pet.frameTimer -= frameInterval;
          pet.frame = (pet.frame + 1) % meta.frames;
        }
      }

      if (renderAccum >= 1 / 36) {
        renderAccum = 0;
        setTick((t) => (t + 1) & 0xffff);
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => {
      window.cancelAnimationFrame(rafId);
      Object.values(audioMapRef.current).forEach((a) => a.pause());
    };
  }, [visible, spriteW]);

  if (!visible) return null;

  const setBubble = (pet: PetRuntime, text: string, durationMs: number) => {
    pet.bubble = text;
    pet.bubbleUntil = performance.now() + durationMs;
    pet.bubbleSeq += 1;
  };

  const spawnHearts = (pet: PetRuntime, count = 3) => {
    const now = performance.now();
    const pool = HEART_EMOJIS[pet.id];
    const next: FloatingHeart[] = [];
    for (let i = 0; i < count; i++) {
      next.push({
        id: `h-${now}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        emoji: pickRandom(pool),
        offsetX: randRange(-26, 26),
        driftX: randRange(-24, 24),
        createdAt: now,
      });
    }
    pet.hearts = [...pet.hearts, ...next].slice(-12);
  };

  const triggerClickVoice = (pet: PetRuntime) => {
    const now = performance.now();
    pet.action = 'jump';
    pet.frame = 0;
    pet.frameTimer = 0;

    if (pet.id === 'nailong') {
      pet.actionUntil = now + 2900;
      setBubble(pet, pickRandom(NAILONG_LAUGH_BUBBLES), 3000);
      playAudioClip('./audio/nailong-laugh.mp3', 'nailong');
    } else {
      pet.actionUntil = now + 1850;
      const isChupi = Math.random() < 0.5;
      const chosen = isChupi
        ? pickRandom(PHOEBE_CHUPI_VOICES)
        : pickRandom(PHOEBE_FEIBA_VOICES);
      setBubble(pet, chosen.bubble, 2200);
      playAudioClip(chosen.src, 'phoebe');
    }
    setTick((t) => (t + 1) & 0xffff);
  };

  const triggerHeadPat = (pet: PetRuntime) => {
    const now = performance.now();
    if (now - pet.lastPatAt < 420) return;
    pet.lastPatAt = now;
    pet.patCount += 1;
    pet.patSquishUntil = now + 260;

    // Switch into cozy patted animation without interrupting an active loud laugh unless idle/walking
    if (!pet.isDragging && !pet.isFalling) {
      pet.action = 'patted';
      pet.actionUntil = now + 1900;
    }

    spawnHearts(pet, 3);
    setBubble(pet, pickRandom(PAT_BUBBLES[pet.id]), 1900);

    // Gentle happy sound feedback on pat
    if (pet.id === 'nailong' && pet.patCount % 3 === 1) {
      playAudioClip('./audio/nailong-smile.mp3', 'nailong', 0.6);
    } else {
      playPop(true, pet.id === 'phoebe' ? 760 + (pet.patCount % 3) * 65 : 520 + (pet.patCount % 3) * 45);
    }

    setTick((t) => (t + 1) & 0xffff);
  };

  const handlePointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    pet: PetRuntime,
  ) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragSessionRef.current = {
      petId: pet.id,
      pointerId: e.pointerId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      lastClientX: e.clientX,
      lastClientY: e.clientY,
      lastMoveTime: performance.now(),
      startPetX: pet.x,
      startPetY: pet.y,
      moved: false,
    };
  };

  const handlePointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    pet: PetRuntime,
  ) => {
    const session = dragSessionRef.current;

    // Case 1: Active Dragging
    if (session && session.petId === pet.id && session.pointerId === e.pointerId) {
      const totalDx = e.clientX - session.startClientX;
      const totalDy = e.clientY - session.startClientY;

      if (!session.moved && Math.hypot(totalDx, totalDy) > 7) {
        session.moved = true;
        pet.isDragging = true;
        pet.isFalling = false;
        pet.action = 'dragged';
        pet.frame = 0;
        pet.frameTimer = 0;
        setBubble(pet, pickRandom(DRAG_BUBBLES[pet.id]), 2400);
      }

      if (session.moved) {
        const now = performance.now();
        const dtMs = Math.max(8, now - session.lastMoveTime);
        const stepDx = e.clientX - session.lastClientX;
        const stepDy = e.clientY - session.lastClientY;

        const maxX = Math.max(20, window.innerWidth - spriteW - 12);
        const maxY = Math.max(80, window.innerHeight - spriteH - 24);

        pet.x = Math.max(12, Math.min(maxX, session.startPetX + totalDx));
        pet.y = Math.max(0, Math.min(maxY, session.startPetY - totalDy));

        pet.vx = Math.max(-720, Math.min(720, (stepDx / dtMs) * 1000));
        pet.vy = Math.max(-600, Math.min(600, (-stepDy / dtMs) * 1000));
        pet.tilt = Math.max(-22, Math.min(22, stepDx * 1.4));

        session.lastClientX = e.clientX;
        session.lastClientY = e.clientY;
        session.lastMoveTime = now;
        setTick((t) => (t + 1) & 0xffff);
      }
      return;
    }

    // Case 2: Hovering over the pet's head without holding mouse button -> Head-patting!
    if (e.buttons === 0 && !pet.isDragging && !pet.isFalling) {
      const rect = e.currentTarget.getBoundingClientRect();
      const localY = e.clientY - rect.top;
      // Top 52% of sprite is the head zone
      if (localY >= 0 && localY <= rect.height * 0.54) {
        if (pet.lastHoverX !== null) {
          const rubDelta = Math.abs(e.clientX - pet.lastHoverX);
          pet.patRubAccum += rubDelta;
          if (pet.patRubAccum >= 34) {
            pet.patRubAccum = 0;
            triggerHeadPat(pet);
          }
        }
        pet.lastHoverX = e.clientX;
      } else {
        pet.lastHoverX = null;
        pet.patRubAccum = 0;
      }
    }
  };

  const handlePointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    pet: PetRuntime,
  ) => {
    const session = dragSessionRef.current;
    if (!session || session.petId !== pet.id || session.pointerId !== e.pointerId) return;

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragSessionRef.current = null;

    if (session.moved) {
      pet.isDragging = false;
      if (pet.y > 2) {
        pet.isFalling = true;
        pet.hasBounced = false;
      } else {
        pet.y = 0;
        pet.vx = 0;
        pet.vy = 0;
        pet.tilt = 0;
        pet.action = 'idle';
        pet.actionUntil = performance.now() + 900;
      }
      setTick((t) => (t + 1) & 0xffff);
    } else {
      // Crisp tap / click -> play voice!
      triggerClickVoice(pet);
    }
  };

  const handlePointerLeave = (pet: PetRuntime) => {
    pet.lastHoverX = null;
    pet.patRubAccum = 0;
  };

  const pets = petsRef.current!;
  const now = performance.now();

  return (
    <div className="pets-runway" aria-label="网站互动桌宠（支持点击发声、摸头、拖拽）">
      {pets.map((pet) => {
        const meta = ACTION_META[pet.action];
        const bgPosX = -(pet.frame * spriteW);
        const bgPosY = -(meta.row * spriteH);
        const isJumping = pet.action === 'jump' && !pet.isDragging;
        const isSquishing = now < pet.patSquishUntil;
        const shadowScale = Math.max(0.28, 1 - pet.y / 380);

        return (
          <div
            key={pet.id}
            className="pet-actor-wrap"
            style={{
              width: spriteW,
              transform: `translate3d(${pet.x.toFixed(1)}px, 0, 0)`,
              zIndex: pet.isDragging ? 65 : 46,
            }}
          >
            {/* Ground shadow stays anchored on the floor and shrinks as pet rises */}
            <span
              className="pet-ground-glow"
              style={{
                transform: `scaleX(${shadowScale.toFixed(2)})`,
                opacity: (shadowScale * 0.9).toFixed(2),
              }}
              aria-hidden="true"
            />

            {/* Elevated pet body container */}
            <div
              className="pet-body-lift"
              style={{
                transform: `translate3d(0, ${(-pet.y).toFixed(1)}px, 0) rotate(${pet.tilt.toFixed(1)}deg)`,
              }}
            >
              {/* Floating Head-Pat Hearts & Sparkles */}
              <div className="pet-hearts-layer" aria-hidden="true">
                {pet.hearts.map((h) => (
                  <motion.span
                    key={h.id}
                    className="pet-heart-particle"
                    initial={{ opacity: 0, x: h.offsetX, y: 12, scale: 0.45 }}
                    animate={{
                      opacity: [0, 1, 1, 0],
                      x: h.offsetX + h.driftX,
                      y: -52,
                      scale: [0.5, 1.15, 0.95],
                    }}
                    transition={{ duration: 0.98, ease: 'easeOut' }}
                  >
                    {h.emoji}
                  </motion.span>
                ))}
              </div>

              {/* Y2K Glowing Speech Bubble */}
              <AnimatePresence>
                {pet.bubble && (
                  <motion.div
                    key={`${pet.id}-bubble-${pet.bubbleSeq}`}
                    className={`pet-bubble pet-bubble--${pet.id}`}
                    initial={{ opacity: 0, y: 10, scale: 0.72 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -8, scale: 0.85 }}
                    transition={{ type: 'spring', stiffness: 420, damping: 22 }}
                  >
                    {pet.bubble}
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Hover Hint Pill */}
              <span className="pet-hover-tag" aria-hidden="true">
                {pet.id === 'nailong'
                  ? '轻点大笑 · 摸头飘爱心 · 按住拎起来 💛'
                  : '轻点语音 · 摸头飘爱心 · 按住拎起来 ✨'}
              </span>

              {/* Clickable + Draggable + Head-Pattable Sprite */}
              <button
                type="button"
                className={`pet-sprite-btn ${isJumping ? 'is-jumping' : ''} ${pet.isDragging ? 'is-dragging' : ''} ${isSquishing ? 'is-squishing' : ''}`}
                onPointerDown={(e) => handlePointerDown(e, pet)}
                onPointerMove={(e) => handlePointerMove(e, pet)}
                onPointerUp={(e) => handlePointerUp(e, pet)}
                onPointerCancel={(e) => handlePointerUp(e, pet)}
                onPointerLeave={() => handlePointerLeave(pet)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    triggerClickVoice(pet);
                  }
                }}
                aria-label={
                  pet.id === 'nailong'
                    ? '奶龙：点击发出魔性大笑，摸头飘爱心，按住可拖拽'
                    : '菲比：点击随机播放菲比丘比或菲八语音，摸头飘爱心，按住可拖拽'
                }
              >
                <div
                  className={`pet-sprite-canvas pet-sprite-canvas--${pet.id}`}
                  style={{
                    width: spriteW,
                    height: spriteH,
                    backgroundImage: `url("${pet.sheetUrl}")`,
                    backgroundSize: `${SHEET_COLS * spriteW}px ${SHEET_ROWS * spriteH}px`,
                    backgroundPosition: `${bgPosX}px ${bgPosY}px`,
                  }}
                />
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
