import type { Segment, SegmentContext } from './base.js';
import type { SegmentOutput, RGB } from '../types.js';
import { colorize } from '../color/ansi.js';

// Under this many seconds left, the countdown turns to the warning color.
const EXPIRY_WARN_SECONDS = 5 * 60;

function formatRemaining(seconds: number): string {
  const min = Math.floor(seconds / 60);
  if (min >= 60) return `${Math.floor(min / 60)}h${min % 60}m`;
  if (min > 0) return `${min}m`;
  return `${Math.max(0, Math.floor(seconds))}s`;
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}k`;
  return String(n);
}

function piece(raw: string, color: RGB, ctx: SegmentContext): SegmentOutput {
  return { text: colorize(raw, color, ctx.colorDepth), width: raw.length };
}

export const promptCacheSegment: Segment = {
  name: 'prompt-cache',
  render(ctx: SegmentContext): SegmentOutput | null {
    const pc = ctx.data.promptCache;
    if (!pc || !pc.cachingObserved) return null;

    const cfg = ctx.config.segments['prompt-cache'];
    const showHitRatio = cfg?.showHitRatio ?? true;
    const showExpiry = cfg?.showExpiry ?? true;
    const parts: SegmentOutput[] = [piece('cache', ctx.theme.dimmed, ctx)];

    if (showHitRatio && pc.hitRatio !== null) {
      parts.push(piece(`${Math.round(pc.hitRatio * 100)}%`, ctx.theme.secondary, ctx));
    }

    const left = pc.expiresAt !== null ? pc.expiresAt - Date.now() / 1000 : null;
    if (!pc.warm || left === null || left <= 0) {
      // Cold: the next request re-writes the prefix; show how much that costs.
      const cost = pc.recacheTokensIfCold !== null ? ` ${formatTokens(pc.recacheTokensIfCold)}` : '';
      parts.push(piece(`cold${cost}`, ctx.theme.warning, ctx));
    } else if (showExpiry) {
      const color = left < EXPIRY_WARN_SECONDS ? ctx.theme.warning : ctx.theme.primary;
      parts.push(piece(formatRemaining(left), color, ctx));
    }

    return {
      text: parts.map((p) => p.text).join(' '),
      width: parts.reduce((sum, p) => sum + p.width, 0) + parts.length - 1,
    };
  },
};
