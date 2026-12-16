# @purpose: Chạy chuỗi cổng kiểm chứng tự động (Health -> Architecture -> Unit/Golden Test -> Build -> Dist -> E2E 4 workers @ 1080p) kèm % + ETA & âm báo beep
param (
    [string]$TestFilter = "",
    [switch]$SkipBuild,
    [switch]$WithE2E,
    [string]$E2ESpec = "",
    [string]$E2EProject = "fhd-1080p",
    [switch]$AllowLocked
)

$ErrorActionPreference = "Continue"
$Root = (Get-Location).Path.TrimEnd('\')
$Results = New-Object System.Collections.Generic.List[object]
$FailCount = 0
$TimingPath = Join-Path $Root ".tmp_verify_timing.json"
$TimingCache = @{}
if (Test-Path $TimingPath) {
    try {
        $raw = Get-Content $TimingPath -Raw -Encoding UTF8 | ConvertFrom-Json
        foreach ($p in $raw.PSObject.Properties) { $TimingCache[$p.Name] = [double]$p.Value }
    } catch {}
}

$TotalGates = if ($WithE2E) { 7 } else { 6 }
$GateIdx = 0
$ScriptWatch = [System.Diagnostics.Stopwatch]::StartNew()

function Has-PkgScript($pkg, [string]$name) {
    if ($null -eq $pkg -or $null -eq $pkg.scripts) { return $false }
    return [bool]($pkg.scripts.PSObject.Properties.Name -contains $name)
}

function Play-CompletionBeep([bool]$IsSuccess) {
    if ($env:CI) { return }
    try {
        if ($IsSuccess) { [console]::beep(880, 120); [console]::beep(1175, 160) }
        else { [console]::beep(330, 320) }
    } catch {}
}

function Invoke-Gate([string]$GateName, [bool]$Condition, [string]$SkipReason, [scriptblock]$Runner) {
    $script:GateIdx++
    $pct = [math]::Min(100, [math]::Round((($script:GateIdx - 1) / [math]::Max(1, $TotalGates)) * 100))
    $est = if ($TimingCache.ContainsKey($GateName)) { "ETA ~$([math]::Round($TimingCache[$GateName]))s" } else { "ETA --" }
    Write-Host "`n[$pct% | Gate $($script:GateIdx)/$TotalGates | $est] === [$GateName] ===" -ForegroundColor Cyan
    if (-not $Condition) {
        Write-Host "SKIP: $SkipReason" -ForegroundColor DarkGray
        $Results.Add([pscustomobject]@{ Gate = $GateName; Status = "SKIP"; Time = "0.0s"; Note = $SkipReason })
        return $true
    }
    $sw = [System.Diagnostics.Stopwatch]::StartNew()
    $global:LASTEXITCODE = 0
    & $Runner | Out-Host
    $sw.Stop()
    $sec = [math]::Round($sw.Elapsed.TotalSeconds, 1)
    $TimingCache[$GateName] = $sec
    $code = $LASTEXITCODE
    if ($null -eq $code) { $code = 0 }
    if ($code -ne 0) {
        # exit 2 = INCONCLUSIVE (cổng hiệu năng không kết luận được do môi trường) — vẫn tính là KHÔNG ĐẠT, nhưng ghi rõ nhãn
        $st = if ($code -eq 2) { "INCONCLUSIVE" } else { "FAIL" }
        Write-Host "$st [$GateName] (${sec}s, exit $code)" -ForegroundColor Red
        $Results.Add([pscustomobject]@{ Gate = $GateName; Status = $st; Time = "${sec}s"; Note = "Exit code $code" })
        $script:FailCount++
        return $false
    }
    Write-Host "PASS [$GateName] (${sec}s)" -ForegroundColor Green
    $Results.Add([pscustomobject]@{ Gate = $GateName; Status = "PASS"; Time = "${sec}s"; Note = "OK" })
    return $true
}

$Pkg = $null
$PkgPath = Join-Path $Root "package.json"
if (Test-Path $PkgPath) {
    try { $Pkg = Get-Content $PkgPath -Raw -Encoding UTF8 | ConvertFrom-Json } catch {
        Write-Host "⚠️ Không đọc được package.json: $($_.Exception.Message)" -ForegroundColor Yellow
    }
}

# Cổng 1: Health & Memory
$AutoCheckPath = Join-Path $PSScriptRoot "auto_check.ps1"
[void](Invoke-Gate "Cong 1: Health & Memory" (Test-Path $AutoCheckPath) "Không thấy scripts/auto_check.ps1" {
    if ($AllowLocked) { & $AutoCheckPath -AllowLocked } else { & $AutoCheckPath }
})

# Cổng 2: Architecture Gate
[void](Invoke-Gate "Cong 2: Architecture Gate" (Has-PkgScript $Pkg "architecture:gate") "Không có architecture:gate" {
    npm run architecture:gate
})

# Cổng 2b: Physics Truth & Contract Gate (v8.1)
[void](Invoke-Gate "Cong 2b: Physics Truth Gate" (Has-PkgScript $Pkg "test:physics") "Không có test:physics" {
    npm run test:physics
})

# Cổng 3: Unit / Golden / IP Tests (with live progress bar + ETA)
$hasTest = [bool]($TestFilter -or (Has-PkgScript $Pkg "test"))
[void](Invoke-Gate "Cong 3: Unit & Golden Tests" $hasTest "Không có script test" {
    if ($TestFilter) {
        $filterArgs = @($TestFilter -split '[,\s]+' | Where-Object { $_ })
        npx vitest run --reporter=./scripts/vitest_progress_reporter.mjs @filterArgs
    } else {
        npm test
    }
})

# Cổng 4: Production Build
$runBuild = (-not $SkipBuild) -and (Has-PkgScript $Pkg "build")
[void](Invoke-Gate "Cong 4: Production Build" $runBuild ($(if ($SkipBuild) { "Đang bật -SkipBuild" } else { "Không có build" })) {
    npm run build
})

# Cổng 5: Dist Hygiene
$runDist = (-not $SkipBuild) -and (Has-PkgScript $Pkg "check:dist")
[void](Invoke-Gate "Cong 5: Dist Hygiene" $runDist ($(if ($SkipBuild) { "Đang bật -SkipBuild" } else { "Không có check:dist" })) {
    npm run check:dist
})

# Cổng 6: Real Browser E2E (Playwright 4 workers @ fhd-1080p; keeps --reporter=list for CI/governance)
$runE2E = $WithE2E -and (Has-PkgScript $Pkg "test:ui")
[void](Invoke-Gate "Cong 6: Real Browser E2E" $runE2E ($(if (-not $WithE2E) { "Chưa bật -WithE2E" } else { "Không có test:ui" })) {
    Remove-Item -Path (Join-Path $Root "test-results/aaa_shards") -Recurse -Force -ErrorAction SilentlyContinue
    $pwArgs = @("playwright", "test")
    if ($E2ESpec) { $pwArgs += @($E2ESpec -split '[,\s]+' | Where-Object { $_ }) }
    if ($E2EProject) { $pwArgs += @("--project=$E2EProject") }
    if ($env:CI) { $pwArgs += "--reporter=list" } else { $pwArgs += @("--workers=4", "--reporter=./scripts/playwright_progress_reporter.mjs") }
    npx @pwArgs
})

try { ($TimingCache | ConvertTo-Json) | Set-Content -Path $TimingPath -Encoding UTF8 } catch {}
$ScriptWatch.Stop()
$TotalSec = [math]::Round($ScriptWatch.Elapsed.TotalSeconds, 1)

Write-Host "`n================ TỔNG KẾT KIỂM CHỨNG (${TotalSec}s) ================" -ForegroundColor Cyan
$Results | Format-Table -AutoSize | Out-String | Write-Host

$gate4Pass = [bool](@($Results | Where-Object { $_.Gate -like "Cong 4:*" -and $_.Status -eq "PASS" }).Count -gt 0)
$gate6Pass = [bool](@($Results | Where-Object { $_.Gate -like "Cong 6:*" -and $_.Status -eq "PASS" }).Count -gt 0)
$label = if ($FailCount -gt 0 -or $SkipBuild) { "[MỚI VIẾT CODE - CHƯA BUILD]" }
elseif ($gate6Pass) { "[ĐÃ KIỂM THỬ THỰC TẾ]" }
elseif ($gate4Pass) { "[ĐÃ BUILD QUA - CHƯA BẤM THỬ]" }
else { "[MỚI VIẾT CODE - CHƯA BUILD]" }
Write-Host "Nhãn trung thực đề xuất: $label" -ForegroundColor Yellow

if ($FailCount -gt 0) {
    Play-CompletionBeep $false
    Write-Host "❌ Có $FailCount cổng FAIL — sửa theo log gốc rồi chạy lại ./scripts/auto_verify.ps1" -ForegroundColor Red
    exit 1
}
Play-CompletionBeep $true
Write-Host "✅ Toàn bộ cổng kích hoạt đều PASS! (${TotalSec}s)" -ForegroundColor Green
exit 0
