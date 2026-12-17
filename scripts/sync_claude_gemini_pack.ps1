# @purpose: Xuất tự động gói "5 File Duy Nhất" sạch PII/Cloud cá nhân vào auto_memory/_SEND_TO_GEMINI/ (01..05) phục vụ kéo thả Gemini Web, Claude & Cursor ngoài
param ([switch]$Quiet)

$ErrorActionPreference = "Stop"
$Root = (Get-Location).Path.TrimEnd('\')
$MemDir = Join-Path $Root "auto_memory"
$SendDir = Join-Path $MemDir "_SEND_TO_GEMINI"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

if (-not (Test-Path -LiteralPath $MemDir)) { New-Item -ItemType Directory -Path $MemDir | Out-Null }
if (-not (Test-Path -LiteralPath $SendDir)) { New-Item -ItemType Directory -Path $SendDir | Out-Null }

# 0. Dọn sạch thư mục đích _SEND_TO_GEMINI/ và các file GEMINI_CLAUDE_*.md cũ nằm lẻ
foreach ($old in @(Get-ChildItem -LiteralPath $SendDir -File -Force -ErrorAction SilentlyContinue)) { [System.IO.File]::Delete($old.FullName) }
foreach ($legacy in @(Get-ChildItem -LiteralPath $MemDir -Filter "GEMINI_CLAUDE_*.md" -File -Force -ErrorAction SilentlyContinue)) { [System.IO.File]::Delete($legacy.FullName) }

# 1. Thu thập chuỗi nhạy cảm cần che (email git, email & tài khoản Cloud trong STATE.md §1B)
$MaskList = New-Object System.Collections.Generic.List[string]
if (Get-Command git -ErrorAction SilentlyContinue) {
    $ge = (git config user.email 2>$null)
    if ($ge -and $ge.Contains('@')) { $MaskList.Add($ge.Trim()) }
}
$StatePath = Join-Path $Root "STATE.md"
$StateCleanLines = New-Object System.Collections.Generic.List[string]
if (Test-Path -LiteralPath $StatePath) {
    $in1B = $false
    foreach ($ln in (Get-Content -LiteralPath $StatePath -Encoding UTF8)) {
        if ($ln -match '^##\s*1B\.') {
            $in1B = $true
            $StateCleanLines.Add("## 1B. HỒ SƠ TÀI KHOẢN TRIỂN KHAI (CLOUD TARGETS)")
            $StateCleanLines.Add("_Mục 1B (email & tài khoản Cloud cá nhân) đã được ẩn tự động khi xuất gói AI ngoài._")
            $StateCleanLines.Add("")
            continue
        }
        if ($in1B -and $ln -match '^##\s') { $in1B = $false }
        if ($in1B) {
            foreach ($m in [regex]::Matches($ln, '[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}')) { if (-not $MaskList.Contains($m.Value)) { $MaskList.Add($m.Value) } }
            foreach ($m in [regex]::Matches($ln, 'team_[A-Za-z0-9]+|prj_[A-Za-z0-9]+|appautomatelvp[A-Za-z0-9\-]*')) { if (-not $MaskList.Contains($m.Value)) { $MaskList.Add($m.Value) } }
            foreach ($gm in [regex]::Matches($ln, 'github\.com[:/]([A-Za-z0-9][A-Za-z0-9\-]{2,})/')) {
                $ghAcct = $gm.Groups[1].Value; if (-not $MaskList.Contains($ghAcct)) { $MaskList.Add($ghAcct) }
            }
            continue
        }
        $StateCleanLines.Add($ln)
    }
}

function Sanitize-Text([string]$text) {
    if (-not $text) { return "" }
    $res = [regex]::Replace($text, '[\x00-\x08\x0B\x0C\x0E-\x1F]', '')
    foreach ($secret in ($MaskList | Sort-Object { $_.Length } -Descending)) {
        if ($secret) { $res = $res.Replace($secret, "[REDACTED]") }
    }
    $res = [regex]::Replace($res, '(?i)[a-zA-Z0-9._%+\-]+@(gmail|yahoo|outlook|hotmail|icloud)\.[a-z]{2,}', '[REDACTED_EMAIL]')
    $res = [regex]::Replace($res, '(?i)(AIza[0-9A-Za-z\-_]{30,}|sk-[A-Za-z0-9]{20,})', '[REDACTED_KEY]')
    return $res
}

function Write-PackFile([string]$fileName, [System.Collections.Generic.List[string]]$lines) {
    $outPath = Join-Path $SendDir $fileName
    [System.IO.File]::WriteAllText($outPath, (Sanitize-Text ($lines -join "`n")), $Utf8NoBom)
}

function Get-FilePurpose([string]$fullPath) {
    foreach ($l in (Get-Content -LiteralPath $fullPath -TotalCount 5 -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        if ($l -match '@purpose:?\s*(.+?)\s*(\*/|-->)?\s*$') { return $Matches[1].Trim() }
    }
    return ""
}

$NowStr = Get-Date -Format 'yyyy-MM-dd HH:mm'
$Branch = (git branch --show-current 2>$null)
$Commit = (git rev-parse --short HEAD 2>$null)
$LockedRx = '^(src/core/physics-world/|src/core/standards/|src/core/(CraneLoadChartEngine|GroundPressureEngine|PhysicalCableSolver|DeformableSteelStructure)\.js$|firestore\.rules$|src/sim/manifest\.js$|src/sim/(physics|session|cargo|library|gear|rigging)\.js$|src/utils/(firestoreSanitize|localDataStore)\.js$|src/seo/mini_tools_engine\.js$|test/seo_mini_tools\.test\.js$)'

$AllFiles = @()
foreach ($dirName in @("src", "test", "e2e", "scripts")) {
    $dPath = Join-Path $Root $dirName
    if (-not (Test-Path -LiteralPath $dPath)) { continue }
    Get-ChildItem -LiteralPath $dPath -Recurse -File | Where-Object { $_.Extension -in @(".js", ".mjs", ".css", ".ps1", ".sh") } | ForEach-Object {
        $rel = $_.FullName.Substring($Root.Length + 1).Replace('\', '/')
        $lineCount = @(Get-Content -LiteralPath $_.FullName -ErrorAction SilentlyContinue).Count
        $purpose = Get-FilePurpose $_.FullName
        $isLocked = ($rel -match $LockedRx)
        if (-not $isLocked -and $_.Extension -notin @(".ps1", ".sh")) {
            if ((Get-Content -LiteralPath $_.FullName -TotalCount 5 -Encoding UTF8 -ErrorAction SilentlyContinue) -match '\[LOCKED\]') { $isLocked = $true }
        }
        $tags = @()
        if ($isLocked) { $tags += "[LOCKED]" }
        if ($lineCount -gt 300) { $tags += "[>300L]" } elseif ($lineCount -ge 235) { $tags += "[NEAR-CAP]" }
        $AllFiles += [PSCustomObject]@{ Rel = $rel; Lines = $lineCount; Purpose = $purpose; Locked = $isLocked; Tags = ($tags -join " ") }
    }
}
$RulesFile = Join-Path $Root "firestore.rules"
if (Test-Path -LiteralPath $RulesFile) {
    $AllFiles += [PSCustomObject]@{ Rel = "firestore.rules"; Lines = @(Get-Content -LiteralPath $RulesFile).Count; Purpose = "Luật bảo mật Firestore Production"; Locked = $true; Tags = "[LOCKED]" }
}
$AllFiles = @($AllFiles | Sort-Object Rel)
$LockedFiles = @($AllFiles | Where-Object { $_.Locked })

# 2. FILE 01: 01_CONTEXT_AND_LOCKS.md
$F01 = New-Object System.Collections.Generic.List[string]
$F01.Add('# 01 — NGỮ CẢNH DỰ ÁN, HỢP ĐỒNG KIẾN TRÚC & MA TRẬN KHÓA [LOCK-01..06]')
$F01.Add(('> **Xuất tự động:** {0} | **Nhánh:** `{1}` | **HEAD:** `{2}` | **Gói chuẩn 5 file (`auto_memory/_SEND_TO_GEMINI/`)**' -f $NowStr, $Branch, $Commit))
$F01.Add('')
$F01.Add('## CHỈ THỊ CỐT LÕI CHO AI ĐỌC BỘ 5 FILE NÀY')
$F01.Add('1. **Không bịa đường dẫn / tên hàm / API:** Đối chiếu chính xác trong `03_CODEBASE_MAP.md`. Thiếu nội dung file cụ thể thì yêu cầu dán đúng file đó.')
$F01.Add('2. **Bất khả xâm phạm `[LOCK-01..06]`:** Tuyệt đối không sửa file có nhãn `[LOCKED]` khi chưa được Founder cho phép mở khóa có kiểm soát.')
$F01.Add('3. **Physics Quarantine & Ngân sách dòng:** `src/core/` thuần SI (`m, kg, s, N, rad`), **0 DOM, 0 Three.js** (`ui/graphics -> rigging/sim -> core`). File mới/sửa `<= 250` dòng (`// @purpose:` dòng 1); file `[NEAR-CAP]`/`[>300L]` phải tách module mới + hook mỏng.')
$F01.Add('4. **Anti-Cheat & IP 3.0 / v8.9:** Cấm nới ngưỡng Watchdog/Oracle/Perf (`12 mm`, `5% L0`, `0.45 m/frame`, `aspect >= 3.5`, `p95 <= 4.0 ms`), cấm dùng `lerp` giả vật lý; 0% thương hiệu hãng thứ 3, 0% tuyên bố tuân thủ tiêu chuẩn trả phí (`ASME/BTH-1/ISO 3874/DNV/EN/OSHA...`), 0% PII.')
$F01.Add('')
$CtxPath = Join-Path $MemDir "CONTEXT.md"
if (Test-Path -LiteralPath $CtxPath) {
    $F01.Add('---'); $F01.Add('## PHẦN A — NGỮ CẢNH CỐT LÕI (`auto_memory/CONTEXT.md`)')
    foreach ($cl in (Get-Content -LiteralPath $CtxPath -Encoding UTF8)) { $F01.Add($cl) }
    $F01.Add('')
}
if ($StateCleanLines.Count -gt 0) {
    $F01.Add('---'); $F01.Add('## PHẦN B — TRẠNG THÁI, HỢP ĐỒNG DỮ LIỆU & CỤM KHÓA (`STATE.md`)')
    foreach ($sl in $StateCleanLines) { $F01.Add($sl) }
    $F01.Add('')
}
$F01.Add('---'); $F01.Add(('## PHẦN C — DANH SÁCH ĐẦY ĐỦ TỪNG FILE `[LOCKED]` TRÊN MÃ NGUỒN SỐNG ({0} file)' -f $LockedFiles.Count))
foreach ($lf in $LockedFiles) {
    $pTxt = if ($lf.Purpose) { " — $($lf.Purpose)" } else { "" }
    $F01.Add(('- `{0}` ({1}L) **[LOCKED]**{2}' -f $lf.Rel, $lf.Lines, $pTxt))
}
Write-PackFile "01_CONTEXT_AND_LOCKS.md" $F01

# 3. FILE 02: 02_ACTIVE_PLAN_AND_HISTORY.md
$F02 = New-Object System.Collections.Generic.List[string]
$F02.Add('# 02 — KẾ HOẠCH HIỆN TẠI & 20 MỤC NHẬT KÝ MỚI NHẤT')
$F02.Add(('> **Xuất tự động:** {0} | **Nhánh:** `{1}` | **HEAD:** `{2}`' -f $NowStr, $Branch, $Commit))
$F02.Add('')
$PlanPath = Join-Path $MemDir "PLAN.md"
if (Test-Path -LiteralPath $PlanPath) {
    $F02.Add('## PHẦN A — KẾ HOẠCH HIỆN HÀNH (`auto_memory/PLAN.md`)')
    foreach ($pl in (Get-Content -LiteralPath $PlanPath -Encoding UTF8)) { $F02.Add($pl) }
    $F02.Add('')
}
$HistPath = Join-Path $MemDir "HISTORY.md"
if (Test-Path -LiteralPath $HistPath) {
    $F02.Add('---'); $F02.Add('## PHẦN B — 20 MỤC NHẬT KÝ THAY ĐỔI MỚI NHẤT (`auto_memory/HISTORY.md`)')
    $seenEntries = 0
    foreach ($hl in (Get-Content -LiteralPath $HistPath -Encoding UTF8)) {
        if ($hl -match '^##\s*\[Archive Summary\]') { break }
        if ($hl -match '^##\s+\d{4}-\d{2}-\d{2}') { $seenEntries++; if ($seenEntries -gt 20) { break } }
        if ($seenEntries -ge 1) { $F02.Add($hl) }
    }
}
Write-PackFile "02_ACTIVE_PLAN_AND_HISTORY.md" $F02

# 4. FILE 03: 03_CODEBASE_MAP.md
$Layers = @(
    @{ Name = '1. src/core/ (Physics Quarantine — Thuần SI, 0 DOM, 0 Three.js)'; Rx = '^src/core/' },
    @{ Name = '2. src/rigging/ (Rapier3D Multibody, XPBD Cables & Destruction)'; Rx = '^src/rigging/' },
    @{ Name = '3. src/graphics/ (Three.js Rendering, PBR, Fleet, ISO & STS Builders)'; Rx = '^src/graphics/' },
    @{ Name = '4. src/sim/ & src/simulation/ (Simulation Runtime Parts & Manifest)'; Rx = '^src/(sim|simulation)/' },
    @{ Name = '5. src/ui/ (App UI, Tactical v9, Demo Choreography & Failure Lab)'; Rx = '^src/ui/' },
    @{ Name = '6. src/{academy,studio,seo,saas,app,i18n,utils,debug,styles}/ & firestore.rules'; Rx = '^(src/(academy|studio|seo|saas|app|i18n|utils|debug|styles)/|firestore\.rules$)' },
    @{ Name = '7. test/ (Vitest Unit, Golden, Physics Truth L0–L4 & Chaos Suites)'; Rx = '^test/' },
    @{ Name = '8. e2e/ (Playwright 1920x1080 Visual & Physics Suites)'; Rx = '^e2e/' },
    @{ Name = '9. scripts/ (Governance, Perf Gate & Physics Automation Scripts)'; Rx = '^scripts/' }
)
$VitestCount = @($AllFiles | Where-Object { $_.Rel -match '^test/.*\.test\.(js|mjs)$' }).Count
$E2eCount = @($AllFiles | Where-Object { $_.Rel -match '^e2e/.*\.spec\.js$' }).Count
$NearCapCount = @($AllFiles | Where-Object { $_.Tags -match 'NEAR-CAP' }).Count
$Over300Count = @($AllFiles | Where-Object { $_.Tags -match '>300L' }).Count

$F03 = New-Object System.Collections.Generic.List[string]
$F03.Add('# 03 — BẢN ĐỒ MÃ NGUỒN SỐNG TOÀN DỰ ÁN (CODEBASE ARCHITECTURE MAP)')
$F03.Add(('> **Cập nhật tự động:** {0} | **Tổng file theo dõi:** {1} | **Vitest:** {2} | **Playwright E2E:** {3} | **Khóa `[LOCKED]`:** {4}' -f $NowStr, $AllFiles.Count, $VitestCount, $E2eCount, $LockedFiles.Count))
$F03.Add(('> **Ngân sách dòng:** {0} file `[NEAR-CAP >=235L]` · {1} file `[>300L]` (cấm nhồi thêm code trực tiếp; bắt buộc tách module mới `< 240L`).' -f $NearCapCount, $Over300Count))
$F03.Add('')
$F03.Add('## Lệnh kiểm định chuẩn (`package.json`)')
$F03.Add('- `npm run architecture:gate` | `npm test` | `npm run test:physics` | `npm run test:aaa` | `./scripts/auto_verify.ps1` | `npm run sync:gemini`')
$F03.Add('')
foreach ($layer in $Layers) {
    $matched = @($AllFiles | Where-Object { $_.Rel -match $layer.Rx })
    $F03.Add(('## {0} ({1} file)' -f $layer.Name, $matched.Count))
    foreach ($f in $matched) {
        $pShort = if ($f.Purpose.Length -gt 85) { $f.Purpose.Substring(0, 82) + "..." } else { $f.Purpose }
        $tStr = if ($f.Tags) { " **$($f.Tags)**" } else { "" }
        $pStr = if ($pShort) { " — $pShort" } else { "" }
        $F03.Add(('- `{0}` ({1}L){2}{3}' -f $f.Rel, $f.Lines, $tStr, $pStr))
    }
    $F03.Add('')
}
Write-PackFile "03_CODEBASE_MAP.md" $F03

# 5. FILE 04: 04_LIVE_PHYSICS_AND_QA_AUDIT.md
$LockDiff = @((git diff --name-only src/core/physics-world/ src/core/standards/ firestore.rules src/sim/manifest.js src/utils/ src/seo/mini_tools_engine.js test/seo_mini_tools.test.js 2>$null) | Where-Object { $_ }).Count
$F04 = New-Object System.Collections.Generic.List[string]
$F04.Add('# 04 — KẾT QUẢ KIỂM ĐỊNH VẬT LÝ, HIỆU NĂNG & QA ĐANG CÒN HIỆU LỰC TRÊN HEAD')
$F04.Add(('> **Xuất tự động:** {0} | **Nhánh:** `{1}` | **HEAD:** `{2}` | **`[LOCK-01..06]` diff:** `{3} file`' -f $NowStr, $Branch, $Commit, $LockDiff))
$F04.Add('')
foreach ($sec in @(
    @{ Title = '## 1. Báo cáo Cổng Vật Lý & Hiệu Năng Headless (`auto_memory/physics_report.md`)'; File = 'physics_report.md'; Sep = $false },
    @{ Title = '### Phụ lục 1B — Theo dõi FPS Chromium `1920x1080` (`auto_memory/perf_browser_report.md`)'; File = 'perf_browser_report.md'; Sep = $false },
    @{ Title = '## 2. Báo cáo Giám Định 3D & Vật Lý AAA `1920x1080` (`auto_memory/AAA_DEFECT_REPORT.md`)'; File = 'AAA_DEFECT_REPORT.md'; Sep = $true }
)) {
    $fp = Join-Path $MemDir $sec.File
    if (Test-Path -LiteralPath $fp) {
        if ($sec.Sep) { $F04.Add('---') }
        $F04.Add($sec.Title)
        foreach ($l in (Get-Content -LiteralPath $fp -Encoding UTF8)) { $F04.Add($l) }
        $F04.Add('')
    }
}
$ChaosRep = Join-Path $MemDir "CHAOS_PHYSICS_AUDIT_V80.md"
if (Test-Path -LiteralPath $ChaosRep) {
    $F04.Add('---'); $F04.Add('## 3. Chaos Physics Audit — Bảng Tổng Hợp & Đối Chiếu HEAD Mới Nhất (`CHAOS_PHYSICS_AUDIT_V80.md`)')
    $inKeepSection = $true
    foreach ($cl in (Get-Content -LiteralPath $ChaosRep -Encoding UTF8)) {
        if ($cl -match '^##\s*2\.\s*Chi Tiết Từng Seed') { $inKeepSection = $false }
        if ($cl -match '^<!--\s*V90_HEAD_COMPARE:START\s*-->' -or $cl -match '^##\s*5\.\s*Đối chiếu') { $inKeepSection = $true }
        if ($inKeepSection) { $F04.Add($cl) }
    }
}
Write-PackFile "04_LIVE_PHYSICS_AND_QA_AUDIT.md" $F04

# 6. FILE 05: 05_3D_ASSET_AND_PHYSICS_SPECS.md
$SpecSrc = Join-Path $MemDir "SYSTEM_3D_SPECS_AND_LINKING_SPEC.md"
$F05 = New-Object System.Collections.Generic.List[string]
if (Test-Path -LiteralPath $SpecSrc) { foreach ($sl in (Get-Content -LiteralPath $SpecSrc -Encoding UTF8)) { $F05.Add($sl) } }
Write-PackFile "05_3D_ASSET_AND_PHYSICS_SPECS.md" $F05

# 7. Kiểm định cuối: đúng 5 file & 0% rò rỉ PII / Cloud cá nhân
$Generated = @(Get-ChildItem -LiteralPath $SendDir -File | Sort-Object Name)
if ($Generated.Count -ne 5) { throw "Expected exactly 5 files in auto_memory/_SEND_TO_GEMINI/, found $($Generated.Count)!" }
$PiiHits = 0; $TotalKb = 0
if (-not $Quiet) { Write-Host "`n=== auto_memory/_SEND_TO_GEMINI/ (5-FILE PACK SYNCED) ===" -ForegroundColor Cyan }
foreach ($gf in $Generated) {
    $txt = [System.IO.File]::ReadAllText($gf.FullName, [System.Text.Encoding]::UTF8)
    if ($txt -match '[a-zA-Z0-9._%+\-]+@(gmail|yahoo|outlook|hotmail|icloud)\.[a-z]{2,}') { $PiiHits++ }
    foreach ($sec in $MaskList) { if ($sec -and $txt.Contains($sec)) { $PiiHits++ } }
    $lnCnt = @(Get-Content -LiteralPath $gf.FullName -Encoding UTF8).Count
    $kb = [math]::Round($gf.Length / 1024, 2); $TotalKb += $kb
    if (-not $Quiet) { Write-Host ("  - {0,-38} | {1,5} lines | {2,6:N2} KB" -f $gf.Name, $lnCnt, $kb) }
}
if (-not $Quiet) { Write-Host ("Total: {0} files | {1:N2} KB | PII/Cloud leaks: {2}" -f $Generated.Count, $TotalKb, $PiiHits) -ForegroundColor Green }
if ($PiiHits -gt 0) { throw "PII or Cloud account leak detected in auto_memory/_SEND_TO_GEMINI/!" }
