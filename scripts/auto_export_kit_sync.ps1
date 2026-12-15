# @purpose: Gom toàn bộ file nâng cấp dùng chung của AI Start Kit Pro V8.2 từ dự án hiện tại vào _KIT_UPGRADE_SYNC/ (kèm SYNC_MANIFEST.md, loại sạch 100% file & chuỗi đặc thù dự án)
param (
    [string[]]$SanitizeTerms = @()
)

$ErrorActionPreference = "Continue"
$SanitizeTerms = @($SanitizeTerms | ForEach-Object { $_ -split '[,;]+' } | Where-Object { $_ -and $_.Trim() } | ForEach-Object { $_.Trim() })
$Root = (Get-Location).Path.TrimEnd('\')
$SyncDir = Join-Path $Root "_KIT_UPGRADE_SYNC"

if (Test-Path $SyncDir) {
    if ($SyncDir -eq (Join-Path $Root "_KIT_UPGRADE_SYNC")) {
        [System.IO.Directory]::Delete($SyncDir, $true)
    }
}
[void][System.IO.Directory]::CreateDirectory($SyncDir)

function Copy-KitFile([string]$Rel) {
    $src = Join-Path $Root $Rel
    if (-not (Test-Path $src)) { return }
    $dst = Join-Path $SyncDir $Rel
    $parent = Split-Path $dst -Parent
    if (-not (Test-Path $parent)) { [void][System.IO.Directory]::CreateDirectory($parent) }
    Copy-Item -LiteralPath $src -Destination $dst -Force
}

function Sanitize-ExportedFile([string]$Rel, [hashtable]$Replacements) {
    $p = Join-Path $SyncDir $Rel
    if (-not (Test-Path $p)) { return }
    $isPs1 = $Rel.ToLower().EndsWith(".ps1")
    $txt = [IO.File]::ReadAllText($p, [Text.UTF8Encoding]::new($false))
    foreach ($k in $Replacements.Keys) {
        if ($k) { $txt = $txt.Replace($k, $Replacements[$k]) }
    }
    [IO.File]::WriteAllText($p, $txt, [Text.UTF8Encoding]::new($isPs1))
}

$ExactFiles = @(
    "AGENTS.md",
    "LENH_AT.md",
    "scripts\check-dist.mjs",
    "_canvas_modules\README.md",
    "_canvas_modules\inbox\.gitkeep",
    "_canvas_modules\integrated\.gitkeep",
    "docs\architecture\adr\ADR-001-strangler-fig.md",
    "docs\architecture\adr\ADR-002-no-new-monolith.md"
)
foreach ($ef in $ExactFiles) { Copy-KitFile $ef }

foreach ($pat in @("auto_*.ps1", "auto_*.sh", "manual_*.ps1", "manual_*.sh", "link-second-brain.*")) {
    Get-ChildItem -LiteralPath (Join-Path $Root "scripts") -Filter $pat -File -ErrorAction SilentlyContinue | ForEach-Object {
        Copy-KitFile ("scripts\" + $_.Name)
    }
}

$autoKitDir = Join-Path $Root "auto_kit"
if (Test-Path $autoKitDir) {
    Get-ChildItem -LiteralPath $autoKitDir -Filter "*.md" -File -ErrorAction SilentlyContinue | ForEach-Object {
        Copy-KitFile ("auto_kit\" + $_.Name)
    }
    $ciDir = Join-Path $autoKitDir "templates_ci_test"
    if (Test-Path $ciDir) {
        Get-ChildItem -LiteralPath $ciDir -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
            Copy-KitFile ($_.FullName.Substring($Root.Length + 1))
        }
    }
}

$SkillsDir = Join-Path $Root ".agents\skills"
if (Test-Path $SkillsDir) {
    Get-ChildItem -LiteralPath $SkillsDir -Recurse -File -ErrorAction SilentlyContinue | ForEach-Object {
        Copy-KitFile ($_.FullName.Substring($Root.Length + 1))
    }
}

$AllowedCursorMdc = New-Object System.Collections.Generic.List[string]
$AllowedCursorMdc.Add("auto_kit.mdc")
if (Test-Path $SkillsDir) {
    Get-ChildItem -LiteralPath $SkillsDir -Directory -ErrorAction SilentlyContinue | ForEach-Object {
        $AllowedCursorMdc.Add("$($_.Name).mdc")
    }
}
$CursorRulesDir = Join-Path $Root ".cursor\rules"
if (Test-Path $CursorRulesDir) {
    Get-ChildItem -LiteralPath $CursorRulesDir -Filter "*.mdc" -File -ErrorAction SilentlyContinue | Where-Object {
        $AllowedCursorMdc -contains $_.Name
    } | ForEach-Object {
        Copy-KitFile (".cursor\rules\" + $_.Name)
    }
}

$projName = Split-Path $Root -Leaf
$TermsToClean = New-Object System.Collections.Generic.List[string]
foreach ($t in $SanitizeTerms) {
    if ($t -and (-not $TermsToClean.Contains($t))) { $TermsToClean.Add($t) }
}
if ($TermsToClean.Count -gt 0) {
    $ReplMap = @{}
    foreach ($t in $TermsToClean) {
        $ReplMap[", `"$t`""] = ""
        $ReplMap["`"$t`", "] = ""
        $ReplMap[$t] = "<PROJECT_NAME>"
    }
    Get-ChildItem -LiteralPath $SyncDir -Recurse -File -Force | Where-Object {
        $_.Extension -in ".md", ".mdc", ".ps1", ".sh", ".mjs", ".toml", ".yml"
    } | ForEach-Object {
        $relPath = $_.FullName.Substring($SyncDir.Length + 1)
        Sanitize-ExportedFile $relPath $ReplMap
    }
}

$GeminiTpl = @'
# GEMINI / ANTIGRAVITY WORKSPACE POINTER (V8.2)

Dự án dùng **1 nguồn luật duy nhất** (chống cắt xén 24 KB và chống nạp trùng):

1. **Luật lõi, 3 Luồng Tốc Độ & Bộ định tuyến V8.2:** Đọc đầy đủ [AGENTS.md](./AGENTS.md) (`<= 16 KB`, tự nạp ở root).
2. **Luật chuyên ngành riêng của dự án (nếu có):** Đặt trong `.agents/rules/` (`always_on`).
3. **Chọn đúng Luồng Tốc Độ (AGENTS.md Mục 9.A):** Hỏi đáp / Việc nhỏ chạy luồng nhanh; Việc lớn đọc `auto_memory/` (`HANDOFF`, `CONTEXT`, `CANVAS_BRIDGE_BLUEPRINT`, `HISTORY`, `PLAN`, `MAP`) + `STATE.md`.
'@
[IO.File]::WriteAllText((Join-Path $SyncDir "GEMINI.template.md"), ($GeminiTpl -replace "`r`n", "`n") + "`n", (New-Object Text.UTF8Encoding($false)))

$nowStr = Get-Date -Format 'yyyy-MM-dd HH:mm'
$ManifestBody = @"
# BỘ ĐỒNG BỘ NGƯỢC VỀ REPO ``AI START KIT PRO`` (V8.2)

**Xuất từ:** ``$projName`` | **Thời điểm:** $nowStr
**Lưu ý:** Khuyên dùng ``.\scripts\manual_pull_from_project.ps1 -SourceProject "<path>"`` tại kho Kit để so sánh 3 chiều (không ghi đè ngược bản cũ), hoặc gửi đề xuất qua ``auto_memory/kit_proposals.md`` -> ``_second_brain/03_KIT_PROPOSALS/``.
"@
[IO.File]::WriteAllText((Join-Path $SyncDir "SYNC_MANIFEST.md"), ($ManifestBody -replace "`r`n", "`n") + "`n", (New-Object Text.UTF8Encoding($false)))

$count = @(Get-ChildItem -LiteralPath $SyncDir -Recurse -File -Force).Count
Write-Host "✅ Đã đóng gói $count file dùng chung sạch 100% vào: $SyncDir" -ForegroundColor Green
