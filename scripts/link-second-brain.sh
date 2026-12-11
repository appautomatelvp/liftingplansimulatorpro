#!/bin/sh
# @purpose: Khởi tạo & nối Kho Trung Tâm Bộ Não Thứ Hai (macOS/Linux symlink), cập nhật .gitignore và cài Git post-commit hook
set -e

BRAIN_PATH="$1"
CONFIG_FILE="$HOME/.ai_second_brain_path"

if [ -z "$BRAIN_PATH" ]; then
  if [ -n "$AI_SECOND_BRAIN_PATH" ]; then
    BRAIN_PATH="$AI_SECOND_BRAIN_PATH"
  elif [ -f "$CONFIG_FILE" ]; then
    BRAIN_PATH="$(cat "$CONFIG_FILE" | tr -d '\r\n')"
  fi
fi
if [ -z "$BRAIN_PATH" ]; then
  BRAIN_PATH="$HOME/SecondBrain"
fi

if [ ! -f "$CONFIG_FILE" ] || [ -n "$1" ]; then
  printf "%s\n" "$BRAIN_PATH" > "$CONFIG_FILE"
fi

mkdir -p "$BRAIN_PATH/01_PLAYBOOKS" "$BRAIN_PATH/02_PROJECTS" "$BRAIN_PATH/03_KIT_PROPOSALS/_applied"

seed_playbook() {
  fp="$BRAIN_PATH/01_PLAYBOOKS/$1"
  if [ ! -f "$fp" ]; then
    printf "# Playbook: %s\n\n> %s\n" "$2" "$3" > "$fp"
  fi
}

seed_playbook "architecture.md" "Kiến trúc & Tổ chức Code" "Các mẫu kiến trúc tái sử dụng. Tags: #kien-truc"
seed_playbook "3d-canvas.md" "3D, Three.js & Gemini Canvas" "Kinh nghiệm 3D & ghép module Canvas. Tags: #3d-canvas"
seed_playbook "deploy-cloud.md" "Deploy, Cloudflare, Vercel & Firebase" "Kinh nghiệm hosting, quota & bảo mật. Tags: #deploy-cloud"
seed_playbook "bugs-lessons.md" "Nguyên nhân gốc các lỗi khó" "Nguyên nhân gốc & cách xử lý dứt điểm. Tags: #loi-kho"
seed_playbook "ui-ux.md" "Giao diện, Mobile & Báo cáo" "Mẫu UI/UX, bảng biểu, PDF/Excel. Tags: #ui-ux"

PROFILE_FILE="$BRAIN_PATH/00_MY_PROFILE.md"
if [ ! -f "$PROFILE_FILE" ]; then
  cat << 'EOF' > "$PROFILE_FILE"
# HỒ SƠ FOUNDER & GU LÀM VIỆC DÙNG CHUNG (00_MY_PROFILE)
> AI đọc file này khi khởi tạo dự án mới hoặc dựng UI/tính năng mới để khớp 100% phong cách của Founder (giữ gọn <= 40 dòng).

## 1. Vai trò & Cách giao tiếp
- Founder không chuyên lập trình; trả lời tiếng Việt ngắn gọn, trực diện.
- Khi gặp thuật ngữ kỹ thuật, kèm 1 câu ví von đời thường dễ hiểu.

## 2. Gu thiết kế UI/UX mặc định
- Giao diện gọn, hiện đại, mobile-first (nút bấm >= 44px), số liệu thẳng hàng `tabular-nums`.
- Ưa thích 3 phong cách chính: (a) Dashboard thẻ sạch rõ số liệu, (b) Bảng quản lý dễ lọc/tìm nhanh, (c) Không gian 3D/mô phỏng trực quan ít rối chữ.

## 3. Hạ tầng & Stack ưu tiên
- Ưu tiên gói miễn phí: Cloudflare Pages / Vercel + Firebase Spark.
- Công nghệ ưa dùng: React + Vite + Tailwind CSS, hoặc Three.js cho app 3D.

## 4. Quy chuẩn bản quyền / Footer / Liên hệ (Founder tự điền 1 lần)
- Tên hiển thị / Thương hiệu: `[Điền tên thương hiệu hoặc để trống]`
- Dòng Footer mặc định: `[VD: © 2026 TenThuongHieu]`
- Kênh liên hệ hỗ trợ: `[Điền email/Zalo hỗ trợ công khai nếu cần]`

## 5. Nguyên tắc sắt
- Ưu tiên an toàn dữ liệu và bảo toàn dữ liệu cũ (Backward-Compatible).
- Không tự ý `git push` hoặc deploy; không vá đè lỗi phức tạp quá 2 lần.
EOF
fi

BRAIN_GI="$BRAIN_PATH/.gitignore"
if [ ! -f "$BRAIN_GI" ]; then
  printf ".obsidian/workspace.json\n.obsidian/workspace-mobile.json\n.trash/\n.DS_Store\nThumbs.db\n" > "$BRAIN_GI"
fi
if command -v git >/dev/null 2>&1 && [ ! -d "$BRAIN_PATH/.git" ]; then
  (cd "$BRAIN_PATH" && git init -b main >/dev/null 2>&1 && git add -A >/dev/null 2>&1 && git commit -m "Khoi tao Second Brain V8.2" >/dev/null 2>&1) || true
fi

PROJ_ROOT="$(pwd)"
PROJ_NAME="$(basename "$PROJ_ROOT")"
SAFE_PROJ="$(printf "%s" "$PROJ_NAME" | sed 's/[^a-zA-Z0-9_-]/_/g')"

if [ ! -f "$PROJ_ROOT/scripts/manual_khoi_tao.ps1" ]; then
  PROJ_NOTE="$BRAIN_PATH/02_PROJECTS/$SAFE_PROJ.md"
  if [ ! -f "$PROJ_NOTE" ]; then
    printf "# Dự án: %s\n> Kết nối Bộ Não Thứ Hai: %s | Liên kết: [[%s]]\n\n## 1. Mục tiêu & Tech Stack\n- Thư mục cục bộ: \`%s\`\n\n## 2. Module hay & Kinh nghiệm tái sử dụng\n" "$PROJ_NAME" "$(date +%Y-%m-%d)" "$SAFE_PROJ" "$PROJ_NAME" > "$PROJ_NOTE"
  fi
fi

# Cập nhật 00_BRAIN_INDEX.md (chỉ ghi khi nội dung đổi)
INDEX_FILE="$BRAIN_PATH/00_BRAIN_INDEX.md"
TMP_INDEX="${INDEX_FILE}.tmp"
{
  printf "# BỘ NÃO THỨ HAI — MỤC LỤC TỔNG (SECOND BRAIN INDEX)\n"
  printf "> **Luật Quota-Safe:** AI chỉ đọc file này trước, rồi mở tối đa 1–2 file khớp bài toán.\n\n"
  printf "## 0. Hồ sơ Founder & Gu làm việc\n"
  printf -- "- [[00_MY_PROFILE]] (\`00_MY_PROFILE.md\`) — Vai trò, gu UI/UX mặc định, stack ưu tiên & nguyên tắc sắt\n\n"
  printf "## 1. Bí kíp tái sử dụng (\`01_PLAYBOOKS/\`)\n"
  for f in "$BRAIN_PATH/01_PLAYBOOKS/"*.md; do
    [ -f "$f" ] || continue
    bn="$(basename "$f" .md)"
    printf -- "- [[%s]] (\`01_PLAYBOOKS/%s.md\`)\n" "$bn" "$bn"
  done
  printf "\n## 2. Hồ sơ dự án (\`02_PROJECTS/\`)\n"
  for f in "$BRAIN_PATH/02_PROJECTS/"*.md; do
    [ -f "$f" ] || continue
    bn="$(basename "$f" .md)"
    printf -- "- [[%s]] (\`02_PROJECTS/%s.md\`)\n" "$bn" "$bn"
  done
  printf "\n## 3. Hòm Sáng Kiến Nâng Cấp AI Starter Kit Pro (\`03_KIT_PROPOSALS/\`)\n"
  found_prop=0
  for f in "$BRAIN_PATH/03_KIT_PROPOSALS/"*.md; do
    [ -f "$f" ] || continue
    found_prop=1
    printf -- "- \`03_KIT_PROPOSALS/%s\`\n" "$(basename "$f")"
  done
  [ "$found_prop" -eq 0 ] && printf -- "- _(Chưa có đề xuất chờ duyệt)_\n"
} > "$TMP_INDEX"
if [ -f "$INDEX_FILE" ] && cmp -s "$TMP_INDEX" "$INDEX_FILE"; then
  rm -f "$TMP_INDEX"
else
  mv "$TMP_INDEX" "$INDEX_FILE"
fi

# Nối symlink _second_brain
if [ -L "$PROJ_ROOT/_second_brain" ] || [ ! -e "$PROJ_ROOT/_second_brain" ]; then
  ln -sfn "$BRAIN_PATH" "$PROJ_ROOT/_second_brain"
  echo "  [+] Đã tạo symlink: _second_brain -> $BRAIN_PATH"
else
  echo "⚠️ '_second_brain' là thư mục thật, giữ nguyên."
fi

# Cập nhật .gitignore
GITIGNORE="$PROJ_ROOT/.gitignore"
touch "$GITIGNORE"
for entry in "_second_brain/" "auto_memory/brain_outbox.md" "auto_memory/kit_proposals.md"; do
  if ! grep -Fq "$entry" "$GITIGNORE" 2>/dev/null; then
    printf "%s\n" "$entry" >> "$GITIGNORE"
  fi
done

# Cài Git post-commit hook
if [ -d "$PROJ_ROOT/.git/hooks" ]; then
  HOOK="$PROJ_ROOT/.git/hooks/post-commit"
  if [ ! -f "$HOOK" ]; then
    cat << 'EOF' > "$HOOK"
#!/bin/sh
if [ -f "scripts/auto_sync_brain.sh" ]; then
  sh scripts/auto_sync_brain.sh || true
fi
exit 0
EOF
    chmod +x "$HOOK"
  elif ! grep -Fq "auto_sync_brain" "$HOOK"; then
    printf '\n[ -f "scripts/auto_sync_brain.sh" ] && sh scripts/auto_sync_brain.sh || true\n' >> "$HOOK"
    chmod +x "$HOOK"
  fi
fi

echo "✅ Đã kết nối dự án '$PROJ_NAME' với Bộ Não Thứ Hai: $BRAIN_PATH"
