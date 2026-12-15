# =============================================================================
# SINH BẢN ĐỒ DỰ ÁN: auto_memory/MAP.md  (cây file + số dòng + mục đích + file LOCKED)
#   ./scripts/auto_map.ps1
# AI chạy cuối mỗi lần thay đổi lớn (auto_log.ps1 tự gọi). KHÔNG sửa MAP.md bằng tay.
# Mục đích file lấy từ dòng comment ĐẦU TIÊN, ví dụ:  // @purpose: Tính tổng lương
# =============================================================================
$ErrorActionPreference = "Continue"
$Root = (Get-Location).Path.TrimEnd('\')

$BlockedRoots = @(
    $env:USERPROFILE.TrimEnd('\'),
    $env:SystemRoot.TrimEnd('\'),
    "C:", "D:", "E:",
    "D:\APP PROJECT",
    "D:\APP PROJECT\PHUONG PROJECT",
    "D:\APP PROJECT\PHUONG PROJECT\APP1",
    "D:\APP PROJECT\CMIT"
)
if ($BlockedRoots -contains $Root) {
    Write-Host "DỪNG auto_map: '$Root' là thư mục hệ thống/thư mục cha, không phải thư mục dự án!" -ForegroundColor Red
    exit 1
}

$AiDir = Join-Path $Root "auto_memory"
if (-not (Test-Path $AiDir)) { New-Item -ItemType Directory -Path $AiDir | Out-Null }

$ExcludeDirs = @(
    "node_modules", ".git", "dist", "build", "_BACKUPS_LOCAL", "_HANDOVER_EXPORT", "_DRAFT",
    "_INBOX_HTML", "_canvas_modules", "_second_brain", "_EXTERNAL_REVIEW", "_KIT_UPGRADE_SYNC", "_KIT_INBOX_DIFF",
    "CLAUDE_GEMINI",
    ".next", ".vercel", ".wrangler", "playwright-report", "test-results", "auto_kit", "auto_memory",
    ".cursor", ".agents", "coverage", "AppData", ".github", ".vscode"
)
$GitIgnorePath = Join-Path $Root ".gitignore"
if (Test-Path $GitIgnorePath) {
    foreach ($giLine in (Get-Content $GitIgnorePath -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        $trim = $giLine.Trim()
        if (-not $trim -or $trim.StartsWith('#') -or $trim.StartsWith('!') -or $trim.Contains('*')) { continue }
        $seg = $trim.TrimEnd('/').Replace('\', '/').Split('/')[0]
        if ($seg -and ($ExcludeDirs -notcontains $seg)) { $ExcludeDirs += $seg }
    }
}
$CodeExt = @(".js", ".jsx", ".ts", ".tsx", ".html", ".css", ".vue", ".svelte", ".mjs", ".json", ".ps1", ".sh", ".md", ".rules")
$Skip = @("package-lock.json", "GEMINI.md", "AGENTS.md", "STATE.md", "SPEC.md", "LENH_AT.md", ".tmp_verify_timing.json")
if (Test-Path $GitIgnorePath) {
    foreach ($giLine in (Get-Content $GitIgnorePath -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        $trim = $giLine.Trim()
        if (-not $trim -or $trim.StartsWith('#') -or $trim.StartsWith('!') -or $trim.Contains('*') -or $trim.EndsWith('/')) { continue }
        $leaf = $trim.Replace('\', '/').Split('/')[-1]
        if ($leaf -and $leaf.Contains('.') -and ($Skip -notcontains $leaf)) { $Skip += $leaf }
    }
}

function Get-ProjectFiles($dir) {
    foreach ($item in (Get-ChildItem -LiteralPath $dir -Force -ErrorAction SilentlyContinue)) {
        if ($item.PSIsContainer) {
            if ($ExcludeDirs -contains $item.Name) { continue }
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
            Get-ProjectFiles $item.FullName
        } else {
            if (($CodeExt -contains $item.Extension.ToLower()) -and ($Skip -notcontains $item.Name)) { $item }
        }
    }
}
$Files = @(Get-ProjectFiles $Root) | Sort-Object FullName

function Get-Purpose($file) {
    if ($file.Extension -in ".json", ".md", ".rules") { return "" }
    try {
        $head = Get-Content $file.FullName -TotalCount 6 -Encoding UTF8 -ErrorAction Stop
        foreach ($l in $head) {
            if ($l -match '^\s*(//|#|/\*+|<!--)\s*@purpose:?\s*(.+?)\s*(\*/|-->)?\s*$') { return $Matches[2] }
        }
        foreach ($l in $head) {
            if ($l -match '^\s*(//|#|/\*+|<!--)\s*(.+?)\s*(\*/|-->)?\s*$' -and $Matches[2] -notmatch '^[=\-\*]+$' -and $Matches[2] -notmatch '^!/bin/') { return $Matches[2] }
        }
    } catch {}
    return ""
}

function Get-StateLockedPatterns($rootPath) {
    $stateFile = Join-Path $rootPath "STATE.md"
    $patterns = New-Object System.Collections.Generic.List[string]
    if (-not (Test-Path $stateFile)) { return @() }
    $inLockSection = $false
    foreach ($line in (Get-Content $stateFile -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        if ($line -match '^##\s*3\.') { $inLockSection = $true; continue }
        if ($inLockSection -and ($line -match '^##\s')) { break }
        if (-not $inLockSection) { continue }
        if (($line -notmatch '^\s*\|') -or ($line -match '^\s*\|\s*[-:]+')) { continue }
        if ($line -notmatch 'LOCK-|\[LOCKED\]') { continue }
        $cols = $line -split '\|'
        if ($cols.Count -lt 3) { continue }
        $pathCol = $cols[2]
        $lastDir = ""
        foreach ($m in [regex]::Matches($pathCol, '`([^`]+)`')) {
            $raw = $m.Groups[1].Value.Trim().TrimStart('/').Replace('\', '/')
            if (-not $raw) { continue }
            $expanded = if ($raw -match '^([^{]*)\{([^}]+)\}(.*)$') {
                $pre = $Matches[1]; $mid = $Matches[2]; $post = $Matches[3]
                @($mid -split ',' | ForEach-Object { "$pre$($_.Trim())$post" })
            } else { @($raw) }
            foreach ($item in $expanded) {
                if ($item.Contains('/')) {
                    $idx = $item.LastIndexOf('/')
                    $lastDir = $item.Substring(0, $idx)
                    if (-not $patterns.Contains($item)) { $patterns.Add($item) }
                } elseif ($lastDir -and ($item -notmatch '^\*\.') -and ($item -notmatch '^(firestore\.rules|package\.json)$')) {
                    $joined = "$lastDir/$item"
                    if (-not $patterns.Contains($joined)) { $patterns.Add($joined) }
                } else {
                    if (-not $patterns.Contains($item)) { $patterns.Add($item) }
                }
            }
        }
    }
    return @($patterns)
}

$LockedPatterns = @(Get-StateLockedPatterns $Root)
$Rows = New-Object System.Collections.Generic.List[string]
$Locked = New-Object System.Collections.Generic.List[string]
$Big = New-Object System.Collections.Generic.List[string]
$Total = 0
foreach ($f in $Files) {
    $rel = $f.FullName.Substring($Root.Length + 1).Replace("\", "/")
    $lines = 0
    try { $lines = @(Get-Content $f.FullName -ErrorAction Stop).Count } catch {}
    $Total += $lines
    $isLocked = $false
    if ($f.Extension -notin ".md", ".ps1", ".sh") {
        try { $isLocked = [bool]((Get-Content $f.FullName -TotalCount 5 -Encoding UTF8 -ErrorAction Stop) -match '\[LOCKED\]') } catch {}
    }
    if (-not $isLocked -and $LockedPatterns.Count -gt 0) {
        foreach ($lp in $LockedPatterns) {
            if ($rel -like $lp) { $isLocked = $true; break }
        }
    }
    $flag = ""
    if ($isLocked) { $flag += " 🔒"; $Locked.Add($rel) }
    if ($f.Extension -in ".js", ".jsx", ".ts", ".tsx", ".html", ".css", ".mjs" -and $lines -gt 300) { $flag += " ⚠️>300"; $Big.Add("$rel ($lines dòng)") }
    elseif ($f.Extension -in ".js", ".jsx", ".ts", ".tsx", ".html", ".css", ".mjs" -and $lines -gt 250) { $flag += " ⚠️>250" }
    $Rows.Add("| ``$rel`` | $lines | $(Get-Purpose $f)$flag |")
}

$Branch = ""; $LastCommit = ""
if (Get-Command git -ErrorAction SilentlyContinue) {
    if (Test-Path (Join-Path $Root ".git")) {
        $Branch = (git branch --show-current 2>$null)
        $LastCommit = (git log -1 --pretty="%h %s (%ar)" 2>$null)
    }
}

$Out = New-Object System.Collections.Generic.List[string]
$Out.Add("# BẢN ĐỒ DỰ ÁN (TỰ SINH — KHÔNG SỬA TAY)")
$Out.Add("Cập nhật: $(Get-Date -Format 'yyyy-MM-dd HH:mm') | Nhánh: $Branch | Commit cuối: $LastCommit")
$Out.Add("Tổng: $($Rows.Count) file, $Total dòng. 🔒 = file [LOCKED]. ⚠️ = file sắp/đã quá 300 dòng.")
$Out.Add("")
if ($Big.Count -gt 0) { $Out.Add("## ⚠️ Cần tách (quá 300 dòng)"); $Big | ForEach-Object { $Out.Add("- $_") }; $Out.Add("") }
if ($Locked.Count -gt 0) { $Out.Add("## 🔒 File đã khóa [LOCKED]"); $Locked | ForEach-Object { $Out.Add("- $_") }; $Out.Add("") }
$Out.Add("## Danh sách file")
$Out.Add("| File | Dòng | Mục đích |")
$Out.Add("|---|---|---|")
$Rows | ForEach-Object { $Out.Add($_) }

[IO.File]::WriteAllLines((Join-Path $AiDir "MAP.md"), $Out, (New-Object Text.UTF8Encoding($false)))
Write-Host "Đã cập nhật auto_memory/MAP.md ($($Rows.Count) file, $Total dòng)" -ForegroundColor Green
