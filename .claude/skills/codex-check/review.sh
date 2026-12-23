#!/usr/bin/env bash
# 사용: review.sh <이름>   현재 브랜치를 origin/main과 비교해 Codex 리뷰를 받고 docs/codex-review/<이름>.md 에 저장
set -euo pipefail
name="${1:?이름을 적어 주세요}"
cd "$(git rev-parse --show-toplevel)"
out="docs/codex-review/$name.md"
[ ! -e "$out" ] || { echo "이미 있는 이름이에요: $out" >&2; exit 1; }
tool="$(ls -d "$HOME"/.claude/plugins/cache/openai-codex/codex/*/scripts/codex-companion.mjs 2>/dev/null | sort -V | tail -1)" || true
[ -n "$tool" ] || { echo "Codex 플러그인이 없어요" >&2; exit 1; }
git fetch -q origin main
review="$(node "$tool" review --wait --base origin/main)" || { echo "$review"; echo "Codex 리뷰 실패" >&2; exit 1; }
mkdir -p docs/codex-review
printf '# Codex 코드 리뷰: %s\n\n- 커밋: %s\n\n%s\n' "$name" "$(git log --format='%h %s' -1)" "$review" | tee "$out"
