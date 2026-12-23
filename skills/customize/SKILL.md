---
name: customize
description: "This skill should be used when the user asks to customize claude-statusline appearance, or mentions: change theme, switch theme, bar style, separator, statusline colors, dracula, nord, catppuccin, hide segment, show segment, rate-limit settings, rainbow settings, responsive."
allowed-tools:
  - Read
  - Write
  - Bash(node *)
  - Bash(COLUMNS=200 node *)
  - AskUserQuestion
user-invocable: true
---

# customize

Customize claude-statusline themes, styles, colors, and segments without manually editing JSON.

## Dispatch on `$ARGUMENTS`

| Condition | Mode |
|-----------|------|
| No arguments | Wizard — interactive step-by-step setup |
| Contains "show", "current", "status", "list" | View — display current config |
| Other text | Quick edit — parse intent and update fields |

---

## Config files

Both files are merged over the defaults, and the project file wins on conflicts. Write to the user-level file unless the user asks for this project only.

1. `./.claude-statusline.json` — project-level
2. `~/.claude/claude-statusline.json` — user-level

The statusline reads these files on every render, so a saved change shows up on the next update. There is nothing to rebuild.

## Valid values

| Field | Values (default first) |
|-------|------------------------|
| `theme` | `default`, `rainbow`, `nord`, `catppuccin`, `dracula`, `gruvbox`, `tokyo-night`, `solarized`, `one-dark`, `monokai` |
| `separator` | `none`, `powerline`, `rounded`, `slash`, `minimal` |
| `barStyle` | `block`, `dot`, `line`, `braille` |
| `colorMode` | `auto`, `16`, `256`, `truecolor` |
| `responsive` | `true`, `false` |
| `layout` | `lines` (`2` or `1`), `line1` and `line2` (arrays of segment names, defaults below) |
| `colors` | `opus`, `sonnet`, `haiku`, `fable`, `mythos`, `progressNormal`, `progressWarning`, `progressCritical`, `progressEmpty`, `gitClean`, `gitDirty`, `worktree`, `project`, `session`, `resetTime`, `pr`, `agent`, `effort` |

Default `line1`: `["model", "effort", "agent", "project", "git", "pr", "worktree", "promotion"]`
Default `line2`: `["context-bar", "session", "rate-limit", "status"]`

An array replaces the default one completely, so write every segment you want to keep. To move a segment, write both lines.

An unknown theme name silently falls back to `default`, so check the spelling before you write.

Color format: `#RGB` or `#RRGGBB` (hex). Validate with `/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/`.

## Segments (12)

`model`, `context-bar`, `session`, `git`, `project`, `worktree`, `rate-limit`, `promotion`, `status`, `pr`, `agent`, `effort`

`pr`, `agent`, and `effort` render only when their stdin field is present (recent Claude Code, approx v2.1.200+).

Each segment supports `enabled: boolean` (default `true`). Some have additional sub-options:

| Segment | Sub-options (default) |
|---------|------------|
| `context-bar` | `width` (20), `showPercentage` (true) |
| `session` | `showCost` (true), `showDuration` (true), `showLines` (false) |
| `rate-limit` | `cacheSeconds` (60), `showFiveHour` (true), `showSevenDay` (true), `showResetTime` (true), `showBar` (true), `barWidth` (8), `barStyle` (`inherit` or any `barStyle` value), `rainbow` (false) |
| `status` | `cacheTtlSeconds` (300) |
| `effort` | `showThinking` (true) |

## Rainbow behavior

The progress bar automatically shifts to rainbow gradient. It also triggers when stdin reports `exceeds_200k_tokens`. Configurable via `rainbow` object:

| Field | Type | Default | Effect |
|-------|------|---------|--------|
| `contextThreshold` | `number` | `90` | Context % that triggers rainbow |
| `onAgent` | `boolean` | `false` | Rainbow during `--agent` sessions (opt-in) |
| `onWorktree` | `boolean` | `false` | Rainbow when in worktree (opt-in) |
| `alwaysOn` | `boolean` | `false` | Force rainbow regardless of context |

---

## Wizard mode (no arguments)

Walk the user through setup step-by-step using AskUserQuestion.

### Step 1: Choose theme

List all ten theme names in your message, then ask via AskUserQuestion. It holds four options, so offer the current theme and three others; the user can type any other name. Skip = keep current.

### Step 2: Choose bar style

Options: block, dot, line, braille.

### Step 3: Choose separator

Values: powerline, rounded, slash, minimal, none. That is one more than AskUserQuestion holds, so ask the same way as in Step 1.

### Step 4: Rate limit settings

Ask whether to show rate-limit segment, 5h/7d/both, show bar and reset time.

### Step 5: Segment visibility

Ask which segments to hide. List all 12 segment names. Skip = keep all enabled.

### Step 6: Custom colors (optional)

Ask if the user wants custom colors. Yes → list color keys to customize. No → skip.

### Step 7: Preview and confirm

Read and merge as in steps 2–4 of Quick edit mode, and leave out every step the user skipped. Show the complete JSON of the file you will write for review. After confirmation, write it and run the check below.

---

## Quick edit mode (with arguments)

### Workflow

1. **Parse intent** from `$ARGUMENTS`
2. **Read both config files** — a missing file is `{}`. If the project file already sets the same field, a user-level change will not show in this project: tell the user and ask which file to edit
3. **Validate** — check against the valid values above
4. **Merge** — change only the specified fields in the file you will write, and keep the rest of that file. Do not copy settings from the other file
5. **Write** — default to `~/.claude/claude-statusline.json`
6. **Check** the result (see below) and report the changed fields

### Intent mapping

| User says | Field |
|-----------|-------|
| `dracula` / `theme dracula` | `theme` |
| `dot` / `bar style dot` | `barStyle` |
| `powerline` / `separator powerline` | `separator` |
| `X + Y + Z` (joined with +) | Auto-detect each value's field |
| `Opus color #FF6B6B` | `colors.opus` |
| `hide git` / `show worktree` / `disable model` | `segments.<name>.enabled` |
| `disable rate-limit` | `segments.rate-limit.enabled = false` |
| `disable 7d` / `disable 5h` | `segments.rate-limit.showSevenDay/showFiveHour` |
| `hide rate-limit bar` / `disable bar` / `text only` | `segments.rate-limit.showBar = false` |
| `hide reset time` | `segments.rate-limit.showResetTime = false` |
| `rate-limit bar width 20` | `segments.rate-limit.barWidth = 20` |
| `hide cost` / `hide duration` | `segments.session.showCost/showDuration` |
| `show lines` / `hide lines` | `segments.session.showLines` |
| `hide pr` / `hide agent` / `hide effort` | `segments.<name>.enabled = false` |
| `hide thinking marker` | `segments.effort.showThinking = false` |
| `hide percentage` | `segments.context-bar.showPercentage = false` |
| `bar width 30` | `segments.context-bar.width = 30` |
| `rainbow always on` / `rainbow off` | `rainbow.alwaysOn` |
| `rainbow threshold 80` | `rainbow.contextThreshold = 80` |
| `responsive off` | `responsive = false` |

Combo syntax: `dracula + dot + powerline` sets three fields at once.

---

## View mode

Read both config files and display the merged result:
- Which of the two files exist
- All non-default settings, and which file each comes from
- Enabled/disabled status for each segment

---

## Check

After any write, render one sample from the project root and compare it with the change you made. A file with invalid JSON is ignored without an error, so if the change is missing, check the JSON first, then whether the project file overrides the user file.

```bash
COLUMNS=200 node "${CLAUDE_SKILL_DIR}/../../dist/index.js" <<'EOF'
{"model":{"id":"claude-opus-5-6","display_name":"Opus 5.6"},"workspace":{"current_dir":".","project_dir":"."},"effort":{"level":"high"},"thinking":{"enabled":true},"agent":{"name":"reviewer"},"pr":{"number":12,"review_state":"approved"},"cost":{"total_cost_usd":1.23,"total_duration_ms":600000,"total_lines_added":120,"total_lines_removed":30},"context_window":{"context_window_size":200000,"used_percentage":42},"rate_limits":{"five_hour":{"used_percentage":23,"resets_at":"2099-01-01T00:00:00Z"},"seven_day":{"used_percentage":41,"resets_at":"2099-01-01T00:00:00Z"}}}
EOF
```

Run it as a single command, without `cd`. Some changes need a different sample: raise `used_percentage` to test a rainbow threshold, and change the model `id` to test the color of another model. `responsive` makes no difference at this width. `git`, `worktree`, `promotion`, and `status` depend on the current state and may be absent.

---

## Implementation notes

- Always Read the config file before Write — the user may have hand-edited it.
- Missing config file means defaults; treat ENOENT as `{}`, not an error.
- Only include fields the user wants to override — omitted fields use theme defaults.
- Pretty-print JSON with 2-space indent for hand-editability.
- Respond in the user's language.
