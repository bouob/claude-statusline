import { basename } from 'node:path';
import type { StatusData, RateLimitWindow, PromptCache } from '../types.js';

/** Parse real Claude Code stdin JSON into normalized StatusData */
export function parseInput(raw: string): StatusData | null {
  try {
    const d = JSON.parse(raw);
    if (!d || typeof d !== 'object') return null;

    const projectDir = String(d.workspace?.project_dir ?? d.cwd ?? '');

    return {
      model: {
        id: String(d.model?.id ?? 'unknown'),
        displayName: String(d.model?.display_name ?? 'Unknown'),
      },
      context: {
        usedPercentage: Number(d.context_window?.used_percentage ?? 0),
      },
      session: {
        durationMs: Number(d.cost?.total_duration_ms ?? 0),
        costUsd: Number(d.cost?.total_cost_usd ?? 0),
        linesAdded: Number(d.cost?.total_lines_added ?? 0),
        linesRemoved: Number(d.cost?.total_lines_removed ?? 0),
      },
      workspace: {
        currentDir: String(d.workspace?.current_dir ?? d.cwd ?? ''),
        projectDir,
        projectName: basename(projectDir) || '',
        gitWorktree: typeof d.workspace?.git_worktree === 'string' && d.workspace.git_worktree
          ? d.workspace.git_worktree
          // Top-level worktree object from --worktree sessions (CC 2.1.200+)
          : typeof d.worktree?.name === 'string' && d.worktree.name
            ? d.worktree.name
            : undefined,
      },
      effort: typeof d.effort?.level === 'string' && d.effort.level
        ? { level: d.effort.level }
        : undefined,
      thinking: typeof d.thinking?.enabled === 'boolean'
        ? { enabled: d.thinking.enabled }
        : undefined,
      agent: typeof d.agent?.name === 'string' && d.agent.name
        ? { name: d.agent.name }
        : undefined,
      pr: typeof d.pr?.number === 'number'
        ? {
            number: d.pr.number,
            url: typeof d.pr.url === 'string' ? d.pr.url : undefined,
            reviewState: typeof d.pr.review_state === 'string' ? d.pr.review_state : undefined,
          }
        : undefined,
      fastMode: typeof d.fast_mode === 'boolean' ? d.fast_mode : undefined,
      promptCache: parsePromptCache(d.prompt_cache),
      rateLimits: parseRateLimits(d.rate_limits),
    };
  } catch {
    return null;
  }
}

function numOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

// Present after the main conversation's first API response (CC 2.1.251+).
function parsePromptCache(pc: unknown): PromptCache | undefined {
  if (!pc || typeof pc !== 'object') return undefined;
  const p = pc as Record<string, unknown>;
  return {
    warm: p.warm === true,
    cachingObserved: p.caching_observed === true,
    expiresAt: numOrNull(p.expires_at),
    hitRatio: numOrNull(p.hit_ratio),
    recacheTokensIfCold: numOrNull(p.recache_tokens_if_cold),
  };
}

function parseWindow(w: unknown): RateLimitWindow | undefined {
  if (!w || typeof w !== 'object') return undefined;
  const win = w as { used_percentage?: unknown; resets_at?: unknown };
  if (win.used_percentage == null) return undefined;
  const pct = Number(win.used_percentage);
  if (!Number.isFinite(pct)) return undefined;
  const reset = win.resets_at;
  return {
    usedPercentage: pct,
    resetsAt: typeof reset === 'number' || typeof reset === 'string' ? reset : null,
  };
}

function parseRateLimits(rl: unknown): StatusData['rateLimits'] {
  if (!rl || typeof rl !== 'object') return undefined;
  const r = rl as { five_hour?: unknown; seven_day?: unknown };
  const fiveHour = parseWindow(r.five_hour);
  const sevenDay = parseWindow(r.seven_day);
  if (!fiveHour && !sevenDay) return undefined;
  return { fiveHour, sevenDay };
}
