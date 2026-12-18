#!/usr/bin/env bash
# Differential captures of the shipped Claude Code CLI's first request.
#
#   scripts/capture/claude-code.sh <out-dir> [variant ...]
#
# Each variant runs `claude -p` once in a throwaway git project, against the
# local capture server, with an isolated HOME, config dir and git identity, so
# nothing from the operator's own setup (memory, CLAUDE.md, skills, git name)
# leaks into the request. Compare variants with
#   node scripts/summarize-capture.ts <a>/001-anthropic.json --diff <b>/001-anthropic.json
#
# Captures contain Anthropic's prompt text: keep <out-dir> outside the
# repository and publish only derived structure.
set -euo pipefail

out=${1:?usage: claude-code.sh <out-dir> [variant ...]}
shift
mkdir -p "$out"
out=$(cd "$out" && pwd)  # each variant runs from a temp project, so the output path must be absolute
variants=("$@")
[ ${#variants[@]} -eq 0 ] && variants=(default)

repo=$(cd "$(dirname "$0")/../.." && pwd)
# Claude Code refuses to load CLAUDE.md from inside an agent session's
# scratchpad, so the throwaway projects live in a fresh temp dir of their own.
workroot=$(mktemp -d "${TMPDIR:-/tmp}/harnessviz-capture.XXXXXX")
claude_bin=$(command -v claude)
port=${CAPTURE_PORT:-8787}

make_project() { # $1 = dir, $2 = with CLAUDE.md (yes/no), $3 = git (yes/no)
  rm -rf "$1" && mkdir -p "$1"
  printf 'export const add = (a, b) => a + b;\n' > "$1/index.js"
  [ "$2" = yes ] && printf '# Demo project\n\nUse pnpm. Run tests with pnpm test.\n' > "$1/CLAUDE.md"
  if [ "$3" = yes ]; then
    git -C "$1" init -q -b main
    git -C "$1" -c user.name=demo -c user.email=demo@example.invalid add -A
    git -C "$1" -c user.name=demo -c user.email=demo@example.invalid commit -qm init
  fi
}

run_variant() {
  local name=$1 dir="$out/$1" work="$workroot/$1"
  local claude_md=yes git=yes interactive=no direct=no
  local -a args=(-p "hello")
  local -a envs=()
  case $name in
    default) ;;
    no-claude-md) claude_md=no ;;
    no-git) git=no ;;
    plan-mode) args+=(--permission-mode plan) ;;
    auto-mode) args+=(--permission-mode auto) ;;
    bypass) args+=(--permission-mode bypassPermissions) ;;
    append-prompt) args+=(--append-system-prompt "Always answer in haiku.") ;;
    custom-prompt) args+=(--system-prompt "You are a terse assistant.") ;;
    output-style) args+=(--settings '{"outputStyle":"Explanatory"}') ;;
    mcp) args+=(--mcp-config "{\"mcpServers\":{\"demo\":{\"command\":\"node\",\"args\":[\"$repo/scripts/capture/demo-mcp-server.ts\"]}}}") ;;
    no-memory) envs+=(CLAUDE_CODE_DISABLE_AUTO_MEMORY=1) ;;
    sonnet) args+=(--model sonnet) ;;
    haiku) args+=(--model haiku) ;;
    interactive) interactive=yes ;;
    direct) direct=yes ;;
    *) echo "unknown variant: $name" >&2; return 1 ;;
  esac
  if [ "$direct" = yes ] && [ "${HV_CAPTURE_DIRECT:-}" != 1 ]; then
    echo "direct: skipped; set HV_CAPTURE_DIRECT=1 to make a billed request on your own login" >&2
    failed+=("$name")
    return 0
  fi
  make_project "$work/project" "$claude_md" "$git"
  rm -rf "$dir"  # a rerun must not count an earlier run's captures
  mkdir -p "$work/home" "$work/config" "$dir"
  server=""
  if [ "$direct" != yes ]; then  # a direct capture talks to the real API, so it needs no stand-in
    port=$((port + 1))
    node "$repo/scripts/capture-requests.ts" --out "$dir" --port "$port" > "$dir/server.log" 2>&1 &
    server=$!
    trap '[ -n "$server" ] && kill "$server" 2>/dev/null || true' EXIT
    until grep -q capturing "$dir/server.log" 2>/dev/null; do
      kill -0 "$server" 2>/dev/null || { echo "capture server failed ($name)" >&2; cat "$dir/server.log" >&2; return 1; }
      sleep 0.2
    done
  fi
  if [ "$direct" = yes ]; then
    # A real request over a direct connection, on the operator's own login and
    # config, logged by Claude Code itself. It is billed, and the recorded body
    # includes the operator's personal instructions, memory and MCP servers, so
    # it only runs when asked for explicitly. Compare structure only.
    (
      cd "$work/project"
      env -u ANTHROPIC_BASE_URL -u ANTHROPIC_API_KEY CLAUDE_CODE_ENABLE_TELEMETRY=1 OTEL_LOGS_EXPORTER=console \
        OTEL_METRICS_EXPORTER=none OTEL_TRACES_EXPORTER=none OTEL_LOG_RAW_API_BODIES="file:$dir/raw" \
        timeout 120 "$claude_bin" "${args[@]}" < /dev/null > "$dir/stdout.txt" 2> "$dir/stderr.txt" || echo "claude exited $? ($name)" >&2
    )
    local raw
    raw=$(ls "$dir"/raw/*.request.json 2>/dev/null | head -1 || true)
    [ -n "$raw" ] && node -e 'const fs=require("fs");const [i,o]=process.argv.slice(1);fs.writeFileSync(o,JSON.stringify({method:"POST",url:"/v1/messages",headers:{},body:JSON.parse(fs.readFileSync(i,"utf8"))},null,2))' "$raw" "$dir/001-anthropic.json"
  elif [ "$interactive" = yes ]; then
    # Seed the fresh config so the TUI skips onboarding, key approval and the
    # trust dialog, then drive two turns through tmux.
    local key=sk-ant-capture-dummy-0000000000000000 proj
    proj=$(cd "$work/project" && pwd -P)
    node -e 'const [p,k,d]=process.argv.slice(1);require("fs").writeFileSync(p,JSON.stringify({hasCompletedOnboarding:true,theme:"dark",customApiKeyResponses:{approved:[k.slice(-20)],rejected:[]},projects:{[d]:{hasTrustDialogAccepted:true,hasCompletedProjectOnboarding:true}}}))' \
      "$work/config/.claude.json" "$key" "$proj"
    tmux new-session -d -s "hvcap-$name" -x 200 -y 50 -c "$proj" \
      env -i PATH="$PATH" HOME="$work/home" TERM=xterm-256color \
      CLAUDE_CONFIG_DIR="$work/config" GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 \
      ANTHROPIC_BASE_URL="http://127.0.0.1:$port" ANTHROPIC_API_KEY="$key" \
      DISABLE_TELEMETRY=1 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 DISABLE_AUTOUPDATER=1 "$claude_bin"
    sleep 8
    tmux send-keys -t "hvcap-$name" "hello" Enter
    sleep 10
    tmux send-keys -t "hvcap-$name" "and again" Enter
    sleep 10
    tmux capture-pane -t "hvcap-$name" -p > "$dir/screen.txt"
    tmux kill-session -t "hvcap-$name"
  else
  (
    cd "$work/project"
    env -i PATH="$PATH" HOME="$work/home" TERM=dumb \
      CLAUDE_CONFIG_DIR="$work/config" GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1 \
      ANTHROPIC_BASE_URL="http://127.0.0.1:$port" ANTHROPIC_API_KEY=sk-ant-capture-dummy \
      DISABLE_TELEMETRY=1 CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC=1 DISABLE_AUTOUPDATER=1 \
      ${envs[@]+"${envs[@]}"} timeout 120 "$claude_bin" "${args[@]}" > "$dir/stdout.txt" 2> "$dir/stderr.txt" || echo "claude exited $? ($name)" >&2
  )
  fi
  if [ -n "$server" ]; then
    kill "$server" 2>/dev/null || true
    trap - EXIT
    wait "$server" 2>/dev/null || true
  fi
  local n
  n=$(ls "$dir" | grep -c '^[0-9]' || true)
  echo "$name: $n request(s)"
  [ "$n" -gt 0 ] || failed+=("$name")
}

failed=()

"$claude_bin" --version > "$out/VERSION" 2>&1 || true
for v in "${variants[@]}"; do run_variant "$v"; done
if [ ${#failed[@]} -gt 0 ]; then
  echo "no requests captured for: ${failed[*]} (see stderr.txt in each variant's directory)" >&2
  exit 1
fi
