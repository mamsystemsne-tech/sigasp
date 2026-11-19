#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
TASK_DIR="$ROOT/docs/codex-tasks"
LOG_DIR="$ROOT/.migration/codex-logs"
STATE="$ROOT/.migration/codex-state"

mkdir -p "$LOG_DIR" "$(dirname "$STATE")"

START="${1:-000}"
END="${2:-050}"

echo "Codex migration orchestrator"
echo "ROOT=$ROOT"
echo "TASKS=$START..$END"

for n in $(seq -w "$START" "$END"); do
  file="$(find "$TASK_DIR" -maxdepth 1 -type f -name "TASK-${n}-*.md" | sort | head -1 || true)"
  if [[ -z "$file" ]]; then
    echo "ERROR: TASK-${n} not found"
    exit 1
  fi

  echo
  echo "============================================================"
  echo "TASK-${n}: $file"
  echo "============================================================"

  printf '%s\n' "TASK-${n} START $(date -Iseconds)" >> "$LOG_DIR/execution.log"
  printf '%s\n' "TASK-${n}" > "$STATE"

  echo "Prompt file: $file"
  echo "Execute the prompt with Codex, validate its acceptance criteria,"
  echo "then rerun this orchestrator for the next task."
  echo "The script intentionally does NOT auto-apply LLM-generated changes."

  printf '%s\n' "TASK-${n} HANDOFF $(date -Iseconds)" >> "$LOG_DIR/execution.log"
  break
done
