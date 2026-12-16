# =============================================================================
# BACKUP KÉP: ZIP (HHmmddMMyyyy) + NHÁNH GIT NHÁP — chạy TRƯỚC khi nhờ AI làm việc lớn
#   ./scripts/auto_backup.ps1 -FeatureName "ten-tinh-nang" -Mode test
#   ./scripts/auto_backup.ps1 -FeatureName "chot-v1" -Mode STABLE
#   Thêm -ExtraCopyDir "E:\BACKUP" để copy luôn zip ra ổ ngoài/Drive.
# Không bao giờ commit thẳng lên main: nếu đang ở main sẽ tách nhánh nháp TRƯỚC.
# =============================================================================
param (
    [string]$FeatureName = "update",
    [string]$Mode = "test",
    [string]$ExtraCopyDir = ""
)

$ErrorActionPreference = "Stop"
$ProjectRoot = (Get-Location).Path.TrimEnd('\')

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
if ($BlockedRoots -contains $ProjectRoot) {
    Write-Host "DỪNG auto_backup: '$ProjectRoot' là thư mục hệ thống/thư mục cha, không phải thư mục dự án!" -ForegroundColor Red
    exit 1
}

$ProjectName = Split-Path $ProjectRoot -Leaf
$Stamp = Get-Date -Format "HHmmddMMyyyy"
$CleanFeature = $FeatureName -replace '[^a-zA-Z0-9_-]', '-'
$CleanMode = if ($Mode -match "STABLE") { "STABLE VERSION" } else { "test" }

$BackupDir = Join-Path $ProjectRoot "_BACKUPS_LOCAL"
if (-not (Test-Path $BackupDir)) { New-Item -ItemType Directory -Path $BackupDir | Out-Null }
$ZipPath = Join-Path $BackupDir "${ProjectName}-${Stamp} (${CleanMode} - ${CleanFeature}).zip"

Write-Host "[1/3] Nén backup (bỏ qua node_modules/.git/_second_brain/_BACKUPS_LOCAL/_HANDOVER_EXPORT)..." -ForegroundColor Yellow
$Exclude = @("node_modules", ".git", "dist", "build", "_BACKUPS_LOCAL", "_HANDOVER_EXPORT", "_EXTERNAL_REVIEW", "_KIT_UPGRADE_SYNC", "_KIT_INBOX_DIFF", "_second_brain", ".next", ".vercel", ".wrangler", "playwright-report", "test-results", "coverage")

function Get-BackupFiles($dir) {
    foreach ($item in (Get-ChildItem -LiteralPath $dir -Force -ErrorAction SilentlyContinue)) {
        if ($item.PSIsContainer) {
            if ($Exclude -contains $item.Name) { continue }
            if ($item.Attributes -band [IO.FileAttributes]::ReparsePoint) { continue }
            Get-BackupFiles $item.FullName
        } else { $item }
    }
}

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path $ZipPath) { Remove-Item $ZipPath -Force }
$zipStream = [System.IO.File]::Open($ZipPath, [System.IO.FileMode]::Create)
$zip = New-Object System.IO.Compression.ZipArchive($zipStream, [System.IO.Compression.ZipArchiveMode]::Create)
try {
    foreach ($f in (Get-BackupFiles $ProjectRoot)) {
        $rel = $f.FullName.Substring($ProjectRoot.Length + 1).Replace("\", "/")
        try {
            [void][System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $f.FullName, $rel, [System.IO.Compression.CompressionLevel]::Optimal)
        } catch { Write-Host "  (bỏ qua file đang bị khoá: $rel)" -ForegroundColor DarkGray }
    }
} finally {
    $zip.Dispose()
    $zipStream.Dispose()
}
Write-Host "  -> $ZipPath ($([math]::Round((Get-Item $ZipPath).Length/1KB,1)) KB)" -ForegroundColor Green

if ($ExtraCopyDir) {
    if (-not (Test-Path $ExtraCopyDir)) { New-Item -ItemType Directory -Path $ExtraCopyDir -Force | Out-Null }
    Copy-Item $ZipPath $ExtraCopyDir -Force
    Write-Host "  -> Đã copy thêm ra: $ExtraCopyDir" -ForegroundColor Green
}

Write-Host "[2/3] Git..." -ForegroundColor Yellow
if (-not (Get-Command git -ErrorAction SilentlyContinue)) { Write-Host "Chưa cài Git — chỉ có bản ZIP." -ForegroundColor Red; exit 0 }
if (-not (Test-Path (Join-Path $ProjectRoot ".gitignore"))) {
    Write-Host "DỪNG phần Git: thiếu .gitignore (sợ commit nhầm file key). ZIP vẫn đã lưu xong." -ForegroundColor Red
    exit 1
}
$prevEAP = $ErrorActionPreference
$ErrorActionPreference = "Continue"
if (-not (Test-Path (Join-Path $ProjectRoot ".git"))) { git init -b main 2>$null | Out-Null }

$Current = (git branch --show-current 2>$null)
$Branch = "draft/${CleanFeature}-${Stamp}"
if ($Current -eq "main" -or $Current -eq "master" -or [string]::IsNullOrEmpty($Current)) {
    git checkout -b $Branch 2>$null | Out-Null
}
$dirty = git status --porcelain 2>$null
if ($dirty) {
    git add -A 2>$null
    . (Join-Path $PSScriptRoot "lib\physics_report_commit_guard.ps1"); [void](Invoke-PhysicsReportCommitGuard)
    git commit -m "Snapshot ${Stamp} (${CleanMode}): truoc khi lam ${CleanFeature}" 2>$null | Out-Null
}
$ErrorActionPreference = $prevEAP

Write-Host "[3/3] Xong." -ForegroundColor Yellow
Write-Host "HOÀN TẤT. Đang đứng ở nhánh: $(git branch --show-current)  (nhánh chính được giữ nguyên)" -ForegroundColor Green
Write-Host "Làm xong & chạy ổn -> ./scripts/manual_chot_ban.ps1 để gộp về nhánh chính." -ForegroundColor Cyan
Write-Host "Làm hỏng muốn bỏ   -> git checkout main  (nhánh nháp vẫn còn, không mất gì)." -ForegroundColor Cyan
