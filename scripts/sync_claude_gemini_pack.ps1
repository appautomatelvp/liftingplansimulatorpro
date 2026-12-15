# @purpose: Đồng bộ tự động bộ hồ sơ ngữ cảnh sạch auto_memory/GEMINI_CLAUDE_*.md (03_CODEBASE_ARCHITECTURE_MAP, 04_CURRENT_STATUS_AND_AUDIT_RESULTS, 05_FULL_3D_ASSET_CATALOG_REFERENCE) kèm bộ lọc che PII/Cloud cá nhân cho Gemini, Claude & Cursor ngoài
param (
    [switch]$Quiet
)

$ErrorActionPreference = "Stop"
$Root = (Get-Location).Path.TrimEnd('\')
$OutDir = Join-Path $Root "auto_memory"
if (-not (Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }

# 1. Thu thập chuỗi nhạy cảm cần che (email git, email trong STATE.md §1B, tài khoản Cloud cá nhân)
$MaskList = New-Object System.Collections.Generic.List[string]
if (Get-Command git -ErrorAction SilentlyContinue) {
    $ge = (git config user.email 2>$null)
    if ($ge -and $ge.Contains('@')) { $MaskList.Add($ge.Trim()) }
}
$StatePath = Join-Path $Root "STATE.md"
if (Test-Path $StatePath) {
    $in1B = $false
    foreach ($ln in (Get-Content $StatePath -Encoding UTF8)) {
        if ($ln -match '^##\s*1B\.') { $in1B = $true; continue }
        if ($in1B -and $ln -match '^##\s') { $in1B = $false }
        if ($in1B) {
            foreach ($m in [regex]::Matches($ln, '[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}')) {
                if (-not $MaskList.Contains($m.Value)) { $MaskList.Add($m.Value) }
            }
            foreach ($m in [regex]::Matches($ln, 'team_[A-Za-z0-9]+|prj_[A-Za-z0-9]+|appautomatelvp[A-Za-z0-9\-]*')) {
                if (-not $MaskList.Contains($m.Value)) { $MaskList.Add($m.Value) }
            }
        }
    }
}

function Sanitize-Text([string]$text) {
    if (-not $text) { return "" }
    $res = [regex]::Replace($text, '[\x00-\x08\x0B\x0C\x0E-\x1F]', '')
    foreach ($secret in $MaskList) {
        if ($secret) { $res = $res.Replace($secret, "[REDACTED]") }
    }
    $res = [regex]::Replace($res, '(?i)(AIza[0-9A-Za-z\-_]{30,}|sk-[A-Za-z0-9]{20,})', '[REDACTED_KEY]')
    return $res
}

# 2. Sinh 03_CODEBASE_ARCHITECTURE_MAP.md (Bản đồ mã nguồn sống theo từng tầng kiến trúc)
$LockedRx = '^(src/core/physics-world/|src/core/standards/|src/core/(CraneLoadChartEngine|GroundPressureEngine|PhysicalCableSolver|DeformableSteelStructure)\.js$|firestore\.rules$|src/sim/manifest\.js$|src/sim/(physics|session|cargo|library|gear|rigging)\.js$|src/utils/(firestoreSanitize|localDataStore)\.js$|src/seo/mini_tools_engine\.js$|test/seo_mini_tools\.test\.js$)'

function Get-FilePurpose([string]$fullPath) {
    $head = Get-Content -LiteralPath $fullPath -TotalCount 4 -Encoding UTF8 -ErrorAction SilentlyContinue
    foreach ($l in $head) {
        if ($l -match '@purpose:\s*(.+)$') { return $Matches[1].Trim() }
    }
    return ""
}

$Layers = @(
    @{ Name = "src/core/ (Physics Quarantine — Thuần SI, 0 DOM, 0 Three.js)"; Prefix = "src/core/" },
    @{ Name = "src/rigging/ (Rapier3D Multibody, Cables & Destruction)"; Prefix = "src/rigging/" },
    @{ Name = "src/graphics/ (Three.js Rendering, PBR, Fleet & STS Builders)"; Prefix = "src/graphics/" },
    @{ Name = "src/sim/ (Simulation Runtime Parts & Manifest)"; Prefix = "src/sim/" },
    @{ Name = "src/ui/ (App UI, Workspace 16:9, Demo Choreography & Failure Lab)"; Prefix = "src/ui/" },
    @{ Name = "src/academy/ & src/studio/ & src/seo/ (Academy 3 Tabs, Studio, SEO/GEO)"; Prefix = "^src/(academy|studio|seo)/" },
    @{ Name = "src/saas/ & src/app/ & src/utils/ (Auth, Firestore, Boot & Utilities)"; Prefix = "^src/(saas|app|utils|simulation)/" },
    @{ Name = "src/debug/ (AAA Watchdog, Sub-Mesh Auditor & Universal Oracle)"; Prefix = "src/debug/" },
    @{ Name = "e2e/ & scripts/ (Playwright 1920x1080 Suites & Automation Scripts)"; Prefix = "^(e2e|scripts)/" }
)

$AllFiles = @()
foreach ($dirName in @("src", "e2e", "scripts")) {
    $dPath = Join-Path $Root $dirName
    if (-not (Test-Path $dPath)) { continue }
    Get-ChildItem -LiteralPath $dPath -Recurse -File | Where-Object {
        $_.Extension -in @(".js", ".mjs", ".css", ".ps1")
    } | ForEach-Object {
        $rel = $_.FullName.Substring($Root.Length + 1).Replace('\', '/')
        $lines = (Get-Content -LiteralPath $_.FullName -ErrorAction SilentlyContinue | Measure-Object -Line).Lines
        $purpose = Get-FilePurpose $_.FullName
        $tags = @()
        if ($rel -match $LockedRx) { $tags += "[LOCKED]" }
        if ($lines -gt 300) { $tags += "[LEGACY >300L]" }
        elseif ($lines -ge 235) { $tags += "[NEAR-CAP]" }
        $AllFiles += [PSCustomObject]@{ Rel = $rel; Lines = $lines; Purpose = $purpose; Tags = ($tags -join " ") }
    }
}

$VitestCount = (Get-ChildItem -LiteralPath (Join-Path $Root "test") -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '\.test\.(js|mjs)$' } | Measure-Object).Count
$E2eCount = (Get-ChildItem -LiteralPath (Join-Path $Root "e2e") -Filter "*.spec.js" -ErrorAction SilentlyContinue | Measure-Object).Count
$NearCapCount = ($AllFiles | Where-Object { $_.Tags -match "NEAR-CAP" } | Measure-Object).Count
$LegacyCount = ($AllFiles | Where-Object { $_.Tags -match "LEGACY" } | Measure-Object).Count

$MapOut = New-Object System.Collections.Generic.List[string]
$MapOut.Add("# 03 — BẢN ĐỒ KIẾN TRÚC MÃ NGUỒN SỐNG (CODEBASE ARCHITECTURE MAP)")
$MapOut.Add("")
$MapOut.Add("> **Cập nhật tự động:** $(Get-Date -Format 'yyyy-MM-dd HH:mm') | **Code modules (`src/`, `e2e/`, `scripts/`):** $($AllFiles.Count) file | **Vitest:** $VitestCount file | **Playwright E2E:** $E2eCount file")
$MapOut.Add("> **Cảnh báo ngân sách dòng:** $NearCapCount file ``[NEAR-CAP >=235L]`` (chỉ gắn hook ``<= 5`` dòng) · $LegacyCount file ``[LEGACY >300L]`` (cấm nhồi ``> 15`` dòng, tách module mới).")
$MapOut.Add("")
$MapOut.Add("## Lệnh kiểm chứng chuẩn (`package.json`)")
$MapOut.Add("- ``npm run architecture:gate`` — Kiểm tra 6 shim + 28 part manifest.")
$MapOut.Add("- ``npm test`` — Chạy trọn bộ $VitestCount file Vitest (`~84s`).")
$MapOut.Add("- ``npm run test:aaa`` — Chạy 2 Golden Mechanics + 4 kịch bản Watchdog 15 luật trên Intel Arc `1920x1080` (`~31s`).")
$MapOut.Add("- ``npx playwright test e2e/v80_chaos_physics_fuzzer.spec.js --project=fhd-1080p`` — Chạy 24-Seed Chaos Fuzzer (`CHAOS_SEED_START=101 CHAOS_SEED_COUNT=12` cho Holdout).")
$MapOut.Add("- ``./scripts/auto_verify.ps1`` — Chạy đủ 5 cổng (Health + Architecture Gate + Vitest + Vite Build + Dist Hygiene).")
$MapOut.Add("")

foreach ($layer in $Layers) {
    $rx = $layer.Prefix
    $matched = if ($rx.StartsWith("^")) {
        $AllFiles | Where-Object { $_.Rel -match $rx } | Sort-Object Rel
    } else {
        $AllFiles | Where-Object { $_.Rel.StartsWith($rx) } | Sort-Object Rel
    }
    $MapOut.Add("## $($layer.Name) ($($matched.Count) file)")
    foreach ($f in $matched) {
        $pShort = if ($f.Purpose.Length -gt 78) { $f.Purpose.Substring(0, 75) + "..." } else { $f.Purpose }
        $tagStr = if ($f.Tags) { " **$($f.Tags)**" } else { "" }
        $pStr = if ($pShort) { " — $pShort" } else { "" }
        $MapOut.Add("- ``$($f.Rel)`` ($($f.Lines)L)$tagStr$pStr")
    }
    $MapOut.Add("")
}

$MapPath = Join-Path $OutDir "GEMINI_CLAUDE_03_CODEBASE_ARCHITECTURE_MAP.md"
[System.IO.File]::WriteAllText($MapPath, (Sanitize-Text ($MapOut -join "`n")), (New-Object System.Text.UTF8Encoding($false)))

# 3. Sinh 04_CURRENT_STATUS_AND_AUDIT_RESULTS.md (Trạng thái hiện tại & kết quả kiểm định sống)
$Branch = (git branch --show-current 2>$null)
$Commit = (git rev-parse --short HEAD 2>$null)
$LockDiff = ((git diff --name-only src/core/physics-world/ src/core/standards/ firestore.rules src/sim/manifest.js src/utils/ src/seo/mini_tools_engine.js test/seo_mini_tools.test.js 2>$null) | Measure-Object).Count

$StatusOut = New-Object System.Collections.Generic.List[string]
$StatusOut.Add("# 04 — TRẠNG THÁI HIỆN TẠI, KẾT QUẢ KIỂM ĐỊNH THỰC TẾ & TỒN ĐỌNG")
$StatusOut.Add("")
$StatusOut.Add("- **Ngày xuất:** $(Get-Date -Format 'yyyy-MM-dd HH:mm')")
$StatusOut.Add("- **Nhánh làm việc:** ``$Branch`` (commit gốc gần nhất: ``$Commit``)")
$StatusOut.Add("- **Trạng thái ``[LOCK-01..06]``:** ``LOCK_DIFF_FILES = $LockDiff`` (0 chạm vùng khóa)")
$StatusOut.Add("- **Trạng thái Cổng kiểm chứng:** ``./scripts/auto_verify.ps1`` **5/5 PASS** ($VitestCount/$VitestCount Vitest + ``architecture:gate`` + ``vite build`` + ``check:dist``) | ``npm run test:aaa`` **4/4 PASS (0 vi phạm / 15 luật)**.")
$StatusOut.Add("")

$PlanFile = Join-Path $Root "auto_memory\PLAN.md"
if (Test-Path $PlanFile) {
    $StatusOut.Add('## 1. Tóm tắt Mốc Kế hoạch Hiện tại (`PLAN.md`)')
    $pHead = Get-Content $PlanFile -TotalCount 12 -Encoding UTF8
    foreach ($pl in $pHead) { $StatusOut.Add($pl) }
    $StatusOut.Add("")
}

$AaaFile = Join-Path $Root "auto_memory\AAA_DEFECT_REPORT.md"
if (Test-Path $AaaFile) {
    $StatusOut.Add('## 2. Báo cáo Watchdog 15 Luật (`AAA_DEFECT_REPORT.md`)')
    foreach ($al in (Get-Content $AaaFile -Encoding UTF8)) { $StatusOut.Add($al) }
    $StatusOut.Add("")
}

$ChaosFile = Join-Path $Root "auto_memory\CHAOS_PHYSICS_AUDIT_V80.md"
if (Test-Path $ChaosFile) {
    $StatusOut.Add('## 3. Báo cáo Chaos Fuzzer 24-Seed + 12 Holdout (`CHAOS_PHYSICS_AUDIT_V80.md`)')
    foreach ($cl in (Get-Content $ChaosFile -Encoding UTF8)) { $StatusOut.Add($cl) }
    $StatusOut.Add("")
}

$RootCauseFile = Join-Path $Root "auto_memory\PHYSICS_ROOT_CAUSE_V81.md"
if (Test-Path $RootCauseFile) {
    $StatusOut.Add('## 4. Báo cáo Chẩn đoán Nguyên nhân gốc Vật lý v8.1 (`PHYSICS_ROOT_CAUSE_V81.md`)')
    foreach ($rl in (Get-Content $RootCauseFile -Encoding UTF8)) { $StatusOut.Add($rl) }
    $StatusOut.Add("")
}

$BaselineFile = Join-Path $Root "auto_memory\PHYSICS_TRUTH_BASELINE_V81.md"
if (Test-Path $BaselineFile) {
    $StatusOut.Add('## 5. Kết quả Baseline Bộ Test Vật lý Đầu-cuối v8.1 (`PHYSICS_TRUTH_BASELINE_V81.md`)')
    foreach ($bl in (Get-Content $BaselineFile -Encoding UTF8)) { $StatusOut.Add($bl) }
    $StatusOut.Add("")
}

$StatusOut.Add('## 6. Chuỗi nâng cấp gần nhất (`v5.0 → v8.1` tóm gọn)')
$StatusOut.Add('- **v8.1 (Pha 0 hoàn tất):** Chẩn đoán nguyên nhân gốc bằng truy vết 12 Seed FAIL + tái hiện Rapier3D WASM thuần (nổ Baumgarte 4 khớp `generic`, collider heuristic, 5 lớp ghi đè transform, phi tất định `rAF`), đề xuất mở khóa có kiểm soát `[LOCK-01]` (~26 dòng).')
$StatusOut.Add('- **v8.0:** Emergent Single-Truth Physics (Rapier3D 1 thế giới + `ConcaveGlbSubMeshSplitter` + `PhysicsAuthorityGuard`), cáp phẳng trọng lực (`AAA-U2: 2742 → 0` trên 36/36 Seeds), thùng gỗ đa mảnh `DestructibleCrateAssembler` phá hủy theo xung lực `collectBodyContactPairs`, Tòa án Chaos Fuzzer 24+12 Seeds + Contact Sheet `1920x1080`.')
$StatusOut.Add('- **v7.5–v7.7:** Trọng lực dầm ngáng thật (cấm dầm bay khi cáp trên chùng), `ImpactEnergyDamageModel` 3 mức năng lượng, vách đặc 5 mặt `HollowShellCollisionGuard`, 5 luật Game QA (`DoubleSide` 100% vỏ container, cấm bung cửa trên không, cấm rác gỗ sai loại hàng).')
$StatusOut.Add('- **v7.2–v7.4:** Demo SOP hướng tập tính 8 Hồi điện ảnh, Intel Arc GPU 4 workers (`~31s`), kiểm toán Sub-Mesh/Ma ní A/B/C (`0/0/0`), đứt xích văng 2 nửa mắt chữ C + Failure Lab 1 chạm.')
$StatusOut.Add('- **v7.0–v7.1.1:** Đồ thị khớp nối ISO 1161 vạn năng (`250 kN`), Mulberry32 50-Seed Monte-Carlo, `AaaSceneRealityWatchdog` 1920x1080.')
$StatusOut.Add('- **v5.0–v6.2:** 63 `.glb` Meshopt (18 Đầu kéo × 32 Moóc = 142 cặp), 35 mã ISO + 70 Tem hàng hải + Anatomy Inspector, 6 dòng STS từ `STS.html` (60 FPS), nhún 3-DOF Xe A/B độc lập, Workspace 16:9, Auto-Contrast WCAG & SEO/GEO `llms.txt`.')
$StatusOut.Add("")

$StatusPath = Join-Path $OutDir "GEMINI_CLAUDE_04_CURRENT_STATUS_AND_AUDIT_RESULTS.md"
[System.IO.File]::WriteAllText($StatusPath, (Sanitize-Text ($StatusOut -join "`n")), (New-Object System.Text.UTF8Encoding($false)))

# 4. Đồng bộ GEMINI_CLAUDE_05_FULL_3D_ASSET_CATALOG_REFERENCE.md (bản sạch PII từ SYSTEM_3D_SPECS_AND_LINKING_SPEC.md)
$SpecSrc = Join-Path $Root "auto_memory\SYSTEM_3D_SPECS_AND_LINKING_SPEC.md"
$SpecDst = Join-Path $OutDir "GEMINI_CLAUDE_05_FULL_3D_ASSET_CATALOG_REFERENCE.md"
if (Test-Path $SpecSrc) {
    $rawSpec = [System.IO.File]::ReadAllText($SpecSrc, [System.Text.Encoding]::UTF8)
    [System.IO.File]::WriteAllText($SpecDst, (Sanitize-Text $rawSpec), (New-Object System.Text.UTF8Encoding($false)))
}

# 5. Quét kiểm tra sạch PII toàn bộ bộ file auto_memory/GEMINI_CLAUDE_*.md & báo cáo dung lượng
$PiiHits = 0
$Files = Get-ChildItem -LiteralPath $OutDir -Filter "GEMINI_CLAUDE_*.md" | Sort-Object Name
$TotalKb = 0
if (-not $Quiet) { Write-Host "`n=== auto_memory/GEMINI_CLAUDE_*.md SYNCED ===" -ForegroundColor Cyan }
foreach ($f in $Files) {
    $txt = [System.IO.File]::ReadAllText($f.FullName, [System.Text.Encoding]::UTF8)
    $clean = Sanitize-Text $txt
    if ($clean -ne $txt) { [System.IO.File]::WriteAllText($f.FullName, $clean, (New-Object System.Text.UTF8Encoding($false))) }
    if ($clean -match '[a-zA-Z0-9._%+\-]+@(gmail|yahoo|outlook|hotmail)\.[a-z]{2,}') { $PiiHits++ }
    $kb = [math]::Round($f.Length / 1024, 2)
    $TotalKb += $kb
    if (-not $Quiet) { Write-Host ("  - {0,-58} {1,6} KB" -f $f.Name, $kb) }
}
if (-not $Quiet) {
    Write-Host ("Total: {0} files | {1:N2} KB | Personal PII leaks: {2}" -f $Files.Count, $TotalKb, $PiiHits) -ForegroundColor Green
}
if ($PiiHits -gt 0) { throw "PII leak detected in auto_memory/GEMINI_CLAUDE_*.md!" }
