# @purpose: Khởi tạo & nối Kho Trung Tâm Bộ Não Thứ Hai (Obsidian-ready) vào dự án hiện tại bằng Directory Junction (không cần Admin), cập nhật .gitignore và cài Git post-commit hook
param (
    [string]$BrainPath = "",
    [string]$TargetDir = "",
    [switch]$InitOnly,
    [switch]$SaveDefaultPath
)

$ErrorActionPreference = "Stop"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
$ConfigFile = Join-Path $env:USERPROFILE ".ai_second_brain_path"

# 1. Xác định đường dẫn Kho Trung Tâm (ưu tiên: tham số -> biến môi trường -> file cấu hình máy -> mặc định D:\SecondBrain)
if (-not $BrainPath) {
    if ($env:AI_SECOND_BRAIN_PATH) {
        $BrainPath = $env:AI_SECOND_BRAIN_PATH.Trim()
    } elseif (Test-Path $ConfigFile) {
        $cfg = (Get-Content -LiteralPath $ConfigFile -Raw -Encoding UTF8 -ErrorAction SilentlyContinue)
        if ($cfg -and $cfg.Trim()) { $BrainPath = $cfg.Trim() }
    }
}
if (-not $BrainPath) {
    $BrainPath = if (Test-Path "D:\") { "D:\SecondBrain" } else { Join-Path $env:USERPROFILE "SecondBrain" }
}
$BrainPath = $BrainPath.Trim().Trim('"').TrimEnd('\')

if ($SaveDefaultPath -or (-not (Test-Path $ConfigFile))) {
    [IO.File]::WriteAllText($ConfigFile, $BrainPath, $Utf8NoBom)
}

# 2. Khởi tạo cấu trúc Kho Trung Tâm tương thích Obsidian (nếu chưa có)
$PlaybooksDir = Join-Path $BrainPath "01_PLAYBOOKS"
$ProjectsDir  = Join-Path $BrainPath "02_PROJECTS"
$ProposalsDir = Join-Path $BrainPath "03_KIT_PROPOSALS"
$AppliedDir   = Join-Path $ProposalsDir "_applied"

foreach ($d in @($BrainPath, $PlaybooksDir, $ProjectsDir, $ProposalsDir, $AppliedDir)) {
    if (-not (Test-Path $d)) {
        New-Item -ItemType Directory -Path $d -Force | Out-Null
    }
}

$SeedPlaybooks = [ordered]@{
    "architecture.md" = "# Playbook: Kiến trúc & Tổ chức Code`n`n> Các mẫu kiến trúc, tách mô-đun và quyết định thiết kế tái sử dụng cho nhiều dự án. Tags: #kien-truc`n"
    "3d-canvas.md"    = "# Playbook: 3D, Three.js & Gemini Canvas`n`n> Kinh nghiệm tối ưu khung hình, vật lý 3D và ghép module từ Gemini Canvas. Tags: #3d-canvas`n"
    "deploy-cloud.md" = "# Playbook: Deploy, Cloudflare, Vercel & Firebase`n`n> Kinh nghiệm cấu hình hosting, quota Spark, Rules bảo mật và CI/CD. Tags: #deploy-cloud`n"
    "bugs-lessons.md" = "# Playbook: Nguyên nhân gốc các lỗi khó đã giải quyết`n`n> Ghi lại nguyên nhân gốc & cách xử lý dứt điểm để các dự án sau không lặp lại. Tags: #loi-kho`n"
    "ui-ux.md"        = "# Playbook: Giao diện, Mobile, PDF/Excel & Trải nghiệm`n`n> Các mẫu bảng, form, responsive và xuất báo cáo chuẩn. Tags: #ui-ux`n"
}
foreach ($pbName in $SeedPlaybooks.Keys) {
    $pbPath = Join-Path $PlaybooksDir $pbName
    if (-not (Test-Path $pbPath)) {
        [IO.File]::WriteAllText($pbPath, $SeedPlaybooks[$pbName], $Utf8NoBom)
    }
}

# Tạo 00_MY_PROFILE.md (Hồ sơ Founder & Gu làm việc dùng chung cho mọi dự án — KHÔNG ghi đè nếu đã tồn tại)
$ProfilePath = Join-Path $BrainPath "00_MY_PROFILE.md"
if (-not (Test-Path $ProfilePath)) {
    $profileTpl = @"
# HỒ SƠ FOUNDER & GU LÀM VIỆC DÙNG CHUNG (00_MY_PROFILE)
> AI đọc file này khi khởi tạo dự án mới hoặc dựng UI/tính năng mới để khớp 100% phong cách của Founder (giữ gọn <= 40 dòng).

## 1. Vai trò & Cách giao tiếp
- Founder không chuyên lập trình; trả lời tiếng Việt ngắn gọn, trực diện.
- Khi gặp thuật ngữ kỹ thuật, kèm 1 câu ví von đời thường dễ hiểu.

## 2. Gu thiết kế UI/UX mặc định
- Giao diện gọn, hiện đại, mobile-first (nút bấm >= 44px), số liệu thẳng hàng ``tabular-nums``.
- Ưa thích 3 phong cách chính: (a) Dashboard thẻ sạch rõ số liệu, (b) Bảng quản lý dễ lọc/tìm nhanh, (c) Không gian 3D/mô phỏng trực quan ít rối chữ.

## 3. Hạ tầng & Stack ưu tiên
- Ưu tiên gói miễn phí: Cloudflare Pages / Vercel + Firebase Spark.
- Công nghệ ưa dùng: React + Vite + Tailwind CSS, hoặc Three.js cho app 3D.

## 4. Quy chuẩn bản quyền / Footer / Liên hệ (Founder tự điền 1 lần)
- Tên hiển thị / Thương hiệu: ``[Điền tên thương hiệu hoặc để trống]``
- Dòng Footer mặc định: ``[VD: © 2026 TenThuongHieu]``
- Kênh liên hệ hỗ trợ: ``[Điền email/Zalo hỗ trợ công khai nếu cần]``

## 5. Nguyên tắc sắt
- Ưu tiên an toàn dữ liệu và bảo toàn dữ liệu cũ (Backward-Compatible).
- Không tự ý ``git push`` hoặc deploy; không vá đè lỗi phức tạp quá 2 lần.
"@
    [IO.File]::WriteAllText($ProfilePath, ($profileTpl -replace "`r`n", "`n") + "`n", $Utf8NoBom)
}

# Tạo .gitignore bỏ rác tạm Obsidian & tự bật Git (cỗ máy thời gian) cho kho SecondBrain
$BrainGitIgnore = Join-Path $BrainPath ".gitignore"
if (-not (Test-Path $BrainGitIgnore)) {
    $bgi = @(".obsidian/workspace.json", ".obsidian/workspace-mobile.json", ".trash/", ".DS_Store", "Thumbs.db") -join "`n"
    [IO.File]::WriteAllText($BrainGitIgnore, $bgi + "`n", $Utf8NoBom)
}
if ((Get-Command git -ErrorAction SilentlyContinue) -and (-not (Test-Path (Join-Path $BrainPath ".git")))) {
    Push-Location $BrainPath
    try {
        $prevEap = $ErrorActionPreference
        $ErrorActionPreference = "Continue"
        git init -b main 2>$null | Out-Null
        git add -A 2>$null
        git commit -m "Khoi tao Second Brain V8.2" 2>$null | Out-Null
        $ErrorActionPreference = $prevEap
    } finally { Pop-Location }
}

function Update-BrainIndex([string]$bRoot) {
    $idxPath = Join-Path $bRoot "00_BRAIN_INDEX.md"
    $out = New-Object System.Collections.Generic.List[string]
    $out.Add("# BỘ NÃO THỨ HAI — MỤC LỤC TỔNG (SECOND BRAIN INDEX)")
    $out.Add("> **Luật Quota-Safe:** AI chỉ đọc file này trước, rồi mở tối đa 1–2 file khớp bài toán.")
    $out.Add("")
    $out.Add("## 0. Hồ sơ Founder & Gu làm việc")
    $out.Add("- [[00_MY_PROFILE]] (``00_MY_PROFILE.md``) — Vai trò, gu UI/UX mặc định, stack ưu tiên & nguyên tắc sắt")
    $out.Add("")
    $out.Add("## 1. Bí kíp tái sử dụng (``01_PLAYBOOKS/``)")
    $pbs = @(Get-ChildItem -LiteralPath (Join-Path $bRoot "01_PLAYBOOKS") -Filter "*.md" -File -ErrorAction SilentlyContinue | Sort-Object Name)
    if ($pbs.Count -eq 0) {
        $out.Add("- _(Chưa có playbook)_")
    } else {
        foreach ($f in $pbs) {
            $firstH = (Get-Content -LiteralPath $f.FullName -TotalCount 3 -Encoding UTF8 -ErrorAction SilentlyContinue | Where-Object { $_ -match '^#\s+' } | Select-Object -First 1)
            $title = if ($firstH) { ($firstH -replace '^#\s+', '').Trim() } else { $f.BaseName }
            $out.Add("- [[$($f.BaseName)]] (``01_PLAYBOOKS/$($f.Name)``) — $title")
        }
    }
    $out.Add("")
    $out.Add("## 2. Hồ sơ dự án (``02_PROJECTS/``)")
    $pjs = @(Get-ChildItem -LiteralPath (Join-Path $bRoot "02_PROJECTS") -Filter "*.md" -File -ErrorAction SilentlyContinue | Sort-Object Name)
    if ($pjs.Count -eq 0) {
        $out.Add("- _(Chưa có dự án nào kết nối)_")
    } else {
        foreach ($f in $pjs) {
            $out.Add("- [[$($f.BaseName)]] (``02_PROJECTS/$($f.Name)``)")
        }
    }
    $out.Add("")
    $out.Add("## 3. Hòm Sáng Kiến Nâng Cấp AI Starter Kit Pro (``03_KIT_PROPOSALS/``)")
    $props = @(Get-ChildItem -LiteralPath (Join-Path $bRoot "03_KIT_PROPOSALS") -Filter "*.md" -File -ErrorAction SilentlyContinue | Sort-Object Name -Descending)
    if ($props.Count -eq 0) {
        $out.Add("- _(Chưa có đề xuất chờ duyệt)_")
    } else {
        foreach ($f in ($props | Select-Object -First 20)) {
            $out.Add("- ``03_KIT_PROPOSALS/$($f.Name)``")
        }
    }
    $newIdx = ($out -join "`n") + "`n"
    $oldIdx = if (Test-Path $idxPath) { ([IO.File]::ReadAllText($idxPath, $Utf8NoBom) -replace "`r`n", "`n") } else { "" }
    if ($newIdx -ne $oldIdx) {
        [IO.File]::WriteAllText($idxPath, $newIdx, $Utf8NoBom)
    }
}

if ($InitOnly) {
    Update-BrainIndex $BrainPath
    Write-Host "✅ Đã khởi tạo Kho Trung Tâm Bộ Não Thứ Hai tại: $BrainPath" -ForegroundColor Green
    Write-Host "   (Có thể mở trực tiếp thư mục này làm Vault trong Obsidian)" -ForegroundColor Cyan
    exit 0
}

# 3. Xác định thư mục dự án đích
$ProjRoot = if ($TargetDir) { $TargetDir.TrimEnd('\') } else { (Get-Location).Path.TrimEnd('\') }
if (-not (Test-Path $ProjRoot)) {
    Write-Host "❌ Không tìm thấy thư mục dự án: $ProjRoot" -ForegroundColor Red
    exit 1
}
$ProjName = Split-Path $ProjRoot -Leaf
$SafeProj = ($ProjName -replace '[^\p{L}\p{Nd}_\-]', '_')

# Tạo hồ sơ dự án ban đầu trong 02_PROJECTS/ nếu chưa có (trừ chính kho AI START KIT PRO)
$IsKitRepo = (Test-Path (Join-Path $ProjRoot "scripts\manual_khoi_tao.ps1")) -and (Test-Path (Join-Path $ProjRoot "templates\STATE.md"))
if (-not $IsKitRepo) {
    $ProjNote = Join-Path $ProjectsDir "$SafeProj.md"
    if (-not (Test-Path $ProjNote)) {
        $noteContent = @"
# Dự án: $ProjName
> Kết nối Bộ Não Thứ Hai: $(Get-Date -Format 'yyyy-MM-dd') | Liên kết: [[$SafeProj]]

## 1. Mục tiêu & Tech Stack
- Thư mục cục bộ: ``$ProjName``
- *(Tự bổ sung khi dự án ghi kiến thức qua ``auto_memory/brain_outbox.md``)*

## 2. Module hay & Kinh nghiệm tái sử dụng
"@
        [IO.File]::WriteAllText($ProjNote, ($noteContent -replace "`r`n", "`n") + "`n", $Utf8NoBom)
    }
}
Update-BrainIndex $BrainPath

# 4. Tạo Directory Junction _second_brain (KHÔNG cần quyền Admin trên Windows)
$LinkPath = Join-Path $ProjRoot "_second_brain"
if (Test-Path $LinkPath) {
    $item = Get-Item -LiteralPath $LinkPath -Force
    $isReparse = [bool]($item.Attributes -band [IO.FileAttributes]::ReparsePoint)
    if ($isReparse) {
        $curTarget = ""
        if ($item.PSObject.Properties.Name -contains "Target" -and $item.Target) {
            $curTarget = ($item.Target | Select-Object -First 1).TrimEnd('\')
        }
        if ($curTarget -and ($curTarget -ieq $BrainPath)) {
            Write-Host "  [=] _second_brain đã kết nối đúng tới: $BrainPath" -ForegroundColor DarkGray
        } else {
            cmd /c "rmdir `"$LinkPath`"" | Out-Null
            cmd /c "mklink /J `"$LinkPath`" `"$BrainPath`"" | Out-Null
            Write-Host "  [~] Đã cập nhật Junction _second_brain -> $BrainPath" -ForegroundColor Green
        }
    } else {
        Write-Host "⚠️ Thư mục '_second_brain' đang là thư mục thật (không phải Junction) -> giữ nguyên để tránh mất dữ liệu." -ForegroundColor Yellow
    }
} else {
    $mkOut = cmd /c "mklink /J `"$LinkPath`" `"$BrainPath`"" 2>&1
    if ($LASTEXITCODE -ne 0) {
        Write-Host "❌ Không thể tạo Directory Junction _second_brain: $mkOut" -ForegroundColor Red
        exit 1
    }
    Write-Host "  [+] Đã tạo Directory Junction: _second_brain -> $BrainPath" -ForegroundColor Green
}

# 5. Đảm bảo .gitignore chặn _second_brain/, brain_outbox.md, kit_proposals.md
$GitIgnorePath = Join-Path $ProjRoot ".gitignore"
$IgnoreEntries = @("_second_brain/", "auto_memory/brain_outbox.md", "auto_memory/kit_proposals.md")
if (-not (Test-Path $GitIgnorePath)) {
    [IO.File]::WriteAllText($GitIgnorePath, ($IgnoreEntries -join "`n") + "`n", $Utf8NoBom)
    Write-Host "  [+] Đã tạo .gitignore và chặn _second_brain/" -ForegroundColor Green
} else {
    $giRaw = Get-Content -LiteralPath $GitIgnorePath -Raw -Encoding UTF8 -ErrorAction SilentlyContinue
    if ($null -eq $giRaw) { $giRaw = "" }
    $added = New-Object System.Collections.Generic.List[string]
    foreach ($entry in $IgnoreEntries) {
        $needle = [regex]::Escape($entry.TrimEnd('/'))
        if ($giRaw -notmatch $needle) { $added.Add($entry) }
    }
    if ($added.Count -gt 0) {
        $sep = if ($giRaw.Length -gt 0 -and -not $giRaw.EndsWith("`n")) { "`n" } else { "" }
        [IO.File]::AppendAllText($GitIgnorePath, $sep + ($added -join "`n") + "`n", $Utf8NoBom)
        Write-Host "  [+] Đã bổ sung vào .gitignore: $($added -join ', ')" -ForegroundColor Green
    }
}

# 6. Cài Git post-commit hook tự đồng bộ brain_outbox.md & kit_proposals.md (fail-safe tuyệt đối)
$HookDir = Join-Path $ProjRoot ".git\hooks"
if (Test-Path $HookDir) {
    $PostCommit = Join-Path $HookDir "post-commit"
    $hookSnippet = @'
# --- AI Starter Kit Pro: Second Brain Auto-Sync (fail-safe) ---
if [ -f "scripts/auto_sync_brain.ps1" ] && command -v powershell.exe >/dev/null 2>&1; then
  powershell.exe -NoProfile -ExecutionPolicy Bypass -File scripts/auto_sync_brain.ps1 || true
elif [ -f "scripts/auto_sync_brain.sh" ]; then
  sh scripts/auto_sync_brain.sh || true
fi
# --- End Second Brain Auto-Sync ---
'@ -replace "`r`n", "`n"

    if (-not (Test-Path $PostCommit)) {
        [IO.File]::WriteAllText($PostCommit, "#!/bin/sh`n$hookSnippet`nexit 0`n", $Utf8NoBom)
        Write-Host "  [+] Đã cài Git post-commit hook tự đồng bộ Bộ Não Thứ Hai" -ForegroundColor Green
    } else {
        $curHook = [IO.File]::ReadAllText($PostCommit, $Utf8NoBom)
        if ($curHook -notmatch "auto_sync_brain") {
            $cleanHook = ($curHook -replace "`r`n", "`n").TrimEnd()
            if ($cleanHook -match '(?m)^exit 0\s*$') {
                $cleanHook = [regex]::Replace($cleanHook, '(?m)^exit 0\s*$', "$hookSnippet`nexit 0")
            } else {
                $cleanHook = "$cleanHook`n`n$hookSnippet`nexit 0"
            }
            [IO.File]::WriteAllText($PostCommit, $cleanHook + "`n", $Utf8NoBom)
            Write-Host "  [+] Đã nối thêm Second Brain Auto-Sync vào Git post-commit hook hiện có" -ForegroundColor Green
        }
    }
}

Write-Host "✅ Đã kết nối dự án '$ProjName' với Bộ Não Thứ Hai: $BrainPath" -ForegroundColor Green
