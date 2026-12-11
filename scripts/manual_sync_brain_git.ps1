# @purpose: Sao lưu thủ công có kiểm duyệt (Cỗ máy thời gian Git) cho Kho Trung Tâm Bộ Não Thứ Hai (hiển thị diff -> hỏi xác nhận Y/N -> commit & push GitHub Private Repo)
param (
    [string]$BrainPath = "",
    [switch]$StatusOnly
)

$ErrorActionPreference = "Stop"
$ConfigFile = Join-Path $env:USERPROFILE ".ai_second_brain_path"

if (-not $BrainPath) {
    if ($env:AI_SECOND_BRAIN_PATH) { $BrainPath = $env:AI_SECOND_BRAIN_PATH.Trim() }
    elseif (Test-Path $ConfigFile) {
        $cfg = Get-Content -LiteralPath $ConfigFile -Raw -Encoding UTF8 -ErrorAction SilentlyContinue
        if ($cfg -and $cfg.Trim()) { $BrainPath = $cfg.Trim() }
    }
}
if (-not $BrainPath) {
    $BrainPath = if (Test-Path "D:\") { "D:\SecondBrain" } else { Join-Path $env:USERPROFILE "SecondBrain" }
}
$BrainPath = $BrainPath.Trim().Trim('"').TrimEnd('\')

if (-not (Test-Path $BrainPath)) {
    Write-Host "❌ Không tìm thấy Kho Trung Tâm Bộ Não Thứ Hai tại: $BrainPath" -ForegroundColor Red
    Write-Host "👉 Chạy khởi tạo lần đầu: .\scripts\link-second-brain.ps1 -InitOnly" -ForegroundColor Yellow
    exit 1
}
if (-not (Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Máy chưa cài Git — không thể đồng bộ Git cho Bộ Não Thứ Hai." -ForegroundColor Red
    exit 1
}

Push-Location $BrainPath
try {
    $prevEAP = $ErrorActionPreference
    $ErrorActionPreference = "Continue"

    if (-not (Test-Path (Join-Path $BrainPath ".git"))) {
        Write-Host "ℹ️ Kho SecondBrain chưa bật Git — đang tự khởi tạo git init -b main..." -ForegroundColor Yellow
        git init -b main 2>$null | Out-Null
    }

    $statusLines = @(git status -s 2>$null | Where-Object { $_ })
    $diffStat    = @(git diff --stat 2>$null | Where-Object { $_ })
    $remoteUrl   = (git remote get-url origin 2>$null)

    Write-Host "==================================================================" -ForegroundColor Cyan
    Write-Host " CỖ MÁY THỜI GIAN — BỘ NÃO THỨ HAI (SECOND BRAIN GIT SYNC)" -ForegroundColor Cyan
    Write-Host " Kho trung tâm : $BrainPath" -ForegroundColor White
    Write-Host " GitHub Remote : $(if ($remoteUrl) { $remoteUrl } else { '(Chưa gắn origin — chỉ lưu commit cục bộ)' })" -ForegroundColor DarkGray
    Write-Host "==================================================================" -ForegroundColor Cyan

    if ($statusLines.Count -eq 0) {
        Write-Host "✅ Kho Bộ Não Thứ Hai đang sạch (không có thay đổi mới chưa commit)." -ForegroundColor Green
    } else {
        Write-Host "Danh sách file thay đổi (git status -s):" -ForegroundColor Yellow
        $statusLines | ForEach-Object { Write-Host "  $_" -ForegroundColor White }
        if ($diffStat.Count -gt 0) {
            Write-Host "`nTóm tắt khác biệt (git diff --stat):" -ForegroundColor Yellow
            $diffStat | ForEach-Object { Write-Host "  $_" -ForegroundColor DarkGray }
        }
    }

    if ($StatusOnly) {
        $ErrorActionPreference = $prevEAP
        exit 0
    }

    if ($statusLines.Count -eq 0 -and (-not $remoteUrl)) {
        Write-Host "`n👉 Muốn gắn GitHub Private Repo lần đầu, chạy 2 dòng này trong $BrainPath :" -ForegroundColor Cyan
        Write-Host "   git remote add origin https://github.com/<user-cua-ban>/second-brain-private.git" -ForegroundColor Gray
        Write-Host "   git push -u origin main" -ForegroundColor Gray
        $ErrorActionPreference = $prevEAP
        exit 0
    }

    $ans = Read-Host "`nBạn xác nhận lưu mốc commit (và push nếu đã có origin)? [Y/N]"
    if ($ans -notmatch '^(y|yes)$') {
        Write-Host "Đã hủy — không thay đổi gì." -ForegroundColor Yellow
        $ErrorActionPreference = $prevEAP
        exit 0
    }

    if ($statusLines.Count -gt 0) {
        $msg = "Brain sync $(Get-Date -Format 'yyyy-MM-dd HH:mm')"
        git add -A 2>$null
        git commit -m $msg 2>$null | Out-Null
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Đã commit mốc lịch sử: $msg" -ForegroundColor Green
        } else {
            Write-Host "⚠️ Commit không thành công (kiểm tra git config user.name / user.email)." -ForegroundColor Red
            $ErrorActionPreference = $prevEAP
            exit 1
        }
    }

    if ($remoteUrl) {
        Write-Host "`n⚠️ Kho Bộ Não chứa hồ sơ cá nhân: remote PHẢI là GitHub PRIVATE." -ForegroundColor Yellow
        Write-Host "   Remote hiện tại: $remoteUrl" -ForegroundColor White
        $privAns = Read-Host "Remote đã là PRIVATE? [Y/N]"
        if ($privAns -notmatch '^(y|yes)$') {
            Write-Host "Đã bỏ qua push (commit cục bộ vẫn được giữ an toàn)." -ForegroundColor Yellow
            $ErrorActionPreference = $prevEAP
            exit 0
        }
        Write-Host "Đang đẩy lên GitHub Private Repo ($remoteUrl)..." -ForegroundColor Cyan
        git push -u origin main 2>&1 | Out-Host
        if ($LASTEXITCODE -eq 0) {
            Write-Host "✅ Đã đồng bộ an toàn lên GitHub Private Repo!" -ForegroundColor Green
        } else {
            Write-Host "⚠️ Chưa push được lên remote (commit cục bộ vẫn đã lưu an toàn). Kiểm tra mạng hoặc đăng nhập GitHub." -ForegroundColor Yellow
        }
    } else {
        Write-Host "`nℹ️ Chưa gắn GitHub Private Repo (đã lưu commit cục bộ an toàn). Gắn 1 lần bằng 2 lệnh:" -ForegroundColor Cyan
        Write-Host "   cd `"$BrainPath`" ; git remote add origin https://github.com/<user-cua-ban>/second-brain-private.git" -ForegroundColor Gray
        Write-Host "   git push -u origin main" -ForegroundColor Gray
    }

    $ErrorActionPreference = $prevEAP
} finally {
    Pop-Location
}
exit 0
