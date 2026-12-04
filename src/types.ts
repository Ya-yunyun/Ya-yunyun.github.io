export type PersonaId =
  | 'daiyu'
  | 'corporate'
  | 'unhinged'
  | 'debater'
  | 'standup'
  | 'cold';

export type FirepowerLevel = 1 | 2 | 3 | 4;

export type SceneType =
  | 'workplace_pie'
  | 'family_nag'
  | 'moral_kidnap'
  | 'nitpick_troll'
  | 'client_absurd'
  | 'excuse_ghosting'
  | 'mansplain_preach'
  | 'humblebrag'
  | 'body_shame'
  | 'lazy_pass'
  | 'general';

export interface PersonaConfig {
  id: PersonaId;
  name: string;
  englishTag: string;
  emoji: string;
  shortDesc: string;
  stampText: string;
  accentColor: string;
  accentBg: string;
  accentText: string;
  shadowColor: string;
  sampleTone: string;
}

export interface PresetPrompt {
  id: string;
  label: string;
  emoji: string;
  scene: SceneType;
  recommendedPersona: PersonaId;
  text: string;
}

export interface ClapbackVariant {
  id: string;
  tacticLabel: string;
  tacticEmoji: string;
  content: string;
  punchline: string;
  metrics: {
    damage: number;
    sarcasm: number;
    elegance: number;
  };
  deliveryTip: string;
}

export interface ClapbackResult {
  id: string;
  createdAt: number;
  targetText: string;
  personaId: PersonaId;
  firepower: FirepowerLevel;
  scene: SceneType;
  sceneLabel: string;
  extractedQuote: string;
  source: 'local' | 'ai';
  variants: ClapbackVariant[];
}

export interface SavedClapbackItem {
  id: string;
  savedAt: number;
  targetText: string;
  personaId: PersonaId;
  firepower: FirepowerLevel;
  sceneLabel: string;
  content: string;
  tacticLabel: string;
  isFavorite: boolean;
}

export interface AiApiSettings {
  enabled: boolean;
  baseUrl: string;
  apiKey: string;
  model: string;
}
