# @purpose: Ghi trạm tiếp sức phiên (auto_memory/HANDOFF.md) để đổi tài khoản Gmail Antigravity không bị đứt mạch suy nghĩ
param (
    [string]$CurrentTask = "",
    [string]$Thinking = "",
    [string]$Excluded = "",
    [string]$NextStep = ""
)

$ErrorActionPreference = "Continue"
$Root = (Get-Location).Path.TrimEnd('\')
$AiDir = Join-Path $Root "auto_memory"
if (-not (Test-Path $AiDir)) { New-Item -ItemType Directory -Path $AiDir | Out-Null }

$Branch = ""; $LastCommit = ""; $DirtyList = @()
if ((Get-Command git -ErrorAction SilentlyContinue) -and (Test-Path (Join-Path $Root ".git"))) {
    $Branch = (git branch --show-current 2>$null)
    $LastCommit = (git log -1 --oneline 2>$null)
    $DirtyList = @(git status --short 2>$null | Where-Object { $_ } | Select-Object -First 15)
}

$PlanFile = Join-Path $AiDir "PLAN.md"
$PlanTitle = ""; $NextPlanStep = ""; $PlanActive = $false
if (Test-Path $PlanFile) {
    $pLines = Get-Content $PlanFile -Encoding UTF8 -ErrorAction SilentlyContinue
    $PlanActive = [bool]($pLines -match 'ACTIVE')
    if ($PlanActive) {
        $h = $pLines | Where-Object { $_ -match '^#\s+' } | Select-Object -First 1
        if ($h) { $PlanTitle = ($h -replace '^#\s+', '').Trim() }
        $pending = $pLines | Where-Object { $_ -match '^\s*-\s*\[\s\]\s+' } | Select-Object -First 1
        if ($pending) { $NextPlanStep = ($pending -replace '^\s*-\s*\[\s\]\s+', '').Trim() }
    }
}

$TaskVal = if ($CurrentTask) { $CurrentTask } elseif ($PlanTitle) { "PLAN.md [ACTIVE]: $PlanTitle" } else { "(Không có task đang chạy dở — đọc CONTEXT.md & 5 mục mới nhất HISTORY.md)" }
$ThinkVal = if ($Thinking) { $Thinking } else { "(Ghi quyết định kỹ thuật & nguyên nhân gốc vừa chốt khi bàn giao phiên)" }
$ExclVal = if ($Excluded) { $Excluded } else { "(Chưa ghi giả thuyết loại trừ — tránh lặp lại cách đã thử thất bại)" }
$NextVal = if ($NextStep) { $NextStep } elseif ($NextPlanStep) { "Thực hiện bước tiếp theo trong PLAN.md: $NextPlanStep" } else { "Đọc CONTEXT.md + STATE.md rồi thực hiện yêu cầu mới của Founder." }

$Out = New-Object System.Collections.Generic.List[string]
$Out.Add("# TRẠM TIẾP SỨC PHIÊN (HANDOFF — ĐỌC ĐẦU TIÊN KHI ĐỔI TÀI KHOẢN GMAIL)")
$Out.Add("> Tự sinh bởi ./scripts/auto_handoff.ps1 — giữ gọn <= 45 dòng & <= 6 KB.")
$Out.Add("")
$Out.Add("1. **Thời điểm & Nhánh/Commit:** $(Get-Date -Format 'yyyy-MM-dd HH:mm') | ``$Branch`` | ``$LastCommit``")
$Out.Add("2. **Việc đang làm:** $TaskVal")
$Out.Add("3. **Mạch suy nghĩ & Quyết định vừa chốt:** $ThinkVal")
$Out.Add("4. **Cách đã thử / Giả thuyết đã loại trừ:** $ExclVal")
$Out.Add("5. **File đang sửa dở (tối đa 15 file):**")
if ($DirtyList.Count -gt 0) {
    foreach ($d in $DirtyList) { $Out.Add("   - ``$($d.Trim())``") }
} else {
    $Out.Add("   - (Working tree sạch)")
}
foreach ($boxRel in @("_canvas_modules\inbox", "_INBOX_HTML\01_NEW_FEATURES")) {
    $boxFull = Join-Path $Root $boxRel
    if (Test-Path $boxFull) {
        $pendingHtml = @(Get-ChildItem -LiteralPath $boxFull -Filter "*.html" -File -ErrorAction SilentlyContinue)
        if ($pendingHtml.Count -gt 0) {
            $hNames = ($pendingHtml | ForEach-Object { $_.Name }) -join ", "
            $Out.Add("   - 📥 Chờ ghép HTML (``$($boxRel.Replace('\','/'))/``): $hNames")
        }
    }
}
$Out.Add("6. **LỆNH TIẾP THEO NGAY LẬP TỨC KHI NICK GMAIL MỚI VÀO:** $NextVal")

$HandoffPath = Join-Path $AiDir "HANDOFF.md"
[IO.File]::WriteAllLines($HandoffPath, $Out, (New-Object Text.UTF8Encoding($false)))
Write-Host "Đã cập nhật auto_memory/HANDOFF.md ($($Out.Count) dòng)" -ForegroundColor Green
