# =============================================================================
# KIỂM TRA SỨC KHỎE DỰ ÁN V8.2 (AI chạy cuối mỗi việc). Chỉ ĐỌC, không sửa gì.
#   ./scripts/auto_check.ps1 [-AllowLocked]
# Mã thoát 1 nếu có lỗi NẶNG (🔴). Cảnh báo vàng (🟡) không chặn.
# =============================================================================
param (
    [switch]$AllowLocked
)
$ErrorActionPreference = "Continue"
$Root = (Get-Location).Path.TrimEnd('\')

$BlockedRoots = @(
    $env:USERPROFILE.TrimEnd('\'),
    (Join-Path $env:USERPROFILE "AppData"),
    $env:SystemRoot.TrimEnd('\'),
    "C:", "D:", "E:",
    "D:\APP PROJECT",
    "D:\APP PROJECT\PHUONG PROJECT",
    "D:\APP PROJECT\PHUONG PROJECT\APP1",
    "D:\APP PROJECT\CMIT"
)
if ($BlockedRoots -contains $Root) {
    Write-Host "DỪNG auto_check: '$Root' là thư mục hệ thống/thư mục cha, không phải thư mục dự án!" -ForegroundColor Red
    exit 1
}

$Exclude = @(
    "node_modules", ".git", "dist", "build", "_BACKUPS_LOCAL", "_HANDOVER_EXPORT", "_DRAFT",
    "_INBOX_HTML", "_canvas_modules", "_second_brain", "_EXTERNAL_REVIEW", "_KIT_UPGRADE_SYNC", "_KIT_INBOX_DIFF",
    ".next", ".vercel", ".wrangler", "auto_kit", "auto_memory", ".cursor", ".agents", "coverage", "playwright-report", "test-results"
)
$GitIgnorePath = Join-Path $Root ".gitignore"
if (Test-Path $GitIgnorePath) {
    foreach ($giLine in (Get-Content $GitIgnorePath -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        $trim = $giLine.Trim()
        if (-not $trim -or $trim.StartsWith('#') -or $trim.StartsWith('!') -or $trim.Contains('*')) { continue }
        $seg = $trim.TrimEnd('/').Replace('\', '/').Split('/')[0]
        if ($seg -and ($Exclude -notcontains $seg)) { $Exclude += $seg }
    }
}
$Red = 0; $Yellow = 0

function Get-ScopedFiles($dir) {
    foreach ($item in (Get-ChildItem -LiteralPath $dir -Force -ErrorAction SilentlyContinue)) {
        if ($item.PSIsContainer) {
            if ($Exclude -contains $item.Name) { continue }
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
            Get-ScopedFiles $item.FullName
        } else { $item }
    }
}
$All = @(Get-ScopedFiles $Root)
$Code = $All | Where-Object { $_.Extension -in ".js", ".jsx", ".ts", ".tsx", ".html", ".css", ".mjs" }

# 1. File quá 300 dòng (Mục 2.1 AGENTS.md)
$HasGit = (Get-Command git -ErrorAction SilentlyContinue) -and (Test-Path (Join-Path $Root ".git"))
$Untracked = @()
$NetGrowth = @{}
if ($HasGit) {
    $Untracked = @(git ls-files --others --exclude-standard 2>$null)
    $diffLines = @(git diff --numstat HEAD 2>$null)
    foreach ($dl in $diffLines) {
        $p = $dl -split "`t"
        if ($p.Count -ge 3 -and $p[0] -match '^\d+$' -and $p[1] -match '^\d+$') {
            $NetGrowth[$p[2]] = ([int]$p[0] - [int]$p[1])
        }
    }
}

foreach ($f in $Code) {
    $n = @(Get-Content $f.FullName -ErrorAction SilentlyContinue).Count
    if ($n -gt 300) {
        $rel = $f.FullName.Substring($Root.Length + 1)
        $relSlash = $rel.Replace("\", "/")
        if ($Untracked -contains $relSlash -or $Untracked -contains $rel) {
            Write-Host "🔴 File MỚI vượt 300 dòng ($n): $rel -> tách thành module nhỏ (<250 dòng)!" -ForegroundColor Red; $Red++
        } elseif ($NetGrowth.ContainsKey($relSlash)) {
            $growth = $NetGrowth[$relSlash]
            $oldLines = $n - $growth
            if ($oldLines -le 300) {
                Write-Host "🔴 File vừa vượt mốc 300 dòng ($oldLines -> $n): $rel -> tách nhỏ ngay!" -ForegroundColor Red; $Red++
            } elseif ($growth -gt 25) {
                Write-Host "🔴 File cũ >300 dòng bị nhồi thêm +$growth dòng ($n): $rel -> tách phần mới ra file riêng (<250 dòng) rồi import vào!" -ForegroundColor Red; $Red++
            } else {
                $Yellow++
            }
        } else {
            $Yellow++
        }
    }
}

# 2. Script vá tạm bị cấm
$All | Where-Object { $_.Name -cmatch '^(patch|fix|revert|replace)([0-9_.\-A-Z].*)?\.(js|mjs|cjs)$' } | ForEach-Object {
    Write-Host "🔴 Script vá tạm bị cấm: $($_.FullName.Substring($Root.Length + 1))" -ForegroundColor Red; $Red++ }

# 3. File trùng kiểu copy/final/v2
$All | Where-Object { $_.Name -match '(?i)(copy of|_final|_v\d+|\(\d+\)|backup|_old)\.(js|jsx|ts|tsx|html)$' } | ForEach-Object {
    Write-Host "🟡 Nghi file trùng lặp: $($_.FullName.Substring($Root.Length + 1))" -ForegroundColor Yellow; $Yellow++ }

# 4. Key bí mật nằm trong code front-end
$SecretPat = 'AIza[0-9A-Za-z_\-]{35}|sk-[A-Za-z0-9]{32,}|-----BEGIN (RSA |EC )?PRIVATE KEY|GEMINI_API_KEY\s*[=:]\s*["''][^"'']{8,}|PAYMENT_WEBHOOK_SECRET\s*[=:]\s*["''][^"'']{4,}'
$SecretPatNoAIza = $SecretPat -replace '^AIza\[0-9A-Za-z_\\-\]\{35\}\|', ''
$Code | Where-Object { $_.FullName -notmatch '\\(functions|api)\\' } | ForEach-Object {
    $pat = if ($_.FullName -match '\\src\\(lib|saas|config)\\firebase(\.config)?\.(js|ts)$') { $SecretPatNoAIza } else { $SecretPat }
    if (Select-String -Path $_.FullName -Pattern $pat -Quiet -ErrorAction SilentlyContinue) {
        Write-Host "🔴 Nghi lộ KHÓA BÍ MẬT trong: $($_.FullName.Substring($Root.Length + 1))" -ForegroundColor Red; $Red++ } }

# 5. .env bị theo dõi bởi Git
if ($HasGit) {
    git ls-files 2>$null | Where-Object { $_ -match '(^|/)\.env($|\.)' -and $_ -notmatch '\.example$' } | ForEach-Object {
        Write-Host "🔴 File bí mật đang nằm trong Git: $_  (git rm --cached $_ rồi ĐỔI KEY)" -ForegroundColor Red; $Red++ }
}

# 6. Rules Firestore
$Rules = Join-Path $Root "firestore.rules"
if (Test-Path $Rules) {
    $r = Get-Content $Rules -Raw
    if ($r -match 'allow\s+read\s*,\s*write\s*:\s*if\s+true') { Write-Host "🔴 firestore.rules đang mở hoàn toàn (if true)" -ForegroundColor Red; $Red++ }
    $statePath = Join-Path $Root "STATE.md"
    if (Test-Path $statePath) {
        $stageLine = (Get-Content $statePath -Encoding UTF8 | Where-Object { $_ -match 'Giai đoạn:' } | Select-Object -First 1)
        if ($stageLine -and ($stageLine -match 'PRODUCTION') -and ($stageLine -notmatch 'PROTOTYPE') -and ($r -match 'RULES CHO APP ĐANG TEST')) {
            Write-Host "🔴 STATE.md ghi PRODUCTION nhưng firestore.rules vẫn là bản prototype" -ForegroundColor Red; $Red++
        }
    }
}

# 7. Bộ nhớ dự án (tự phân biệt Kho Kit gốc vs Dự án ứng dụng)
$IsKitWarehouse = (Test-Path (Join-Path $Root "scripts\manual_khoi_tao.ps1")) -and (Test-Path (Join-Path $Root "templates\STATE.md"))
if ($IsKitWarehouse) {
    foreach ($km in "AGENTS.md", "GEMINI.template.md", "templates\STATE.md", "templates\auto_memory\CANVAS_BRIDGE_BLUEPRINT.md") {
        if (-not (Test-Path (Join-Path $Root $km))) { Write-Host "🔴 Kho Kit thiếu file mẫu bắt buộc: $km" -ForegroundColor Red; $Red++ }
    }
} else {
    foreach ($m in "auto_memory\CONTEXT.md", "auto_memory\HISTORY.md", "auto_memory\CANVAS_BRIDGE_BLUEPRINT.md", "STATE.md") {
        if (-not (Test-Path (Join-Path $Root $m))) { Write-Host "🟡 Thiếu $m (chạy manual_khoi_tao.ps1 hoặc auto_canvas_blueprint.ps1)" -ForegroundColor Yellow; $Yellow++ } }
}

# 8. Mất đồng bộ MAP
$MapFile = Join-Path $Root "auto_memory\MAP.md"
if (Test-Path $MapFile) {
    $mt = (Get-Item $MapFile).LastWriteTime
    $newer = $Code | Where-Object { $_.LastWriteTime -gt $mt.AddMinutes(1) } | Select-Object -First 1
    if ($newer) { Write-Host "🟡 MAP.md cũ hơn code -> chạy ./scripts/auto_map.ps1 (hoặc auto_log.ps1)" -ForegroundColor Yellow; $Yellow++ }
}

# 9. Ngân sách Rule chống cắt xén & chống nạp trùng x2 trên Cursor (V8.2)
$AgentsPath = Join-Path $Root "AGENTS.md"
if (Test-Path $AgentsPath) {
    $aBytes = (Get-Item $AgentsPath).Length
    if ($aBytes -gt 24576) {
        Write-Host "🔴 AGENTS.md vượt ngưỡng 24 KB ($aBytes bytes) -> tách/rút gọn ngay!" -ForegroundColor Red; $Red++
    } elseif ($aBytes -gt 16384) {
        Write-Host "🟡 AGENTS.md vượt chuẩn gọn 16 KB ($aBytes bytes) -> đẩy chi tiết sang auto_kit/" -ForegroundColor Yellow; $Yellow++
    }
}
$CursorKitPath = Join-Path $Root ".cursor\rules\auto_kit.mdc"
if (Test-Path $CursorKitPath) {
    $cBytes = (Get-Item $CursorKitPath).Length
    if ($cBytes -gt 2048) {
        Write-Host "🔴 .cursor/rules/auto_kit.mdc vượt 2 KB ($cBytes bytes) -> dễ gây nạp trùng x2 luật với AGENTS.md trên Cursor! Thu gọn về file pointer <= 1 KB." -ForegroundColor Red; $Red++
    }
}
$GeminiPath = Join-Path $Root "GEMINI.md"
if (Test-Path $GeminiPath) {
    $gBytes = (Get-Item $GeminiPath).Length
    if ($gBytes -gt 2048) {
        Write-Host "🟡 GEMINI.md vượt 2 KB ($gBytes bytes) -> nên giữ làm file pointer gọn trỏ về AGENTS.md." -ForegroundColor Yellow; $Yellow++
    }
}
$AgentRulesDir = Join-Path $Root ".agents\rules"
if (Test-Path $AgentRulesDir) {
    foreach ($rf in @(Get-ChildItem -LiteralPath $AgentRulesDir -Filter "*.md" -File -ErrorAction SilentlyContinue)) {
        if ($rf.Length -gt 20480) {
            Write-Host "🔴 Luật riêng dự án vượt 20 KB ($($rf.Length) bytes): .agents/rules/$($rf.Name)" -ForegroundColor Red; $Red++
        }
    }
}

# 9C. Cảnh báo .cursorrules cũ & kiểm tra UTF-8 BOM + cú pháp PowerShell 5.1 của scripts/*.ps1
$LegacyCursorRules = Join-Path $Root ".cursorrules"
if (Test-Path $LegacyCursorRules) {
    Write-Host "🟡 Còn file .cursorrules cũ ở gốc -> xóa hoặc chạy manual_upgrade_kit.ps1 để tránh trùng luật" -ForegroundColor Yellow; $Yellow++
}

$ScriptsDir = Join-Path $Root "scripts"
if (Test-Path $ScriptsDir) {
    foreach ($psFile in (Get-ChildItem -LiteralPath $ScriptsDir -Filter "*.ps1" -File -ErrorAction SilentlyContinue)) {
        $relPs = $psFile.FullName.Substring($Root.Length + 1).Replace("\", "/")
        $psBytes = [IO.File]::ReadAllBytes($psFile.FullName)
        $hasBom = ($psBytes.Length -ge 3 -and $psBytes[0] -eq 0xEF -and $psBytes[1] -eq 0xBB -and $psBytes[2] -eq 0xBF)
        if (-not $hasBom) {
            Write-Host "🔴 Script thiếu UTF-8 BOM (dễ lỗi tiếng Việt trên PowerShell 5.1): $relPs" -ForegroundColor Red; $Red++
        }
        $psTokens = $null; $psErrors = $null
        [void][System.Management.Automation.Language.Parser]::ParseFile($psFile.FullName, [ref]$psTokens, [ref]$psErrors)
        if ($psErrors -and $psErrors.Count -gt 0) {
            Write-Host "🔴 Script có $($psErrors.Count) lỗi cú pháp PowerShell (dòng $($psErrors[0].Extent.StartLineNumber)): $relPs" -ForegroundColor Red; $Red++
        }
    }
}

# 10. Ngân sách Cửa sổ Ngữ cảnh & Memory Hygiene
$ContextFile = Join-Path $Root "auto_memory\CONTEXT.md"
if (Test-Path $ContextFile) {
    $ctxLines = @(Get-Content $ContextFile -Encoding UTF8 -ErrorAction SilentlyContinue).Count
    $ctxBytes = (Get-Item $ContextFile).Length
    if ($ctxLines -gt 80 -or $ctxBytes -gt 12288) {
        Write-Host "🟡 CONTEXT.md vượt ngân sách ($ctxLines dòng, $([math]::Round($ctxBytes / 1024, 1)) KB; chuẩn <= 80 dòng & <= 12 KB) -> gõ 'Dọn dẹp Auto Memory'" -ForegroundColor Yellow; $Yellow++
    }
}
$HandoffFile = Join-Path $Root "auto_memory\HANDOFF.md"
if (Test-Path $HandoffFile) {
    $hLines = @(Get-Content $HandoffFile -Encoding UTF8 -ErrorAction SilentlyContinue).Count
    $hBytes = (Get-Item $HandoffFile).Length
    if ($hLines -gt 60 -or $hBytes -gt 6144) {
        Write-Host "🟡 HANDOFF.md vượt ngân sách ($hLines dòng, $([math]::Round($hBytes / 1024, 1)) KB) -> chạy lại ./scripts/auto_handoff.ps1" -ForegroundColor Yellow; $Yellow++
    }
}
$HistoryFile = Join-Path $Root "auto_memory\HISTORY.md"
if (Test-Path $HistoryFile) {
    $histLines = @(Get-Content $HistoryFile -Encoding UTF8 -ErrorAction SilentlyContinue).Count
    if ($histLines -gt 250) {
        Write-Host "🟡 HISTORY.md khá dài ($histLines dòng > 250) -> gõ 'Dọn dẹp Auto Memory' để nén gọn phần cũ" -ForegroundColor Yellow; $Yellow++
    }
}

# 11. Cổng khóa [LOCKED] trên git diff
function Get-CheckLockedPatterns($rootPath) {
    $sf = Join-Path $rootPath "STATE.md"
    $pats = New-Object System.Collections.Generic.List[string]
    if (-not (Test-Path $sf)) { return @() }
    $inSec = $false
    foreach ($line in (Get-Content $sf -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        if ($line -match '^##\s*3\.') { $inSec = $true; continue }
        if ($inSec -and ($line -match '^##\s')) { break }
        if (-not $inSec) { continue }
        if (($line -notmatch '^\s*\|') -or ($line -match '^\s*\|\s*[-:]+') -or ($line -notmatch 'LOCK-|\[LOCKED\]')) { continue }
        $cols = $line -split '\|'
        if ($cols.Count -lt 3) { continue }
        $lastDir = ""
        foreach ($m in [regex]::Matches($cols[2], '`([^`]+)`')) {
            $raw = $m.Groups[1].Value.Trim().TrimStart('/').Replace('\', '/')
            if (-not $raw) { continue }
            $expanded = if ($raw -match '^([^{]*)\{([^}]+)\}(.*)$') {
                $pre = $Matches[1]; $mid = $Matches[2]; $post = $Matches[3]
                @($mid -split ',' | ForEach-Object { "$pre$($_.Trim())$post" })
            } else { @($raw) }
            foreach ($item in $expanded) {
                if ($item.Contains('/')) {
                    $lastDir = $item.Substring(0, $item.LastIndexOf('/'))
                    if (-not $pats.Contains($item)) { $pats.Add($item) }
                } elseif ($lastDir -and ($item -notmatch '^\*\.') -and ($item -notmatch '^(firestore\.rules|package\.json)$')) {
                    $j = "$lastDir/$item"
                    if (-not $pats.Contains($j)) { $pats.Add($j) }
                } else {
                    if (-not $pats.Contains($item)) { $pats.Add($item) }
                }
            }
        }
    }
    return @($pats)
}

if ($HasGit -and (-not $AllowLocked)) {
    $lockPats = @(Get-CheckLockedPatterns $Root)
    $changedFiles = @(@(git diff --name-only HEAD 2>$null) + @(git diff --cached --name-only 2>$null) | Where-Object { $_ } | ForEach-Object { $_.Replace('\', '/') } | Sort-Object -Unique)
    foreach ($cf in $changedFiles) {
        if ($cf -like "auto_kit/*") { continue }
        if ($IsKitWarehouse -and ($cf -like "templates/*")) { continue }
        $lockedBy = ""
        foreach ($lp in $lockPats) {
            if ($cf -like $lp) { $lockedBy = "khớp '$lp'"; break }
        }
        if (-not $lockedBy) {
            $ext = [IO.Path]::GetExtension($cf).ToLower()
            if ($ext -notin ".md", ".ps1", ".sh") {
                $fullCf = Join-Path $Root ($cf.Replace('/', '\'))
                $diskLocked = $false
                if (Test-Path $fullCf) {
                    try { $diskLocked = [bool]((Get-Content $fullCf -TotalCount 5 -Encoding UTF8 -ErrorAction Stop) -match '\[LOCKED\]') } catch {}
                }
                $headLocked = $false
                $headTop = @(git show "HEAD:$cf" 2>$null | Select-Object -First 5)
                if ($headTop.Count -gt 0) { $headLocked = [bool]($headTop -match '\[LOCKED\]') }
                if ($headLocked -and (-not $diskLocked)) { $lockedBy = "đã sửa/xóa nhãn [LOCKED] của bản gốc" }
                elseif ($headLocked) { $lockedBy = "file có nhãn [LOCKED] ở 5 dòng đầu" }
            }
        }
        if ($lockedBy) {
            Write-Host "🔴 File [LOCKED] đang bị sửa/xóa nhãn khóa khi chưa có phép (-AllowLocked): $cf ($lockedBy)" -ForegroundColor Red; $Red++
        }
    }
}

# 12. Nhắc hộp thư file HTML chờ ghép (_canvas_modules/inbox/ và tương thích ngược _INBOX_HTML/01_NEW_FEATURES/)
foreach ($boxRel in @("_canvas_modules\inbox", "_INBOX_HTML\01_NEW_FEATURES")) {
    $boxFull = Join-Path $Root $boxRel
    if (Test-Path $boxFull) {
        $pendingHtml = @(Get-ChildItem -LiteralPath $boxFull -Filter "*.html" -File -ErrorAction SilentlyContinue)
        if ($pendingHtml.Count -gt 0) {
            $names = ($pendingHtml | ForEach-Object { $_.Name }) -join ", "
            Write-Host "🟡 Có $($pendingHtml.Count) file HTML đang chờ ghép trong $($boxRel.Replace('\','/'))/: $names" -ForegroundColor Yellow; $Yellow++
        }
    }
}

if ($Red -eq 0) { Write-Host "✅ Kiểm tra xong: không có lỗi nặng ($Yellow cảnh báo)." -ForegroundColor Green; exit 0 }
else { Write-Host "❌ Có $Red lỗi NẶNG cần sửa trước khi báo xong." -ForegroundColor Red; exit 1 }
