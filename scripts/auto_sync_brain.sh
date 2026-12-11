#!/bin/sh
# @purpose: Đồng bộ auto_memory/brain_outbox.md & kit_proposals.md sang Kho Trung Tâm Bộ Não Thứ Hai (macOS/Linux, fail-safe luôn exit 0)

sync_brain() {
  ROOT="$(pwd)"
  PROJ_NAME="$(basename "$ROOT")"
  SAFE_PROJ="$(printf "%s" "$PROJ_NAME" | sed 's/[^a-zA-Z0-9_-]/_/g')"
  OUTBOX="$ROOT/auto_memory/brain_outbox.md"
  PROP="$ROOT/auto_memory/kit_proposals.md"

  clean_body() {
    [ -f "$1" ] || return 0
    sed 's/<!--.*-->//g' "$1" | grep -Ev '^[[:space:]]*$|^[[:space:]]*#[[:space:]]*(BRAIN OUTBOX|KIT PROPOSALS)|^[[:space:]]*>' || true
  }

  OUTBOX_BODY="$(clean_body "$OUTBOX")"
  PROP_BODY="$(clean_body "$PROP")"
  [ -z "$OUTBOX_BODY" ] && [ -z "$PROP_BODY" ] && return 0

  BRAIN_ROOT=""
  if [ -d "$ROOT/_second_brain" ]; then
    BRAIN_ROOT="$ROOT/_second_brain"
  elif [ -n "$AI_SECOND_BRAIN_PATH" ] && [ -d "$AI_SECOND_BRAIN_PATH" ]; then
    BRAIN_ROOT="$AI_SECOND_BRAIN_PATH"
  elif [ -f "$HOME/.ai_second_brain_path" ]; then
    CAND="$(cat "$HOME/.ai_second_brain_path" | tr -d '\r\n')"
    [ -d "$CAND" ] && BRAIN_ROOT="$CAND"
  fi

  if [ -z "$BRAIN_ROOT" ]; then
    echo "⚠️ [Second Brain] Chưa kết nối Kho Trung Tâm — bỏ qua đồng bộ (commit vẫn thành công)."
    return 0
  fi

  mkdir -p "$BRAIN_ROOT/01_PLAYBOOKS" "$BRAIN_ROOT/02_PROJECTS" "$BRAIN_ROOT/03_KIT_PROPOSALS"
  STAMP="$(date '+%Y-%m-%d %H:%M')"
  SLUG="$(date '+%Y%m%d_%H%M')"

  if [ -n "$OUTBOX_BODY" ]; then
    TARGET="$(grep -o 'TARGET:[[:space:]]*[a-zA-Z0-9_:-]*' "$OUTBOX" 2>/dev/null | head -n 1 | sed 's/TARGET:[[:space:]]*//')"
    [ -z "$TARGET" ] && TARGET="playbook:bugs-lessons"
    if [ "$TARGET" = "project" ]; then
      DEST="$BRAIN_ROOT/02_PROJECTS/$SAFE_PROJ.md"
    else
      PB="$(printf "%s" "$TARGET" | sed 's/^playbook://' | sed 's/[^a-zA-Z0-9_-]/-/g')"
      [ -z "$PB" ] && PB="bugs-lessons"
      DEST="$BRAIN_ROOT/01_PLAYBOOKS/$PB.md"
    fi
    printf "\n### %s — Từ [[%s]]\n%s\n" "$STAMP" "$SAFE_PROJ" "$OUTBOX_BODY" >> "$DEST"
    cat << 'EOF' > "$OUTBOX"
# BRAIN OUTBOX — HỘP THƯ GỬI KIẾN THỨC SANG BỘ NÃO THỨ HAI
> Tự động chuyển sang `_second_brain/` sau mỗi `git commit` thành công rồi dọn sạch. Chỉ ghi 3–7 gạch đầu dòng tinh túy kèm `[[Chủ_Đề]]` và `[[Tên_Dự_Án]]`.
<!-- TARGET: playbook:bugs-lessons -->
EOF
  fi

  if [ -n "$PROP_BODY" ]; then
    PFILE="$BRAIN_ROOT/03_KIT_PROPOSALS/${SLUG}_${SAFE_PROJ}.md"
    printf "# ĐỀ XUẤT NÂNG CẤP AI STARTER KIT PRO\n- **Nguồn dự án:** [[%s]]\n- **Thời điểm:** %s\n- **Trạng thái:** PENDING_REVIEW\n\n%s\n" "$SAFE_PROJ" "$STAMP" "$PROP_BODY" > "$PFILE"
    cat << 'EOF' > "$PROP"
# KIT PROPOSALS — HÒM ĐỀ XUẤT CẢI TIẾN NGƯỢC VỀ AI STARTER KIT PRO
> Tự động chuyển sang `_second_brain/03_KIT_PROPOSALS/` sau mỗi `git commit` rồi dọn sạch. Chỉ ghi cải tiến dùng chung cho NHIỀU dự án.
EOF
  fi

  INDEX_FILE="$BRAIN_ROOT/00_BRAIN_INDEX.md"
  TMP_INDEX="${INDEX_FILE}.tmp"
  {
    printf "# BỘ NÃO THỨ HAI — MỤC LỤC TỔNG (SECOND BRAIN INDEX)\n"
    printf "> **Luật Quota-Safe:** AI chỉ đọc file này trước, rồi mở tối đa 1–2 file khớp bài toán.\n\n"
    printf "## 0. Hồ sơ Founder & Gu làm việc\n"
    printf -- "- [[00_MY_PROFILE]] (\`00_MY_PROFILE.md\`) — Vai trò, gu UI/UX mặc định, stack ưu tiên & nguyên tắc sắt\n\n"
    printf "## 1. Bí kíp tái sử dụng (\`01_PLAYBOOKS/\`)\n"
    for f in "$BRAIN_ROOT/01_PLAYBOOKS/"*.md; do [ -f "$f" ] && printf -- "- [[%s]] (\`01_PLAYBOOKS/%s\`)\n" "$(basename "$f" .md)" "$(basename "$f")"; done
    printf "\n## 2. Hồ sơ dự án (\`02_PROJECTS/\`)\n"
    for f in "$BRAIN_ROOT/02_PROJECTS/"*.md; do [ -f "$f" ] && printf -- "- [[%s]] (\`02_PROJECTS/%s\`)\n" "$(basename "$f" .md)" "$(basename "$f")"; done
    printf "\n## 3. Hòm Sáng Kiến Nâng Cấp AI Starter Kit Pro (\`03_KIT_PROPOSALS/\`)\n"
    for f in "$BRAIN_ROOT/03_KIT_PROPOSALS/"*.md; do [ -f "$f" ] && printf -- "- \`03_KIT_PROPOSALS/%s\`\n" "$(basename "$f")"; done
  } > "$TMP_INDEX"
  if [ -f "$INDEX_FILE" ] && cmp -s "$TMP_INDEX" "$INDEX_FILE"; then
    rm -f "$TMP_INDEX"
  else
    mv "$TMP_INDEX" "$INDEX_FILE"
  fi
}

sync_brain || echo "⚠️ [Second Brain] Lỗi nhẹ khi đồng bộ — bỏ qua (commit vẫn an toàn)."
exit 0
