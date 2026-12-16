# @purpose: Chặn commit auto_memory/physics_report.md khi báo cáo KHÔNG PASS hoặc không sinh trên đúng commit HEAD (chống commit báo cáo FAIL/cũ vào snapshot) — chỉ bỏ khỏi vùng stage, KHÔNG xóa file
# Dùng: . "$PSScriptRoot\lib\physics_report_commit_guard.ps1"; Invoke-PhysicsReportCommitGuard   (gọi SAU git add -A, TRƯỚC git commit)

function Invoke-PhysicsReportCommitGuard {
    param([string]$ReportPath = "auto_memory/physics_report.md")
    $staged = @(git diff --cached --name-only 2>$null)
    if ($staged -notcontains $ReportPath) { return $true }

    $head = (git rev-parse --short HEAD 2>$null)
    if ($head) { $head = $head.Trim() }
    $content = (git show ":$ReportPath" 2>$null) -join "`n"
    $status = ""; $commit = ""
    if ($content -match '<!-- physics-gate: status=(\S+) commit=(\S+)') { $status = $Matches[1]; $commit = $Matches[2] }

    $reason = ""
    if (-not $status) { $reason = "bao cao dinh dang cu (khong co dong physics-gate status/commit)" }
    elseif ($status -ne "PASS") { $reason = "trang thai cong = $status (chi PASS moi duoc commit)" }
    elseif ($commit -like "*+dirty") { $reason = "bao cao sinh tren cay dang sua do ($commit)" }
    elseif (-not $head -or -not ($head.StartsWith($commit) -or $commit.StartsWith($head))) { $reason = "bao cao sinh tren commit $commit, HEAD hien tai la $head" }

    if ($reason) {
        git restore --staged -- $ReportPath 2>$null
        Write-Host "[Guard] Bo $ReportPath khoi commit nay: $reason. File van giu nguyen tren may; chay lai 'npm run test:physics' tren commit sach de co bao cao PASS." -ForegroundColor Yellow
        return $false
    }
    return $true
}
