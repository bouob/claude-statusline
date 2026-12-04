/** Normalized data for segments to consume */
export interface StatusData {
  model: {
    id: string;
    displayName: string;
  };
  context: {
    usedPercentage: number;
  };
  session: {
    durationMs: number;
    costUsd: number;
    linesAdded: number;
    linesRemoved: number;
  };
  workspace: {
    currentDir: string;
    projectDir: string;
    projectName: string;
    gitWorktree?: string;
  };
  effort?: { level: string };
  thinking?: { enabled: boolean };
  agent?: { name: string };
  pr?: { number: number; url?: string; reviewState?: string };
  fastMode?: boolean;
  promptCache?: PromptCache;
  // Each window may be absent on its own: verified Ultra accounts have no
  // five-hour window, and Claude Code drops a window once it resets.
  rateLimits?: {
    fiveHour?: RateLimitWindow;
    sevenDay?: RateLimitWindow;
  };
}

export interface PromptCache {
  warm: boolean;
  cachingObserved: boolean;
  /** Epoch seconds; null when the last response reported no cache tokens */
  expiresAt: number | null;
  /** 0..1; null while no input tokens were counted */
  hitRatio: number | null;
  recacheTokensIfCold: number | null;
}

export interface RateLimitWindow {
  usedPercentage: number;
  /** Epoch seconds (stdin) or ISO string (OAuth usage endpoint) */
  resetsAt: string | number | null;
}

export type VisualMode = 'normal' | 'warning' | 'critical' | 'rainbow';

export interface SegmentOutput {
  text: string;
  width: number;
}

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export type ColorDepth = '16' | '256' | 'truecolor';
