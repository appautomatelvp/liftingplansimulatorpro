# =============================================================================
# KIỂM TRA & LIÊN KẾT TÀI KHOẢN CLOUD CỦA THƯ MỤC DỰ ÁN (CHỐNG PUSH / DEPLOY NHẦM NICK)
#   ./scripts/auto_cloud.ps1                                  -> in bảng đối chiếu (chỉ ĐỌC)
#   ./scripts/auto_cloud.ps1 -Action connect -Target github    -> mở trình duyệt đăng nhập/liên kết
#   Target: github | vercel | cloudflare | firebase     (thêm -Logout để đăng xuất nick cũ trước)
# An toàn: máy chưa cài CLI nào thì chỉ báo "Chưa cài CLI", không lỗi/crash.
# Mỗi lệnh kiểm tra có giới hạn 25 giây để không bị treo.
# =============================================================================
param (
    [ValidateSet("check", "connect")]
    [string]$Action = "check",
    [ValidateSet("", "github", "vercel", "cloudflare", "firebase")]
    [string]$Target = "",
    [switch]$Logout,
    [string[]]$For = @()   # nền tảng Founder vừa muốn dùng ngay (VD: -For github,vercel) -> chưa nối = ❌
)

$ErrorActionPreference = "Continue"
# powershell -File truyền "-For a,b" thành 1 chuỗi -> tự tách theo dấu phẩy/chấm phẩy/khoảng trắng
$For = @($For | ForEach-Object { $_ -split '[,;\s]+' } | Where-Object { $_ } | ForEach-Object { $_.ToLower() })
$Root = (Get-Location).Path.TrimEnd('\')
$StatePath = Join-Path $Root "STATE.md"
$MissingCli = "Chưa cài CLI"

# ---------- Tiện ích ----------
function Get-CliPrefix([string]$name) {
    # Ưu tiên bản cài toàn cục; nếu không có thì dùng bản trong node_modules của dự án (npx --no-install)
    if (Get-Command $name -ErrorAction SilentlyContinue) { return @($name) }
    $localBin = Join-Path $Root "node_modules\.bin\$name.cmd"
    if ((Test-Path $localBin) -and (Get-Command npx -ErrorAction SilentlyContinue)) { return @("npx", "--no-install", $name) }
    return $null
}

function Invoke-Cli([string[]]$prefix, [string[]]$cliArgs, [int]$timeoutSec = 25) {
    # Trả về đối tượng { Out; Code; TimedOut }
    $job = Start-Job -ScriptBlock {
        param($dir, $cmd, $rest)
        Set-Location $dir
        $o = (& $cmd @rest 2>&1 | Out-String)
        [pscustomobject]@{ Out = $o; Code = $LASTEXITCODE }
    } -ArgumentList $Root, $prefix[0], (@($prefix | Select-Object -Skip 1) + $cliArgs)
    if (Wait-Job $job -Timeout $timeoutSec) {
        $r = Receive-Job $job
        Remove-Job $job -Force
        return [pscustomobject]@{ Out = ($r.Out); Code = $r.Code; TimedOut = $false }
    }
    Stop-Job $job; Remove-Job $job -Force
    return [pscustomobject]@{ Out = ""; Code = -1; TimedOut = $true }
}

function Get-Emails([string]$text) {
    if (-not $text) { return @() }
    return @([regex]::Matches($text, '[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}') | ForEach-Object { $_.Value.ToLower() } | Select-Object -Unique)
}

function Clean-Cell([string]$s) {
    $v = ($s -replace '`', '').Trim()
    if (-not $v) { return "" }
    if ($v -match '^\[.*\]$' -or $v -match '^\(.*điền.*\)$' -or $v -match '^(\.\.\.|-|—|n/a)$') { return "" }
    return $v
}

# ---------- Đọc "HỒ SƠ CLOUD" (STATE.md mục 1B) ----------
$Expected = @{ github = ""; vercel = ""; cloudflare = ""; firebase = ""; other = "" }
if (Test-Path $StatePath) {
    foreach ($line in (Get-Content $StatePath -Encoding UTF8)) {
        if ($line -notmatch '^\s*\|') { continue }
        $cells = @($line.Trim().Trim('|').Split('|') | ForEach-Object { $_.Trim() })
        if ($cells.Count -lt 2) { continue }
        $label = $cells[0].ToLower()
        $val = Clean-Cell (($cells | Select-Object -Skip 1) -join " / ")
        if ($label -match '^\**\s*github')     { $Expected.github = $val }
        elseif ($label -match '^\**\s*vercel') { $Expected.vercel = $val }
        elseif ($label -match '^\**\s*cloudflare') { $Expected.cloudflare = $val }
        elseif ($label -match '^\**\s*firebase \(') { $Expected.firebase = $val }
        elseif ($label -match '^\**\s*cloud khác') { $Expected.other = $val }
    }
}

# ---------- Thu thập trạng thái máy hiện tại ----------
$Cur = @{}   # key -> @{ Text=...; Detail=...; Cli=$true/$false; Used=$true/$false; LoggedIn=$true/$false }

# a) Git & GitHub
$git = @{ Text = ""; Detail = ""; Cli = $false; Used = $false; LoggedIn = $false }
if (Get-Command git -ErrorAction SilentlyContinue) {
    $git.Cli = $true
    if (Test-Path (Join-Path $Root ".git")) {
        $remote = (git remote -v 2>$null | Select-Object -First 1)
        $uName = (git config --local user.name 2>$null)
        $uMail = (git config --local user.email 2>$null)
        $gName = (git config --global user.name 2>$null)
        $gMail = (git config --global user.email 2>$null)
        $parts = @()
        if ($remote) { $parts += "remote: $(($remote -split '\s+')[1])" }
        if ($uMail) { $parts += "email(local): $uMail" } elseif ($gMail) { $parts += "email(global!): $gMail" }
        if ($uName) { $parts += "user(local): $uName" } elseif ($gName) { $parts += "user(global!): $gName" }
        $git.Text = ($parts -join " | ")
        $git.Used = [bool]$remote
        $git.LoggedIn = [bool]$remote
        if (-not $remote) { $git.Detail = "Chưa có git remote (chưa nối GitHub)" }
    } else { $git.Detail = "Thư mục chưa có .git" }
    $gh = Get-CliPrefix "gh"
    if ($gh) {
        $r = Invoke-Cli $gh @("auth", "status")
        $acct = [regex]::Match($r.Out, 'account\s+([^\s]+)')
        if ($acct.Success) {
            $ghUser = $acct.Groups[1].Value
            $git.Text += " | gh: $ghUser"
            $remOwner = [regex]::Match($git.Text, 'github\.com[:/]([^/\s]+)/')
            if ($remOwner.Success -and ($remOwner.Groups[1].Value.ToLower() -ne $ghUser.ToLower())) {
                $git.Detail = "LỆCH NICK gh CLI ('$ghUser' != chủ repo '$($remOwner.Groups[1].Value)')"
                $git.GhMismatch = $true
            }
        } elseif ($r.Out -match 'not logged') { $git.Text += " | gh: chưa đăng nhập" }
    } else { $git.Text += " | gh: $MissingCli" }
}
$Cur.github = $git

# b) Vercel
$vc = @{ Text = ""; Detail = ""; Cli = $false; Used = $false; LoggedIn = $false }
$vcProj = Join-Path $Root ".vercel\project.json"
if ((Test-Path $vcProj) -or (Test-Path (Join-Path $Root "vercel.json"))) { $vc.Used = $true }
if (Test-Path $vcProj) {
    try { $j = Get-Content $vcProj -Raw | ConvertFrom-Json; $vc.Text = "project: $($j.projectId) | org: $($j.orgId)"; $vc.LoggedIn = $true } catch {}
} elseif ($vc.Used) { $vc.Detail = "Chưa chạy vercel link" }
$vcCli = Get-CliPrefix "vercel"
if ($vcCli) {
    $vc.Cli = $true
    $r = Invoke-Cli $vcCli @("whoami")
    $who = (($r.Out -split "`n") | ForEach-Object { $_.Trim() } | Where-Object { $_ -match '^[A-Za-z0-9][A-Za-z0-9_.\-@]{1,}$' -and $_ -notmatch '^(Vercel|CLI|Error|npm|warn)' } | Select-Object -Last 1)
    if ($r.TimedOut) { $vc.Text += " | whoami: quá thời gian" }
    elseif ($who -and $r.Code -eq 0) { $vc.Text += " | đang đăng nhập: $($who.Trim())"; $vc.LoggedIn = $true; if (-not $vc.Used) { $vc.Used = $false } }
    else { $vc.Text += " | whoami: chưa đăng nhập" }
} else { $vc.Text += " | $MissingCli" }
$Cur.vercel = $vc

# c) Cloudflare
$cf = @{ Text = ""; Detail = ""; Cli = $false; Used = $false; LoggedIn = $false }
$wr = Get-ChildItem $Root -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -match '^wrangler\.(toml|json|jsonc)$' } | Select-Object -First 1
if ($wr) { $cf.Used = $true; $nm = [regex]::Match((Get-Content $wr.FullName -Raw), '"?name"?\s*[=:]\s*"([^"]+)"'); $cf.Text = "$($wr.Name)" + $(if ($nm.Success) { " (name: $($nm.Groups[1].Value))" } else { "" }) }
elseif ((Test-Path (Join-Path $Root "functions")) -and (@(Get-ChildItem (Join-Path $Root "functions") -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.Name -ne ".gitkeep" }).Count -gt 0)) { $cf.Used = $true }
$cfCli = Get-CliPrefix "wrangler"
if ($cfCli) {
    $cf.Cli = $true
    $r = Invoke-Cli $cfCli @("whoami")
    $mails = Get-Emails $r.Out
    if ($r.TimedOut) { $cf.Text += " | whoami: quá thời gian" }
    elseif ($mails.Count -gt 0) { $cf.Text += " | đang đăng nhập: $($mails -join ', ')"; $cf.LoggedIn = $true }
    elseif ($r.Out -match 'not authenticated|not logged in') { $cf.Text += " | whoami: chưa đăng nhập" }
    elseif ($r.Out -match 'logged in') { $cf.Text += " | đang đăng nhập (không đọc được email)"; $cf.LoggedIn = $true }
    else { $cf.Text += " | whoami: không đọc được" }
} else { $cf.Text += " | $MissingCli" }
$Cur.cloudflare = $cf

# d) Firebase
$fb = @{ Text = ""; Detail = ""; Cli = $false; Used = $false; LoggedIn = $false }
$rc = Join-Path $Root ".firebaserc"
if ((Test-Path $rc) -or (Test-Path (Join-Path $Root "firebase.json"))) { $fb.Used = $true }
if (Test-Path $rc) { try { $j = Get-Content $rc -Raw | ConvertFrom-Json; $fb.Text = "project(.firebaserc): $($j.projects.default)"; $fb.LoggedIn = $true } catch {} }
$fbCli = Get-CliPrefix "firebase"
if ($fbCli) {
    $fb.Cli = $true
    $r = Invoke-Cli $fbCli @("login:list")
    $mails = Get-Emails $r.Out
    if ($r.TimedOut) { $fb.Text += " | login:list: quá thời gian" }
    elseif ($mails.Count -gt 0) { $fb.Text += " | tài khoản Google đã đăng nhập: $($mails -join ', ')" }
    else { $fb.Text += " | chưa đăng nhập tài khoản Google nào" ; $fb.LoggedIn = $false }
    $u = Invoke-Cli $fbCli @("use")
    $ap = [regex]::Match($u.Out, 'Active Project:\s*([^\s\(]+)')
    if ($ap.Success) { $fb.Text += " | firebase use: $($ap.Groups[1].Value)" }
    if ($mails.Count -gt 0) { $fb.LoggedIn = $true }
} else { $fb.Text += " | $MissingCli" }
$Cur.firebase = $fb

# ---------- So khớp ----------
$Stop = @("https", "http", "www", "com", "gmail", "github.com", "vercel.app", "pages.dev", "web.app", "firebaseapp.com", "git", "project", "remote", "email", "user", "local", "global", "org", "account", "team")
function Test-Match([string]$expected, [string]$current) {
    if (-not $expected) { return $null }
    $cur = $current.ToLower()
    $exMails = Get-Emails $expected
    # 1. Nếu STATE.md ghi email -> BẮT BUỘC máy phải có đúng email đó
    foreach ($m in $exMails) {
        if (-not $cur.Contains($m)) { return $false }
    }
    # 2. Kiểm tra phần còn lại (Project ID / Repo / Username) -> BẮT BUỘC khớp TẤT CẢ (tránh đúng email nhưng sai project/repo!)
    $withoutMails = $expected.ToLower()
    foreach ($m in $exMails) { $withoutMails = $withoutMails.Replace($m, " ") }
    $withoutMails = $withoutMails -replace '\.git\b', ''
    $tokens = @($withoutMails -split '[\s/|,;:@\(\)]+' | Where-Object { $_.Length -ge 3 -and ($Stop -notcontains $_) } | Select-Object -Unique)
    if ($exMails.Count -eq 0 -and $tokens.Count -eq 0) { return $false }
    foreach ($t in $tokens) {
        if (-not $cur.Contains($t)) { return $false }
    }
    return $true
}

$Names = [ordered]@{ github = "GitHub"; vercel = "Vercel"; cloudflare = "Cloudflare"; firebase = "Firebase" }
$Rows = @(); $Bad = 0; $Warn = 0
foreach ($key in $Names.Keys) {
    $c = $Cur[$key]; $exp = $Expected[$key]
    $used = $c.Used -or [bool]$exp -or ($For -contains $key)
    if (-not $used) { $Rows += [pscustomobject]@{ P = $Names[$key]; E = "(dự án không dùng)"; C = ($c.Text.Trim(' |')); S = "— Không dùng"; Color = "DarkGray" }; continue }
    $cliMissing = ($c.Text -match [regex]::Escape($MissingCli)) -and (-not $c.Cli) -and ($key -ne "github")
    $m = Test-Match $exp $c.Text
    if ($cliMissing -and -not $c.LoggedIn -and ($For -contains $key)) { $s = "❌ CHƯA CÀI CLI - không xác minh được nick"; $col = "Red"; $Bad++ }
    elseif ($cliMissing -and -not $c.LoggedIn) { $s = "⚠️ CHƯA CÀI CLI (bỏ qua)"; $col = "Yellow"; $Warn++ }
    elseif (-not $c.LoggedIn) { $s = "❌ CHƯA NỐI / CHƯA ĐĂNG NHẬP"; $col = "Red"; $Bad++ }
    elseif (($For -contains $key) -and (-not $c.Used) -and (-not $exp)) { $s = "❌ THƯ MỤC CHƯA LIÊN KẾT với $($Names[$key])"; $col = "Red"; $Bad++ }
    elseif ($c.GhMismatch) { $s = "❌ LỆCH NICK gh CLI (chạy -Action connect -Target github hoặc gh auth switch)"; $col = "Red"; $Bad++ }
    elseif (-not $exp) { $s = "⚠️ CHƯA GHI trong STATE.md (mục 1B)"; $col = "Yellow"; $Warn++ }
    elseif ($m) { $s = "✅ KHỚP"; $col = "Green" }
    else { $s = "❌ LỆCH - SAI NICK/PROJECT"; $col = "Red"; $Bad++ }
    $Rows += [pscustomobject]@{ P = $Names[$key]; E = $(if ($exp) { $exp } else { "(chưa ghi)" }); C = ($c.Text.Trim(' |') + $(if ($c.Detail) { " [$($c.Detail)]" } else { "" })); S = $s; Color = $col }
}

function Show-Table {
    Write-Host ""
    Write-Host "================== BẢNG ĐỐI CHIẾU TÀI KHOẢN CLOUD ==================" -ForegroundColor Cyan
    Write-Host "Thư mục: $Root" -ForegroundColor White
    foreach ($r in $Rows) {
        Write-Host ""
        Write-Host ("[{0}]  {1}" -f $r.P, $r.S) -ForegroundColor $r.Color
        Write-Host ("   ĐÚNG của dự án (STATE.md): {0}" -f $r.E) -ForegroundColor Gray
        Write-Host ("   Máy hiện tại đang        : {0}" -f $(if ($r.C) { $r.C } else { "(không có thông tin)" })) -ForegroundColor Gray
    }
    if ($Expected.other) { Write-Host ""; Write-Host "[Cloud khác] Ghi chú trong STATE.md: $($Expected.other)" -ForegroundColor Gray }
    Write-Host ""
    if ($Bad -gt 0) { Write-Host "❌ CÓ $Bad MỤC LỆCH/CHƯA NỐI -> CẤM push/deploy cho tới khi chạy: ./scripts/auto_cloud.ps1 -Action connect -Target <github|vercel|cloudflare|firebase>" -ForegroundColor Red }
    elseif ($Warn -gt 0) { Write-Host "⚠️ Không có lỗi lệch, nhưng có $Warn mục chưa ghi vào STATE.md mục 1B -> điền để lần sau tự đối chiếu." -ForegroundColor Yellow }
    else { Write-Host "✅ Tất cả khớp. An toàn để xin 'ĐỒNG Ý' push/deploy." -ForegroundColor Green }
    Write-Host "====================================================================" -ForegroundColor Cyan
}

# ---------- Chế độ kiểm tra ----------
if ($Action -eq "check") {
    Show-Table
    if ($Bad -gt 0) { exit 1 } else { exit 0 }
}

# ---------- Chế độ liên kết (mở trình duyệt) ----------
if (-not $Target) { Write-Host "Thiếu -Target (github | vercel | cloudflare | firebase)." -ForegroundColor Red; exit 2 }

function Run-Interactive([string[]]$prefix, [string[]]$cliArgs) {
    $rest = @($prefix | Select-Object -Skip 1) + $cliArgs
    & $prefix[0] @rest
}
function Need-Cli([string]$name, [string]$installHint) {
    $p = Get-CliPrefix $name
    if (-not $p) { Write-Host "Chưa cài CLI '$name'. Cài bằng: $installHint rồi chạy lại." -ForegroundColor Yellow }
    return $p
}

Write-Host ">> Đang mở trình duyệt để đăng nhập / liên kết: $Target ..." -ForegroundColor Cyan
switch ($Target) {
    "github" {
        $exMail = (Get-Emails $Expected.github | Select-Object -First 1)
        if ($exMail -and (Test-Path (Join-Path $Root ".git"))) {
            git config --local user.email $exMail
            Write-Host "  [+] Đã đặt git config --local user.email = $exMail (chỉ riêng thư mục này)" -ForegroundColor Green
        }
        $gh = Get-CliPrefix "gh"
        if ($gh) { Run-Interactive $gh @("auth", "login", "--web") }
        else {
            Write-Host "Chưa cài GitHub CLI (gh). Cách thủ công:" -ForegroundColor Yellow
            Write-Host "  1) git remote set-url origin <URL repo ĐÚNG ghi trong STATE.md>" -ForegroundColor Gray
            Write-Host "  2) git config --local user.name ""<tên>""  &&  git config --local user.email ""<email>""" -ForegroundColor Gray
            Write-Host "  3) Lần push đầu Windows sẽ hiện cửa sổ đăng nhập GitHub trên trình duyệt." -ForegroundColor Gray
        }
    }
    "vercel" {
        $p = Need-Cli "vercel" "npm i -g vercel"
        if ($p) {
            if ($Logout) { Run-Interactive $p @("logout") }
            Run-Interactive $p @("login")
            Run-Interactive $p @("link")
        }
    }
    "cloudflare" {
        $p = Need-Cli "wrangler" "npm i -g wrangler (hoặc npm i -D wrangler trong dự án)"
        if ($p) {
            if ($Logout) { Run-Interactive $p @("logout") }
            Run-Interactive $p @("login")
        }
    }
    "firebase" {
        $p = Need-Cli "firebase" "npm i -g firebase-tools"
        if ($p) {
            $r = Invoke-Cli $p @("login:list")
            $have = Get-Emails $r.Out
            $want = (Get-Emails $Expected.firebase | Select-Object -First 1)
            if ($want -and ($have -contains $want)) {
                Run-Interactive $p @("login:use", $want)
            } else {
                Write-Host "  Nick Google ĐÚNG chưa có trong máy -> mở trình duyệt để THÊM nick (không mất nick cũ)..." -ForegroundColor Yellow
                Run-Interactive $p @("login:add")
                if ($want) { Run-Interactive $p @("login:use", $want) }
            }
            $projId = @($Expected.firebase.ToLower() -split '[\s/|,;:@\(\)]+' | Where-Object { $_ -match '^[a-z][a-z0-9\-]{4,}$' -and $_ -notmatch 'gmail|google|firebase|project' } | Select-Object -First 1)
            if ($projId -and (Test-Path $rc)) { Run-Interactive $p @("use", $projId[0]) }
            else { Write-Host "  Chọn project: firebase use --add (hoặc ghi Project ID vào STATE.md mục 1B)." -ForegroundColor Gray }
        }
    }
}
Write-Host ""
Write-Host ">> Xong bước đăng nhập. Kiểm tra lại bằng: ./scripts/auto_cloud.ps1" -ForegroundColor Cyan
