# =============================================================================
# CHỐT TÍNH NĂNG: commit nhánh nháp -> gộp về nhánh chính (main/master) -> gắn tag "stable-..."
#   ./scripts/manual_chot_ban.ps1 -Message "Them bang luong"
# Chỉ chạy khi: đã test local, F12 sạch lỗi đỏ, build OK.
# Script KHÔNG push và KHÔNG deploy — bước đó founder tự quyết sau khi chạy @cloud.
# =============================================================================
param ([string]$Message = "Chot tinh nang")

$ErrorActionPreference = "Continue"
. (Join-Path $PSScriptRoot "lib\physics_report_commit_guard.ps1")
if (-not (Test-Path (Join-Path (Get-Location).Path ".git"))) {
    Write-Host "DỪNG: Thư mục hiện tại chưa có Git (.git)." -ForegroundColor Red
    exit 1
}

# Tìm nhánh chính của dự án (ưu tiên main, sau đó master)
$Branches = @(git branch --format="%(refname:short)" 2>$null)
$BaseBranch = if ($Branches -contains "main") { "main" } elseif ($Branches -contains "master") { "master" } else { "" }

$Branch = (git branch --show-current)
if (-not $BaseBranch) {
    Write-Host "Dự án chưa có nhánh 'main' hay 'master' (đang ở '$Branch')." -ForegroundColor Yellow
    $dirty = git status --porcelain 2>$null
    if ($dirty) { git add -A; [void](Invoke-PhysicsReportCommitGuard); git commit -m $Message | Out-Null }
    $Tag = "stable-$(Get-Date -Format 'yyyyMMdd-HHmm')"
    git tag $Tag
    Write-Host "Đã commit & gắn tag '$Tag' ngay trên nhánh hiện tại '$Branch'." -ForegroundColor Green
    exit 0
}

if ($Branch -eq $BaseBranch) {
    $dirty = git status --porcelain 2>$null
    if ($dirty) { git add -A; [void](Invoke-PhysicsReportCommitGuard); git commit -m $Message | Out-Null }
    $Tag = "stable-$(Get-Date -Format 'yyyyMMdd-HHmm')"
    git tag $Tag
    Write-Host "Đang ở nhánh chính '$BaseBranch'. Đã gắn tag: $Tag" -ForegroundColor Green
    Write-Host "Muốn đưa lên mạng: chạy ./scripts/auto_cloud.ps1 kiểm tra nick rồi mới git push." -ForegroundColor Cyan
    exit 0
}

$dirty = git status --porcelain 2>$null
if ($dirty) {
    git add -A 2>$null
    [void](Invoke-PhysicsReportCommitGuard)
    git commit -m $Message 2>$null | Out-Null
}

git checkout $BaseBranch 2>$null | Out-Null
git merge --no-ff $Branch -m "Gop $Branch : $Message" 2>$null | Out-Null
if ($LASTEXITCODE -ne 0) {
    Write-Host "XUNG ĐỘT khi gộp vào '$BaseBranch'. Đừng tự sửa lung tung: chạy 'git merge --abort' rồi hỏi AI/CTO." -ForegroundColor Red
    exit 1
}

$Tag = "stable-$(Get-Date -Format 'yyyyMMdd-HHmm')"
git tag $Tag
Write-Host "XONG. Nhánh '$BaseBranch' đã có tính năng mới, gắn tag: $Tag" -ForegroundColor Green
Write-Host "Quay lại bản này bất cứ lúc nào: git checkout $Tag" -ForegroundColor Cyan
Write-Host "Muốn đưa lên mạng: chạy ./scripts/auto_cloud.ps1 kiểm tra nick rồi tự tay git push origin $BaseBranch." -ForegroundColor Cyan
