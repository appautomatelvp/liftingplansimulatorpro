# =============================================================================
# ĐÓNG GÓI BÀN GIAO SẠCH CHO KHÁCH HÀNG (CHỐNG LỘ BỘ KIT, NICK CLOUD, ĐƯỜNG DẪN NỘI BỘ)
#   ./scripts/manual_ban_giao.ps1                 -> xuất bản sạch + quét rò rỉ + nén ZIP (nếu sạch 100%)
#   ./scripts/manual_ban_giao.ps1 -DryRun         -> chỉ xuất tạm + quét + báo cáo, KHÔNG nén ZIP, KHÔNG sửa dự án
#   ./scripts/manual_ban_giao.ps1 -ProjectName "TenKhach"
# Không bao giờ sửa/xóa code nguồn của dự án. Chỉ ghi vào _HANDOVER_EXPORT/.
# =============================================================================
param (
    [string]$ProjectName = "",
    [switch]$DryRun,
    [string[]]$ExtraDirs = @()
)

$ErrorActionPreference = "Continue"
$Root = (Get-Location).Path.TrimEnd('\')
if (-not $ProjectName) { $ProjectName = Split-Path $Root -Leaf }
$SafeName = ($ProjectName -replace '[^\p{L}\p{Nd}_\-]', '_')
$Stamp = Get-Date -Format "ddMMyyyy"

if (-not ((Test-Path (Join-Path $Root "package.json")) -or (Test-Path (Join-Path $Root "index.html")) -or (Test-Path (Join-Path $Root "src")))) {
    Write-Host "DỪNG: '$Root' không giống thư mục dự án (không có package.json / index.html / src)." -ForegroundColor Red
    exit 2
}

$ExportBase = if ($DryRun) { Join-Path $env:TEMP "handover_dryrun_$SafeName" } else { Join-Path $Root "_HANDOVER_EXPORT" }
$OutDir = Join-Path $ExportBase "${SafeName}_HANDOVER_${Stamp}"
$ZipPath = Join-Path $ExportBase "${SafeName}_HANDOVER_${Stamp}.zip"

# Dọn đúng thư mục xuất của chính mình (đã kiểm tra nằm trong vùng an toàn)
if (Test-Path $OutDir) {
    if ($OutDir.StartsWith($ExportBase)) { Remove-Item $OutDir -Recurse -Force }
}
New-Item -ItemType Directory -Path $OutDir -Force | Out-Null

# .gitignore của dự án: thêm _HANDOVER_EXPORT/ (không làm khi DryRun)
if (-not $DryRun) {
    $gi = Join-Path $Root ".gitignore"
    if (Test-Path $gi) {
        if (-not ((Get-Content $gi -Raw) -match '_HANDOVER_EXPORT')) { Add-Content $gi "`r`n_HANDOVER_EXPORT/" -Encoding UTF8; Write-Host "  [+] Đã thêm _HANDOVER_EXPORT/ vào .gitignore" -ForegroundColor Green }
    } else { "_HANDOVER_EXPORT/`r`nnode_modules/`r`n.env`r`n.env.*`r`n!.env.example`r`n" | Out-File $gi -Encoding utf8 }
}

Write-Host "==================================================================" -ForegroundColor Cyan
Write-Host " ĐÓNG GÓI BÀN GIAO SẠCH: $ProjectName" $(if ($DryRun) { "(CHẠY THỬ - không nén ZIP)" } else { "" }) -ForegroundColor Cyan
Write-Host "==================================================================" -ForegroundColor Cyan

# ---------- 1. Sao chép CHỈ những gì khách cần (danh sách cho phép) ----------
$BannedDirs = @(".cursor", ".agents", ".github", ".vscode", ".firebase", "auto_kit", "auto_memory", "_BACKUPS_LOCAL", "_DRAFT", "_INBOX_HTML", "_canvas_modules", "_second_brain", "_EXTERNAL_REVIEW", "_KIT_UPGRADE_SYNC", "_KIT_INBOX_DIFF", "_HANDOVER_EXPORT", ".git", ".vercel", ".wrangler", "node_modules", "dist", "build", "playwright-report", "test-results", "coverage", "docs")
$BannedFiles = @(".env", ".env.local", ".env.production", ".env.staging", ".env.development", ".env.*.local", "firebase.config.local.json", ".dev.vars", ".cursorrules", ".gitleaks.toml", "GEMINI.md", "AGENTS.md", "STATE.md", "SPEC.md", "ONGOING.md", "HANDOFF.md", "CANVAS_BRIDGE_BLUEPRINT.md", "READY_FOR_GEMINI_WEB.md", "00_MY_PROFILE.md", "brain_outbox.md", "kit_proposals.md", "LENH_AT.md", "BAT_DAU_O_DAY.md", "firestore-debug.log", "*.log")
$AllowDirs = New-Object System.Collections.Generic.List[string]
foreach ($baseDir in @("src", "public", "functions", "api", "test", "tests", "e2e")) { $AllowDirs.Add($baseDir) }
foreach ($sub in (Get-ChildItem -LiteralPath $Root -Directory -ErrorAction SilentlyContinue)) {
    if ($sub.Name.StartsWith('.') -or ($BannedDirs -contains $sub.Name) -or ($AllowDirs -contains $sub.Name) -or ($sub.Attributes -band [IO.FileAttributes]::ReparsePoint)) { continue }
    $hasHtml = @(Get-ChildItem -LiteralPath $sub.FullName -Recurse -Filter "index.html" -Depth 2 -ErrorAction SilentlyContinue | Select-Object -First 1).Count -gt 0
    if ($hasHtml) { $AllowDirs.Add($sub.Name) }
}
foreach ($ed in $ExtraDirs) {
    $cleanEd = $ed.Trim().Trim('/\')
    if ($cleanEd -and ($BannedDirs -notcontains $cleanEd) -and ($AllowDirs -notcontains $cleanEd)) { $AllowDirs.Add($cleanEd) }
}
$AllowFilePatterns = @("index.html", "package.json", "package-lock.json", "vite.config.*", "tailwind.config.*", "postcss.config.*", "jsconfig.json", "tsconfig*.json", "eslint.config.*", ".eslintrc*", ".prettierrc*", "playwright.config.*", "vitest.config.*", "firestore.rules", "firestore.indexes.json", "storage.rules", "firebase.json", "vercel.json", ".env.example", ".gitignore", "README.md", "LICENSE*", ".nvmrc")

foreach ($d in $AllowDirs) {
    $src = Join-Path $Root $d
    if (Test-Path $src) {
        $dst = Join-Path $OutDir $d
        robocopy $src $dst /E /XD $BannedDirs /XF $BannedFiles /NFL /NDL /NJH /NJS /NP | Out-Null
    }
}
foreach ($pat in $AllowFilePatterns) {
    Get-ChildItem -Path $Root -File -Filter $pat -Force -ErrorAction SilentlyContinue | ForEach-Object {
        if ($_.Name -in @(".env", ".env.local")) { return }
        Copy-Item $_.FullName (Join-Path $OutDir $_.Name) -Force
    }
}
# scripts/: chỉ giữ script của riêng dự án, bỏ toàn bộ auto_* / manual_* của Kit
$sd = Join-Path $Root "scripts"
if (Test-Path $sd) {
    $keep = Get-ChildItem $sd -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch '^((auto|manual|gui)_.*|link-second-brain)\.(ps1|sh)$' }
    if ($keep) {
        New-Item -ItemType Directory -Path (Join-Path $OutDir "scripts") -Force | Out-Null
        $keep | ForEach-Object { Copy-Item $_.FullName (Join-Path $OutDir "scripts\$($_.Name)") -Force }
    }
}
# .gitignore xuất ra: bỏ các dòng nội bộ
$giOut = Join-Path $OutDir ".gitignore"
if (Test-Path $giOut) {
    $lines = Get-Content $giOut -Encoding UTF8 | Where-Object { $_ -notmatch '_BACKUPS_LOCAL|_HANDOVER_EXPORT|_DRAFT|_INBOX_HTML|_canvas_modules|_second_brain|_EXTERNAL_REVIEW|_KIT_UPGRADE_SYNC|_KIT_INBOX_DIFF|auto_memory|auto_kit|HANDOFF\.md|brain_outbox\.md|kit_proposals\.md' }
    [IO.File]::WriteAllLines($giOut, $lines, (New-Object Text.UTF8Encoding($false)))
}
$fileCount = @(Get-ChildItem $OutDir -Recurse -File -Force).Count
Write-Host "  [+] Đã chép $fileCount file cần thiết vào bản bàn giao." -ForegroundColor Green

# ---------- 2. QUÉT RÒ RỈ (LEAK SCANNER) ----------
$TextExt = @(".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".json", ".html", ".css", ".md", ".txt", ".yml", ".yaml", ".rules", ".toml", ".example", ".ps1", ".vue", ".svelte", ".env", ".gitignore")
$Files = @(Get-ChildItem $OutDir -Recurse -File -Force | Where-Object {
    ($TextExt -contains $_.Extension.ToLower() -or $_.Name -in @(".gitignore", ".env.example")) -and $_.Length -lt 2MB -and $_.Name -ne "package-lock.json"
})
$Findings = New-Object System.Collections.Generic.List[object]

function Add-Finding($group, $rel, $line, $text) {
    $t = $text.Trim()
    if ($t.Length -gt 90) { $t = $t.Substring(0, 90) + "..." }
    $Findings.Add([pscustomobject]@{ Group = $group; File = $rel; Line = $line; Text = $t })
}
function Scan($group, [string]$pattern, [bool]$caseSensitive, $fileSet, [scriptblock]$filter) {
    if (-not $fileSet -or $fileSet.Count -eq 0) { return }
    $hits = Select-String -Path ($fileSet | ForEach-Object { $_.FullName }) -Pattern $pattern -CaseSensitive:$caseSensitive -Encoding UTF8 -ErrorAction SilentlyContinue
    foreach ($h in $hits) {
        if ($filter -and -not (& $filter $h)) { continue }
        $rel = $h.Path.Substring($OutDir.Length + 1)
        $txt = $h.Line
        if ($group -like "1*") { $txt = [regex]::Replace($txt, $pattern, { param($m) $m.Value.Substring(0, [Math]::Min(8, $m.Value.Length)) + "***(đã che)" }) }
        Add-Finding $group $rel $h.LineNumber $txt
    }
}

# 1) Khóa / bí mật
Scan "1. KHÓA/BÍ MẬT" 'AIzaSy[0-9A-Za-z_\-]{20,}|sk-[A-Za-z0-9]{20,}|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY|PAYMENT_WEBHOOK_SECRET\s*=\s*\S+|GEMINI_API_KEY\s*=\s*\S+' $true $Files $null
# 2) Dấu vết nội bộ
Scan "2. DẤU VẾT NỘI BỘ" 'D:[\\/]+APP PROJECT|AI START KIT|AI Starter Kit|Antigravity|KHÔNG có nền tảng lập trình|auto_memory|auto_kit|auto_verify|auto_check|auto_backup|auto_cloud|auto_log|auto_map|auto_sync_brain|link-second-brain|_second_brain|_canvas_modules|HANDOFF\.md|CANVAS_BRIDGE_BLUEPRINT|READY_FOR_GEMINI_WEB|00_MY_PROFILE|PHUONG PROJECT|\.cursorrules' $false $Files $null
# 3) Hardcode Firebase ngoài env
$srcFiles = @($Files | Where-Object { $_.FullName.Substring($OutDir.Length + 1) -match '^(src|functions|api)\\' })
Scan "3. HARDCODE FIREBASE (phải qua import.meta.env)" '\.firebaseapp\.com|firebasestorage\.app|\.appspot\.com' $false $srcFiles { param($h) $h.Line -notmatch 'import\.meta\.env|process\.env|context\.env' }
# 4) Xưng hô thân mật trong .md hoặc comment code
$informal = '(?<![\p{L}])mày(?![\p{L}])|(?<![\p{L}])(của|cho|giúp|với|hỏi|nhắn|báo)\s+tao(?![\p{L}])|(?<![\p{L}])tao\s+(muốn|cần|thấy|xài|dùng|bảo|nói|đang|đã|sẽ|không|ko|chưa|phải|vẫn|vừa|đéo|nhé|hỏi|biết|nghĩ)(?![\p{L}])|mày\s*/\s*tao|tao\s*/\s*mày'
$mdFiles = @($Files | Where-Object { $_.Extension -eq ".md" })
$codeFiles = @($Files | Where-Object { $_.Extension -ne ".md" -and $_.Extension -ne ".json" })
Scan "4. XƯNG HÔ THÂN MẬT (mày/tao)" $informal $false $mdFiles $null
Scan "4. XƯNG HÔ THÂN MẬT (mày/tao)" $informal $false $codeFiles { param($h) $h.Line -match '//|/\*|\*\s|<!--|^\s*#' }
# 5) Email / tài khoản & username cá nhân từ STATE.md (Mục 1B) & git config
$personalEmails = New-Object System.Collections.Generic.List[string]
$personalAccounts = New-Object System.Collections.Generic.List[string]
$ignoredAccountTokens = @("admin", "developer", "founder", "owner", "github", "vercel", "cloudflare", "firebase", "pages", "project", "account", "unknown", "default", "guest", "member", "manager", "support", "staging", "production", "https", "master")
function Add-PersonalAccount([string]$cand) {
    if (-not $cand) { return }
    $c = $cand.Trim().Trim('`', '"', '''', ' ')
    if ($c.Contains('@') -or $c -match '^https?://') { return }
    if ($c -notmatch '^[A-Za-z0-9][A-Za-z0-9._\-]{4,}$') { return }
    if ($c -match '\.(com|dev|app|io|net|org|vn|local|json|js|ts|md)$') { return }
    if ($c -ieq $ProjectName -or $c -ieq $SafeName) { return }
    if ($ignoredAccountTokens -contains $c.ToLower()) { return }
    if (-not ($personalAccounts | Where-Object { $_ -ieq $c })) { $personalAccounts.Add($c) }
}
$statePath = Join-Path $Root "STATE.md"
if (Test-Path $statePath) {
    $in1B = $false
    foreach ($line in (Get-Content $statePath -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        if ($line -match '^##\s*1B\.') { $in1B = $true; continue }
        if ($in1B -and ($line -match '^##\s')) { break }
        if ($in1B) {
            foreach ($em in [regex]::Matches($line, '[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}')) {
                $val = $em.Value.Trim()
                if ($val -and (-not $personalEmails.Contains($val))) { $personalEmails.Add($val) }
            }
            if ($line -match '^\s*\|' -and $line -notmatch '^\s*\|\s*[-:]+' -and $line -notmatch 'Nền tảng') {
                $cells1B = @($line.Trim().Trim('|').Split('|') | ForEach-Object { $_.Trim() })
                if ($cells1B.Count -ge 2) {
                    $valCell = $cells1B[1]
                    foreach ($gm in [regex]::Matches($valCell, 'github\.com[:/]([A-Za-z0-9][A-Za-z0-9\-]{2,})/')) {
                        Add-PersonalAccount $gm.Groups[1].Value
                    }
                    $cleanCell = ($valCell -replace 'https?://\S+|git@\S+', ' ').Trim()
                    $firstSeg = (($cleanCell -split '[/|,]')[0] -replace '`', '').Trim()
                    if ($firstSeg -and $firstSeg -notmatch '\s' -and $firstSeg -notmatch '^\[.*\]$') {
                        Add-PersonalAccount $firstSeg
                    }
                }
            }
        }
    }
}
if (Get-Command git -ErrorAction SilentlyContinue) {
    $gitEmail = (git config user.email 2>$null)
    if ($gitEmail -and $gitEmail.Contains('@')) {
        $ge = $gitEmail.Trim()
        if (-not $personalEmails.Contains($ge)) { $personalEmails.Add($ge) }
    }
    $gitUserName = (git config user.name 2>$null)
    if ($gitUserName) { Add-PersonalAccount $gitUserName }
}
$allIdentityTokens = @($personalEmails + $personalAccounts | Where-Object { $_ } | Select-Object -Unique)
if ($allIdentityTokens.Count -gt 0) {
    $idPat = ($allIdentityTokens | ForEach-Object { '(?<![A-Za-z0-9_])' + [regex]::Escape($_) + '(?![A-Za-z0-9_])' }) -join '|'
    Scan "5. EMAIL / TÀI KHOẢN CÁ NHÂN" $idPat $false $Files $null
}

# README
if (-not (Test-Path (Join-Path $OutDir "README.md"))) {
    Write-Host "  ⚠️ Chưa có README.md trong bản bàn giao -> xem auto_kit/handover.md (Bước 2) để viết README cho khách." -ForegroundColor Yellow
}

# ---------- 3. Kết quả ----------
Write-Host ""
if ($Findings.Count -gt 0) {
    Write-Host "❌ PHÁT HIỆN $($Findings.Count) DẤU HIỆU RÒ RỈ — DỪNG, KHÔNG NÉN ZIP!" -ForegroundColor Red
    $Findings | Group-Object Group | ForEach-Object {
        Write-Host ""
        Write-Host "[$($_.Name)] — $($_.Count) chỗ" -ForegroundColor Red
        $_.Group | Select-Object -First 25 | ForEach-Object { Write-Host ("   {0}:{1}  {2}" -f $_.File, $_.Line, $_.Text) -ForegroundColor Yellow }
        if ($_.Count -gt 25) { Write-Host "   ... và $($_.Count - 25) chỗ nữa." -ForegroundColor DarkYellow }
    }
    Write-Host ""
    Write-Host "👉 Nhờ AI dọn sạch các chỗ trên TRONG DỰ ÁN GỐC (rồi chạy lại script này). Bản xuất tạm để soi ở: $OutDir" -ForegroundColor Cyan
    exit 1
}

if ($DryRun) {
    Write-Host "✅ CHẠY THỬ: SẠCH 100% ($fileCount file). Chạy thật (bỏ -DryRun) để nén ZIP." -ForegroundColor Green
    Remove-Item $ExportBase -Recurse -Force -ErrorAction SilentlyContinue
    exit 0
}

if (Test-Path $ZipPath) { Remove-Item $ZipPath -Force }
# Nén thủ công để tên file trong ZIP dùng dấu "/" (mở được trên cả Windows, macOS, Linux)
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$zipStream = [System.IO.File]::Open($ZipPath, [System.IO.FileMode]::Create)
$archive = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    Get-ChildItem $OutDir -Recurse -File -Force | ForEach-Object {
        $entryName = $_.FullName.Substring($OutDir.Length + 1).Replace("\", "/")
        [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive, $_.FullName, $entryName, [System.IO.Compression.CompressionLevel]::Optimal)
    }
} finally { $archive.Dispose(); $zipStream.Dispose() }
$mb = [math]::Round((Get-Item $ZipPath).Length / 1MB, 2)
Write-Host "✅ SẠCH 100% — đã nén: $ZipPath ($mb MB, $fileCount file)" -ForegroundColor Green
Write-Host ""
Write-Host "CÁCH BÀN GIAO:" -ForegroundColor Cyan
Write-Host "  A) Gửi file ZIP trên cho khách." -ForegroundColor White
Write-Host "  B) Hoặc đẩy lên GitHub của khách đúng 1 commit sạch (KHÔNG dùng .git cũ):" -ForegroundColor White
Write-Host "       cd `"$OutDir`"" -ForegroundColor Gray
Write-Host "       git init -b main ; git add -A ; git commit -m `"Initial production release`"" -ForegroundColor Gray
Write-Host "       git remote add origin <URL repo của khách> ; git push -u origin main   (nhớ chạy ./scripts/auto_cloud.ps1 trước để chắc đúng nick)" -ForegroundColor Gray
