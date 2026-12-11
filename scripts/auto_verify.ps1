# @purpose: Chạy chuỗi cổng kiểm chứng tự động (Health -> Architecture -> Unit/Golden Test -> Build -> Dist -> E2E) phục vụ vòng lặp tự phát hiện & tự sửa lỗi
param (
    [string]$TestFilter = "",
    [switch]$SkipBuild,
    [switch]$WithE2E,
    [string]$E2ESpec = "",
    [string]$E2EProject = "",
    [switch]$AllowLocked
)

$ErrorActionPreference = "Continue"
$Root = (Get-Location).Path.TrimEnd('\')
$Results = New-Object System.Collections.Generic.List[object]
$FailCount = 0

function Has-PkgScript($pkg, [string]$name) {
    if ($null -eq $pkg -or $null -eq $pkg.scripts) { return $false }
    return [bool]($pkg.scripts.PSObject.Properties.Name -contains $name)
}

function Invoke-Gate([string]$GateName, [bool]$Condition, [string]$SkipReason, [scriptblock]$Runner) {
    Write-Host "`n=== [$GateName] ===" -ForegroundColor Cyan
    if (-not $Condition) {
        Write-Host "SKIP: $SkipReason" -ForegroundColor DarkGray
        $Results.Add([pscustomobject]@{ Gate = $GateName; Status = "SKIP"; Note = $SkipReason })
        return $true
    }
    $global:LASTEXITCODE = 0
    & $Runner | Out-Host
    $code = $LASTEXITCODE
    if ($null -eq $code) { $code = 0 }
    if ($code -ne 0) {
        Write-Host "FAIL [$GateName] (exit $code)" -ForegroundColor Red
        $Results.Add([pscustomobject]@{ Gate = $GateName; Status = "FAIL"; Note = "Exit code $code" })
        $script:FailCount++
        return $false
    }
    Write-Host "PASS [$GateName]" -ForegroundColor Green
    $Results.Add([pscustomobject]@{ Gate = $GateName; Status = "PASS"; Note = "OK" })
    return $true
}

$Pkg = $null
$PkgPath = Join-Path $Root "package.json"
if (Test-Path $PkgPath) {
    try { $Pkg = Get-Content $PkgPath -Raw -Encoding UTF8 | ConvertFrom-Json } catch {
        Write-Host "⚠️ Không đọc được package.json: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

# Cổng 1: Health & Memory (auto_check.ps1)
$AutoCheckPath = Join-Path $PSScriptRoot "auto_check.ps1"
$hasCheck = Test-Path $AutoCheckPath
[void](Invoke-Gate "Cong 1: Health & Memory" $hasCheck "Không thấy scripts/auto_check.ps1" {
    if ($AllowLocked) { & $AutoCheckPath -AllowLocked } else { & $AutoCheckPath }
})

# Cổng 2: Architecture Gate
$hasArch = Has-PkgScript $Pkg "architecture:gate"
[void](Invoke-Gate "Cong 2: Architecture Gate" $hasArch "package.json không có script architecture:gate" {
    npm run architecture:gate
})

# Cổng 3: Unit / Golden / IP Tests
$hasTest = [bool]($TestFilter -or (Has-PkgScript $Pkg "test"))
[void](Invoke-Gate "Cong 3: Unit & Golden Tests" $hasTest "package.json không có script test" {
    if ($TestFilter) {
        $filterArgs = @($TestFilter -split '[,\s]+' | Where-Object { $_ })
        npx vitest run @filterArgs
    } else {
        npm test
    }
})

# Cổng 4: Production Build
$runBuild = (-not $SkipBuild) -and (Has-PkgScript $Pkg "build")
$buildSkipWhy = if ($SkipBuild) { "Đang bật -SkipBuild" } else { "package.json không có script build" }
[void](Invoke-Gate "Cong 4: Production Build" $runBuild $buildSkipWhy {
    npm run build
})

# Cổng 5: Dist Hygiene
$runDist = (-not $SkipBuild) -and (Has-PkgScript $Pkg "check:dist")
$distSkipWhy = if ($SkipBuild) { "Đang bật -SkipBuild" } else { "package.json không có script check:dist" }
[void](Invoke-Gate "Cong 5: Dist Hygiene" $runDist $distSkipWhy {
    npm run check:dist
})

# Cổng 6: Real Browser E2E (Playwright)
$runE2E = $WithE2E -and (Has-PkgScript $Pkg "test:ui")
$e2eSkipWhy = if (-not $WithE2E) { "Chưa bật -WithE2E" } else { "package.json không có script test:ui" }
[void](Invoke-Gate "Cong 6: Real Browser E2E" $runE2E $e2eSkipWhy {
    $pwArgs = @("playwright", "test")
    if ($E2ESpec) { $pwArgs += @($E2ESpec -split '[,\s]+' | Where-Object { $_ }) }
    if ($E2EProject) { $pwArgs += @("--project=$E2EProject") }
    $pwArgs += "--reporter=list"
    npx @pwArgs
})

Write-Host "`n================ TỔNG KẾT KIỂM CHỨNG ================" -ForegroundColor Cyan
$Results | Format-Table -AutoSize | Out-String | Write-Host

$gate4Pass = [bool](@($Results | Where-Object { $_.Gate -like "Cong 4:*" -and $_.Status -eq "PASS" }).Count -gt 0)
$gate6Pass = [bool](@($Results | Where-Object { $_.Gate -like "Cong 6:*" -and $_.Status -eq "PASS" }).Count -gt 0)
$label = if ($FailCount -gt 0 -or $SkipBuild) {
    "[MỚI VIẾT CODE - CHƯA BUILD]"
} elseif ($gate6Pass) {
    "[ĐÃ KIỂM THỬ THỰC TẾ]"
} elseif ($gate4Pass) {
    "[ĐÃ BUILD QUA - CHƯA BẤM THỬ]"
} else {
    "[MỚI VIẾT CODE - CHƯA BUILD]"
}
Write-Host "Nhãn trung thực đề xuất: $label" -ForegroundColor Yellow

if ($FailCount -gt 0) {
    Write-Host "❌ Có $FailCount cổng FAIL — sửa theo log gốc (dừng sau 2 lần nếu cùng 1 lỗi phức tạp) rồi chạy lại ./scripts/auto_verify.ps1" -ForegroundColor Red
    exit 1
}
Write-Host "✅ Toàn bộ cổng kích hoạt đều PASS!" -ForegroundColor Green
exit 0
