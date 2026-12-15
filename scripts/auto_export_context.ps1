# @purpose: Gom gọn ngữ cảnh dự án + luật + [LOCKED] + file code mục tiêu thành 1 file duy nhất (_EXTERNAL_REVIEW/PROJECT_BRIEF_FOR_AI.md) để hỏi/kiểm thử độc lập trên Claude/Gemini Web (đã che email/Cloud cá nhân)
param (
    [string]$Topic = "Kiểm thử độc lập / Phản biện kiến trúc",
    [string]$Files = "",
    [int]$HistoryCount = 10,
    [switch]$IncludeRules
)

$ErrorActionPreference = "Continue"
$Root = (Get-Location).Path.TrimEnd('\')
$OutDir = Join-Path $Root "_EXTERNAL_REVIEW"
if (-not (Test-Path $OutDir)) { New-Item -ItemType Directory -Path $OutDir | Out-Null }
$OutPath = Join-Path $OutDir "PROJECT_BRIEF_FOR_AI.md"

$ProjLeaf = Split-Path $Root -Leaf
$SecretsToMask = New-Object System.Collections.Generic.List[string]
$AccountsToMask = New-Object System.Collections.Generic.List[string]
$IgnoredAcct = @("admin", "developer", "founder", "owner", "github", "vercel", "cloudflare", "firebase", "pages", "project", "account", "unknown", "default", "guest", "member", "manager", "support", "staging", "production", "https", "master")
function Add-MaskAccount([string]$cand) {
    if (-not $cand) { return }
    $c = $cand.Trim().Trim('`', '"', '''', ' ')
    if ($c.Contains('@') -or $c -match '^https?://') { return }
    if ($c -notmatch '^[A-Za-z0-9][A-Za-z0-9._\-]{4,}$') { return }
    if ($c -match '\.(com|dev|app|io|net|org|vn|local|json|js|ts|md)$') { return }
    if ($c -ieq $ProjLeaf -or ($IgnoredAcct -contains $c.ToLower())) { return }
    if (-not ($AccountsToMask | Where-Object { $_ -ieq $c })) { $AccountsToMask.Add($c) }
}
if (Get-Command git -ErrorAction SilentlyContinue) {
    $ge = (git config user.email 2>$null)
    if ($ge -and $ge.Contains('@')) { $SecretsToMask.Add($ge.Trim()) }
    $gu = (git config user.name 2>$null)
    if ($gu) { Add-MaskAccount $gu }
}

$Out = New-Object System.Collections.Generic.List[string]
$Out.Add("# HỒ SƠ NGỮ CẢNH DỰ ÁN CHO AI ĐỘC LẬP (EXTERNAL REVIEW BRIEF)")
$Out.Add("> **Ngày xuất:** $(Get-Date -Format 'yyyy-MM-dd HH:mm') | **Chủ đề cần hỏi / kiểm thử:** $Topic")
$Out.Add("")
$Out.Add("## VAI TRÒ & QUY TẮC BẮT BUỘC CHO AI ĐỌC FILE NÀY")
$Out.Add("1. Đóng vai **Independent Reviewer / QA Auditor**: phản biện thẳng thắn, chỉ ra lỗ hổng logic, xung đột kiến trúc hoặc thiếu sót kiểm thử.")
$Out.Add("2. **KHÔNG bịa tên hàm/file/API** nằm ngoài dữ liệu trong hồ sơ này; thiếu dữ liệu code thì yêu cầu cung cấp đúng file từ danh sách cấu trúc.")
$Out.Add("3. **Tôn trọng tuyệt đối danh sách `[LOCKED]`** trong `STATE.md` Mục 3; không đề xuất sửa bừa các file đang khóa.")
$Out.Add("4. Trả lời trực diện bằng **tiếng Việt**, ngắn gọn, có phương án cụ thể.")
$Out.Add("")

function Append-FileSection([string]$Title, [string]$RelPath) {
    $p = Join-Path $Root $RelPath
    if (-not (Test-Path $p)) { return }
    $Out.Add("## $Title (``$RelPath``)")
    $Out.AddRange([string[]](Get-Content $p -Encoding UTF8 -ErrorAction SilentlyContinue))
    $Out.Add("")
}

Append-FileSection "1. NGỮ CẢNH CỐT LÕI" "auto_memory\CONTEXT.md"
Append-FileSection "2. TRẠM TIẾP SỨC PHIÊN HIỆN TẠI" "auto_memory\HANDOFF.md"

$StatePath = Join-Path $Root "STATE.md"
if (Test-Path $StatePath) {
    $Out.Add("## 3. TRẠNG THÁI, HỢP ĐỒNG DỮ LIỆU & DANH SÁCH [LOCKED] (``STATE.md``)")
    $skip1B = $false
    foreach ($line in (Get-Content $StatePath -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        if ($line -match '^##\s*1B\.') {
            $skip1B = $true
            $Out.Add("_Mục 1B (Hồ sơ tài khoản Cloud cá nhân) đã được ẩn tự động khi xuất ra ngoài._")
            continue
        }
        if ($skip1B) {
            foreach ($em in [regex]::Matches($line, '[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}')) {
                $v = $em.Value.Trim()
                if ($v -and (-not $SecretsToMask.Contains($v))) { $SecretsToMask.Add($v) }
            }
            if ($line -match '^\s*\|' -and $line -notmatch '^\s*\|\s*[-:]+' -and $line -notmatch 'Nền tảng') {
                $c1B = @($line.Trim().Trim('|').Split('|') | ForEach-Object { $_.Trim() })
                if ($c1B.Count -ge 2) {
                    foreach ($gm in [regex]::Matches($c1B[1], 'github\.com[:/]([A-Za-z0-9][A-Za-z0-9\-]{2,})/')) {
                        Add-MaskAccount $gm.Groups[1].Value
                    }
                    $clean1B = ($c1B[1] -replace 'https?://\S+|git@\S+', ' ').Trim()
                    $fSeg = (($clean1B -split '[/|,]')[0] -replace '`', '').Trim()
                    if ($fSeg -and $fSeg -notmatch '\s' -and $fSeg -notmatch '^\[.*\]$') {
                        Add-MaskAccount $fSeg
                    }
                }
            }
            if ($line -match '^##\s') { $skip1B = $false } else { continue }
        }
        $Out.Add($line)
    }
    $Out.Add("")
}

$PlanPath = Join-Path $Root "auto_memory\PLAN.md"
if (Test-Path $PlanPath) {
    $pLines = Get-Content $PlanPath -Encoding UTF8 -ErrorAction SilentlyContinue
    if ($pLines -match 'ACTIVE') {
        $Out.Add("## 4. KẾ HOẠCH ĐANG CHẠY (``auto_memory/PLAN.md``)")
        $Out.AddRange([string[]]$pLines)
        $Out.Add("")
    }
}

$HistPath = Join-Path $Root "auto_memory\HISTORY.md"
if (Test-Path $HistPath) {
    $Out.Add("## 5. $HistoryCount MỤC NHẬT KÝ MỚI NHẤT (``auto_memory/HISTORY.md``)")
    $seen = 0
    foreach ($line in (Get-Content $HistPath -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        if ($line -match '^##\s') {
            $seen++
            if ($seen -gt $HistoryCount) { break }
        }
        if ($seen -ge 1) { $Out.Add($line) }
    }
    $Out.Add("")
}

$MapPath = Join-Path $Root "auto_memory\MAP.md"
if (Test-Path $MapPath) {
    $Out.Add("## 6. TÓM TẮT CẤU TRÚC, FILE PHÌNH (>300) & FILE [LOCKED] (``auto_memory/MAP.md``)")
    foreach ($line in (Get-Content $MapPath -Encoding UTF8 -ErrorAction SilentlyContinue)) {
        if ($line -match '^##\s*Danh sách file') { break }
        $Out.Add($line)
    }
    $Out.Add("")
}

$RulesDir = Join-Path $Root ".agents\rules"
if (Test-Path $RulesDir) {
    $ruleFiles = @(Get-ChildItem -LiteralPath $RulesDir -Filter "*.md" -File -ErrorAction SilentlyContinue)
    if ($ruleFiles.Count -gt 0) {
        $Out.Add("## 7. LUẬT CHUYÊN NGÀNH ĐANG ÁP DỤNG (``.agents/rules/``)")
        foreach ($rf in $ruleFiles) {
            if ($IncludeRules) {
                $Out.Add("### ``.agents/rules/$($rf.Name)``")
                $Out.AddRange([string[]](Get-Content $rf.FullName -Encoding UTF8 -ErrorAction SilentlyContinue))
                $Out.Add("")
            } else {
                $Out.Add("- ``.agents/rules/$($rf.Name)`` ($([math]::Round($rf.Length / 1KB, 1)) KB) — truyền ``-IncludeRules`` nếu muốn nhúng toàn văn.")
            }
        }
        $Out.Add("")
    }
}

if ($Files) {
    $Out.Add("## 8. MÃ NGUỒN CÁC FILE MỤC TIÊU ĐÍNH KÈM")
    foreach ($rel in ($Files -split '[,;]' | ForEach-Object { $_.Trim() } | Where-Object { $_ })) {
        $fp = Join-Path $Root $rel
        if (-not (Test-Path $fp)) { $Out.Add("- ⚠️ Không thấy file: ``$rel``"); continue }
        $item = Get-Item $fp
        if ($item.Length -gt 102400) { $Out.Add("- ⚠️ Bỏ qua ``$rel`` vì vượt 100 KB ($([math]::Round($item.Length / 1KB, 1)) KB)."); continue }
        $ext = $item.Extension.TrimStart('.')
        $Out.Add("### File: ``$rel``")
        $Out.Add("``````$ext")
        $Out.AddRange([string[]](Get-Content $fp -Encoding UTF8 -ErrorAction SilentlyContinue))
        $Out.Add('```')
        $Out.Add("")
    }
}

$FinalText = $Out -join "`n"
foreach ($sec in ($SecretsToMask | Select-Object -Unique)) {
    if ($sec) { $FinalText = [regex]::Replace($FinalText, [regex]::Escape($sec), "[REDACTED_EMAIL]") }
}
foreach ($acc in ($AccountsToMask | Select-Object -Unique)) {
    if ($acc) { $FinalText = [regex]::Replace($FinalText, '(?<![A-Za-z0-9_])' + [regex]::Escape($acc) + '(?![A-Za-z0-9_])', "[REDACTED_ACCOUNT]") }
}
[IO.File]::WriteAllText($OutPath, $FinalText, (New-Object Text.UTF8Encoding($false)))
$kb = [math]::Round((Get-Item $OutPath).Length / 1KB, 1)
Write-Host "✅ Đã xuất gói ngữ cảnh hỏi AI ngoài: $OutPath ($kb KB)" -ForegroundColor Green
Write-Host "👉 Kéo thả ĐÚNG 1 file này vào Claude / Gemini Web để kiểm thử độc lập (email/Cloud Mục 1B đã được che sạch)." -ForegroundColor Cyan
