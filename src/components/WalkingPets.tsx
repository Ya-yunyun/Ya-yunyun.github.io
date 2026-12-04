import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';

type PetAction = 'idle' | 'run-right' | 'run-left' | 'wave' | 'jump';

interface PetRuntime {
  id: 'phoebe' | 'nailong';
  name: string;
  sheetUrl: string;
  idleFrames: number;
  x: number;
  dir: 1 | -1;
  speed: number;
  action: PetAction;
  actionUntil: number;
  frame: number;
  frameTimer: number;
  bubble: string | null;
  bubbleUntil: number;
  clickCount: number;
}

const ACTION_META: Record<PetAction, { row: number; defaultFrames: number; fps: number }> = {
  idle: { row: 0, defaultFrames: 6, fps: 6 },
  'run-right': { row: 1, defaultFrames: 8, fps: 11 },
  'run-left': { row: 2, defaultFrames: 8, fps: 11 },
  wave: { row: 3, defaultFrames: 4, fps: 7 },
  jump: { row: 4, defaultFrames: 5, fps: 11 },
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

const NAILONG_BUBBLES = [
  '哈哈哈哈哈！！🤣',
  '咕哈哈哈哈哈！💛',
  '笑死本龙啦哈哈！✨',
];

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
  const spriteW = isCompact ? 76 : 96;
  const spriteH = isCompact ? 82 : 104;

  const petsRef = useRef<PetRuntime[] | null>(null);
  if (!petsRef.current) {
    const w = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const now = performance.now();
    petsRef.current = [
      {
        id: 'phoebe',
        name: '菲比',
        sheetUrl: './pets/phoebe-sheet.webp',
        idleFrames: 6,
        x: Math.max(24, Math.min(w - 140, w * 0.16)),
        dir: 1,
        speed: 68,
        action: 'run-right',
        actionUntil: now + randRange(5000, 9000),
        frame: 0,
        frameTimer: 0,
        bubble: null,
        bubbleUntil: 0,
        clickCount: 0,
      },
      {
        id: 'nailong',
        name: '奶龙',
        sheetUrl: './pets/nailong-sheet.webp',
        idleFrames: 7,
        x: Math.max(130, Math.min(w - 120, w * 0.76)),
        dir: -1,
        speed: 58,
        action: 'run-left',
        actionUntil: now + randRange(4500, 8500),
        frame: 0,
        frameTimer: 0,
        bubble: null,
        bubbleUntil: 0,
        clickCount: 0,
      },
    ];
  }

  const audioMapRef = useRef<Record<string, HTMLAudioElement>>({});

  const playAudioClip = (src: string, petKey: 'phoebe' | 'nailong') => {
    // Pause previous clip for the same pet so rapid clicks stay super crisp
    const prev = audioMapRef.current[petKey];
    if (prev) {
      prev.pause();
      prev.currentTime = 0;
    }
    const audio = new Audio(src);
    audio.volume = petKey === 'nailong' ? 0.85 : 0.92;
    audioMapRef.current[petKey] = audio;
    audio.play().catch(() => {
      // Ignore autoplay restriction edge cases
    });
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
      const maxX = Math.max(24, window.innerWidth - spriteW - 18);
      const minX = 18;

      for (const pet of pets) {
        // Clear expired speech bubble
        if (pet.bubble && now > pet.bubbleUntil) {
          pet.bubble = null;
        }

        // State transitions
        if (now >= pet.actionUntil) {
          if (pet.action === 'jump' || pet.action === 'idle' || pet.action === 'wave') {
            // Resume strolling
            if (Math.random() < 0.35) {
              pet.dir = pet.dir === 1 ? -1 : 1;
            }
            pet.action = pet.dir === 1 ? 'run-right' : 'run-left';
            pet.speed = pet.id === 'phoebe' ? randRange(58, 76) : randRange(50, 66);
            pet.actionUntil = now + randRange(5000, 9500);
            pet.frame = 0;
          } else {
            // Occasional adorable pause (idle or waving)
            const pauseType: PetAction = Math.random() < 0.45 ? 'wave' : 'idle';
            pet.action = pauseType;
            pet.actionUntil = now + randRange(1700, 3000);
            pet.frame = 0;
          }
        }

        // Move while walking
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
          // Keep clamped if window shrinks while paused
          pet.x = Math.max(minX, Math.min(maxX, pet.x));
        }

        // Advance sprite sheet animation frame
        const meta = ACTION_META[pet.action];
        const totalFrames = pet.action === 'idle' ? pet.idleFrames : meta.defaultFrames;
        pet.frameTimer += dt;
        const frameInterval = 1 / meta.fps;
        if (pet.frameTimer >= frameInterval) {
          pet.frameTimer -= frameInterval;
          pet.frame = (pet.frame + 1) % totalFrames;
        }
      }

      // Render smoothly at ~30fps for buttery walking + low CPU cost
      if (renderAccum >= 1 / 32) {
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

  const handlePetClick = (petId: 'phoebe' | 'nailong') => {
    const pets = petsRef.current;
    if (!pets) return;
    const pet = pets.find((p) => p.id === petId);
    if (!pet) return;

    const now = performance.now();
    pet.action = 'jump';
    pet.frame = 0;
    pet.frameTimer = 0;
    pet.clickCount += 1;

    if (petId === 'nailong') {
      pet.actionUntil = now + 2600;
      pet.bubble = pickRandom(NAILONG_BUBBLES);
      pet.bubbleUntil = now + 2900;
      playAudioClip('./audio/nailong-laugh.mp3', 'nailong');
    } else {
      pet.actionUntil = now + 1800;
      // 50/50 random pick between 「菲比丘比」 and 「菲八」
      const isChupi = Math.random() < 0.5;
      const chosen = isChupi
        ? pickRandom(PHOEBE_CHUPI_VOICES)
        : pickRandom(PHOEBE_FEIBA_VOICES);
      pet.bubble = chosen.bubble;
      pet.bubbleUntil = now + 2200;
      playAudioClip(chosen.src, 'phoebe');
    }

    setTick((t) => (t + 1) & 0xffff);
  };

  const pets = petsRef.current!;

  return (
    <div className="pets-runway" aria-label="网站互动桌宠">
      {pets.map((pet) => {
        const meta = ACTION_META[pet.action];
        const bgPosX = -(pet.frame * spriteW);
        const bgPosY = -(meta.row * spriteH);
        const isJumping = pet.action === 'jump';

        return (
          <div
            key={pet.id}
            className="pet-actor-wrap"
            style={{
              width: spriteW,
              transform: `translate3d(${pet.x.toFixed(1)}px, 0, 0)`,
            }}
          >
            {/* Y2K Glowing Speech Bubble on Click */}
            <AnimatePresence>
              {pet.bubble && (
                <motion.div
                  key={`${pet.id}-bubble-${pet.clickCount}`}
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

            {/* Hover hint badge */}
            <span className="pet-hover-tag" aria-hidden="true">
              {pet.id === 'nailong' ? '点我听奶龙大笑 💛' : '点我听菲比语音 ✨'}
            </span>

            {/* Clickable Sprite Character */}
            <button
              type="button"
              className={`pet-sprite-btn ${isJumping ? 'is-jumping' : ''}`}
              onClick={() => handlePetClick(pet.id)}
              aria-label={
                pet.id === 'nailong'
                  ? '点击奶龙发出魔性大笑'
                  : '点击菲比随机播放菲比丘比或菲八语音'
              }
              title={
                pet.id === 'nailong'
                  ? '点我听奶龙大笑！'
                  : '点我随机听菲比丘比 / 菲八！'
              }
            >
              <div
                className={`pet-sprite-canvas pet-sprite-canvas--${pet.id}`}
                style={{
                  width: spriteW,
                  height: spriteH,
                  backgroundImage: `url("${pet.sheetUrl}")`,
                  backgroundSize: `${8 * spriteW}px ${5 * spriteH}px`,
                  backgroundPosition: `${bgPosX}px ${bgPosY}px`,
                }}
              />
              <span className="pet-ground-glow" aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
