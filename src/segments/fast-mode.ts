import type { Segment, SegmentContext } from './base.js';
import type { SegmentOutput } from '../types.js';
import { colorize } from '../color/ansi.js';
import { COLORS } from '../color/palette.js';

export const fastModeSegment: Segment = {
  name: 'fast',
  render(ctx: SegmentContext): SegmentOutput | null {
    if (!ctx.data.fastMode) return null;
    const raw = 'fast';
    return { text: colorize(raw, COLORS.orange, ctx.colorDepth), width: raw.length };
  },
};
