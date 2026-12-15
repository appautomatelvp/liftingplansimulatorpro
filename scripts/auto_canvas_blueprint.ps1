# @purpose: Tự động tạo/cập nhật auto_memory/CANVAS_BRIDGE_BLUEPRINT.md và xuất 1 file kéo thả duy nhất _canvas_modules/READY_FOR_GEMINI_WEB.md (< 15 KB, đã che sạch email/tài khoản cá nhân) cho Gemini Web Canvas
param (
    [switch]$ForceTemplate,
    [switch]$SkipReadyPack
)

$ErrorActionPreference = "Continue"
$Root = (Get-Location).Path.TrimEnd('\')
$ProjName = Split-Path $Root -Leaf
$AiDir = Join-Path $Root "auto_memory"
if (-not (Test-Path $AiDir)) { New-Item -ItemType Directory -Path $AiDir -Force | Out-Null }

$BpPath = Join-Path $AiDir "CANVAS_BRIDGE_BLUEPRINT.md"
$Utf8NoBom = New-Object System.Text.UTF8Encoding($false)

# 1. Thu thập ảnh chụp công nghệ & thư viện từ package.json / cấu trúc thực tế (KHÔNG lộ bí mật)
$DepsList = New-Object System.Collections.Generic.List[string]
$DevDepsList = New-Object System.Collections.Generic.List[string]
$StackHints = New-Object System.Collections.Generic.List[string]

$PkgPath = Join-Path $Root "package.json"
if (Test-Path $PkgPath) {
    try {
        $pkg = Get-Content -LiteralPath $PkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
        if ($pkg.dependencies) {
            foreach ($p in $pkg.dependencies.PSObject.Properties) {
                $DepsList.Add("$($p.Name)@$($p.Value)")
            }
        }
        if ($pkg.devDependencies) {
            foreach ($p in $pkg.devDependencies.PSObject.Properties) {
                if ($p.Name -match '^(vite|tailwindcss|typescript|@vitejs/|postcss|sass|three|lucide)') {
                    $DevDepsList.Add("$($p.Name)@$($p.Value)")
                }
            }
        }
        $allNames = ($DepsList + $DevDepsList) -join " "
        if ($allNames -match 'react@') { $StackHints.Add("React") }
        if ($allNames -match 'vue@') { $StackHints.Add("Vue") }
        if ($allNames -match 'svelte@') { $StackHints.Add("Svelte") }
        if ($allNames -match 'next@') { $StackHints.Add("Next.js") }
        if ($allNames -match 'three@') { $StackHints.Add("Three.js 3D") }
        if ($allNames -match 'tailwindcss@') { $StackHints.Add("Tailwind CSS") }
        if ($allNames -match 'typescript@') { $StackHints.Add("TypeScript") }
        if ($allNames -match 'vite@') { $StackHints.Add("Vite") }
        if ($allNames -match 'firebase@') { $StackHints.Add("Firebase") }
    } catch {}
} else {
    if (Test-Path (Join-Path $Root "index.html")) { $StackHints.Add("Vanilla HTML/CSS/JS") }
    elseif (Test-Path (Join-Path $Root "requirements.txt")) { $StackHints.Add("Python") }
    else { $StackHints.Add("Chưa khai báo package.json") }
}

if ($StackHints.Count -eq 0) { $StackHints.Add("Web App / JavaScript") }
$StackSummary = ($StackHints | Select-Object -Unique) -join " + "
$DepsText = if ($DepsList.Count -gt 0) { ($DepsList | Select-Object -First 14) -join ", " } else { "(Không dùng npm dependencies)" }
$DevText = if ($DevDepsList.Count -gt 0) { ($DevDepsList | Select-Object -First 8) -join ", " } else { "(Không có)" }

$CssTokens = New-Object System.Collections.Generic.List[string]
$SrcDir = Join-Path $Root "src"
if (Test-Path $SrcDir) {
    $cssFiles = @(Get-ChildItem -LiteralPath $SrcDir -Filter "*.css" -Recurse -File -ErrorAction SilentlyContinue | Select-Object -First 3)
    foreach ($cf in $cssFiles) {
        $matches = Select-String -Path $cf.FullName -Pattern '^\s*(--[a-zA-Z0-9_-]+)\s*:\s*([^;]+);' -ErrorAction SilentlyContinue | Select-Object -First 8
        foreach ($m in $matches) {
            if ($m.Matches.Count -gt 0) {
                $k = $m.Matches[0].Groups[1].Value.Trim()
                $v = $m.Matches[0].Groups[2].Value.Trim()
                $CssTokens.Add("``${k}: ${v}``")
            }
        }
    }
}

$TechBlock = @(
    "<!-- AUTO_TECH_START -->",
    "- **Dự án:** ``$ProjName`` (Cập nhật: $(Get-Date -Format 'yyyy-MM-dd HH:mm'))",
    "- **Ngăn xếp chính:** $StackSummary",
    "- **Thư viện runtime:** $DepsText",
    "- **Công cụ build/style:** $DevText",
    "- **CDN khi preview trên Canvas:** Nhúng đúng phiên bản khớp danh sách trên qua ``esm.sh`` / ``unpkg`` / ``jsdelivr`` để không lệch API khi ghép.",
    "<!-- AUTO_TECH_END -->"
) -join "`n"

if ($ForceTemplate -or (-not (Test-Path $BpPath))) {
    $TokenLine = if ($CssTokens.Count -gt 0) {
        "- **Biến CSS phát hiện sẵn:** " + (($CssTokens | Select-Object -Unique | Select-Object -First 8) -join " · ")
    } else {
        "- **Bảng màu chính:** Primary ``#2563EB`` · Secondary ``#0F172A`` · Accent ``#10B981`` · Surface ``#F8FAFC`` · Border ``#E2E8F0`` · Danger ``#EF4444``"
    }

    $FullContent = @"
# CANVAS BRIDGE BLUEPRINT — HỒ SƠ KỸ THUẬT CHO GEMINI WEB CANVAS
> Tự đồng bộ bởi ``./scripts/auto_canvas_blueprint.ps1`` và AI sau mỗi thay đổi cấu trúc/UI/thư viện/dữ liệu. Kéo thả file ``_canvas_modules/READY_FOR_GEMINI_WEB.md`` lên Gemini Web Chat/Canvas để tạo module ``.html`` khớp 100% với app.

## 1. Chỉ dẫn nhập vai cho Gemini Web (Prompt Header)
Hãy đóng vai Senior Frontend / 3D Engineer. Tạo **ĐÚNG 1 FILE ``.html`` DUY NHẤT** chạy preview trực quan ngay trên Gemini Canvas / trình duyệt, tuân thủ **100%** Tech Stack, Design Tokens, Data Contracts và HTML Module Contract dưới đây để ghép thẳng vào dự án chính mà không lệch giao diện hay API.

## 2. Ảnh chụp công nghệ & Thư viện (Tech & Libs Snapshot)
$TechBlock

## 3. Hệ thống thiết kế (Design Tokens)
- **Chế độ màu:** ``Light / Dark`` *(AI cập nhật theo giao diện thực tế)*
$TokenLine
- **Font chữ:** ``'Inter', system-ui, sans-serif`` (số liệu dùng ``tabular-nums``)
- **Bo góc & Phong cách:** Card ``12px``, Button ``8px`` (cao tối thiểu ``44px`` thân thiện mobile), bóng đổ nhẹ tinh gọn.

## 4. Hợp đồng dữ liệu (Data & Event Contracts)
- **Thực thể cốt lõi (JSON):** *(AI cập nhật từ ``STATE.md`` / ``src/`` khi có thay đổi schema)*
  - ``Item``: ``{ id: string, name: string, amountVnd: number, status: 'active' | 'archived', updatedAt: string }``
- **Quy ước:** Biến/hàm ``camelCase``, tiền VND số nguyên đồng, ngày ``DD/MM/YYYY``, callback chuẩn ``onChange(payload)`` / ``onSubmit(payload)`` / ``onClose()``.

## 5. Chuẩn cấu trúc file HTML bắt buộc (HTML Module Contract)
Mọi file ``.html`` sinh ra trên Gemini Canvas **BẮT BUỘC** có đủ 4 phần:
1. **Khai báo đầu file (``MODULE_META``):**
   ``````html
   <!-- MODULE_META
   name: ten-module-khong-dau
   targetSlot: vi-tri-du-kien-nhung
   externalLibs: ["ten-thu-vien@phien-ban"]
   inputs: { data: "Array", theme: "light|dark", readOnly: "boolean" }
   outputs: ["onSave(payload)", "onSelect(id)", "onClose()"]
   -->
   ``````
2. **Ngăn cách rạch ròi 2 vùng bằng comment cố định:**
   - ``// === [START CORE MODULE] ===`` đến ``// === [END CORE MODULE] ===``: toàn bộ logic, render, state, 3D; nhận tùy chỉnh qua 1 object ``config`` duy nhất (``mountModule(containerEl, config)``), **không hardcode ID thẻ HTML bên ngoài**.
   - ``// === [START CANVAS PREVIEW SHELL] ===`` đến ``// === [END CANVAS PREVIEW SHELL] ===``: chỉ chứa mock data và khung xem thử trên Canvas.
3. **Cô lập CSS (Scoped CSS):** Bọc mọi rule dưới 1 class riêng (VD: ``.cm-ten-module ...``), **TUYỆT ĐỐI KHÔNG** ghi đè ``body``, ``html``, ``*``.
4. **Dọn tài nguyên:** ``mountModule`` trả về ``destroy()`` để hủy timer/listener/Three.js renderer khi đóng.
"@
    [IO.File]::WriteAllText($BpPath, ($FullContent -replace "`r`n", "`n"), $Utf8NoBom)
    Write-Host "Đã tạo mới auto_memory/CANVAS_BRIDGE_BLUEPRINT.md ($StackSummary)" -ForegroundColor Green
} else {
    $existing = [IO.File]::ReadAllText($BpPath, $Utf8NoBom) -replace "`r`n", "`n"
    if ($existing -match '(?s)<!-- AUTO_TECH_START -->.*?<!-- AUTO_TECH_END -->') {
        $updated = [regex]::Replace($existing, '(?s)<!-- AUTO_TECH_START -->.*?<!-- AUTO_TECH_END -->', [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $TechBlock })
        [IO.File]::WriteAllText($BpPath, $updated, $Utf8NoBom)
        Write-Host "Đã đồng bộ Tech & Libs Snapshot trong auto_memory/CANVAS_BRIDGE_BLUEPRINT.md" -ForegroundColor Green
    } else {
        Write-Host "ℹ️ auto_memory/CANVAS_BRIDGE_BLUEPRINT.md đã có (không có marker AUTO_TECH — giữ nguyên bản tùy chỉnh)." -ForegroundColor DarkGray
    }
}

# 2. Xuất 1-File kéo thả sẵn sàng cho Gemini Web Canvas: _canvas_modules/READY_FOR_GEMINI_WEB.md (< 15 KB, che sạch email/tài khoản cá nhân)
if (-not $SkipReadyPack) {
    $CanvasDir = Join-Path $Root "_canvas_modules"
    if (-not (Test-Path $CanvasDir)) { New-Item -ItemType Directory -Path $CanvasDir -Force | Out-Null }
    $ReadyPath = Join-Path $CanvasDir "READY_FOR_GEMINI_WEB.md"

    $Pack = New-Object System.Collections.Generic.List[string]
    $Pack.Add("# GÓI 1-FILE KÉO THẢ CHO GEMINI WEB CANVAS — $ProjName")
    $Pack.Add("> Tự sinh lúc $(Get-Date -Format 'yyyy-MM-dd HH:mm') | Kéo thả DUY NHẤT file này vào Gemini Web Chat/Canvas rồi gõ ý tưởng module muốn làm (email/tài khoản cá nhân đã được che sạch).")
    $Pack.Add("")

    if (Test-Path $BpPath) {
        $Pack.Add([IO.File]::ReadAllText($BpPath, $Utf8NoBom).Trim())
        $Pack.Add("")
    }

    $CtxPath = Join-Path $AiDir "CONTEXT.md"
    if (Test-Path $CtxPath) {
        $Pack.Add("---")
        $Pack.Add("## PHỤ LỤC A — BỐI CẢNH DỰ ÁN HIỆN TẠI (``auto_memory/CONTEXT.md``)")
        $Pack.Add([IO.File]::ReadAllText($CtxPath, $Utf8NoBom).Trim())
        $Pack.Add("")
    }

    $ProfilePath = Join-Path $Root "_second_brain\00_MY_PROFILE.md"
    if (Test-Path $ProfilePath) {
        $profLines = @(Get-Content -LiteralPath $ProfilePath -Encoding UTF8 -ErrorAction SilentlyContinue)
        $picked = New-Object System.Collections.Generic.List[string]
        $keepSec = $false
        foreach ($pl in $profLines) {
            if ($pl -match '^##\s*(1\.|2\.)') { $keepSec = $true; $picked.Add($pl); continue }
            if ($pl -match '^##\s*') { $keepSec = $false; continue }
            if ($keepSec) { $picked.Add($pl) }
        }
        if ($picked.Count -gt 0) {
            $Pack.Add("---")
            $Pack.Add("## PHỤ LỤC B — GU GIAO TIẾP & THIẾT KẾ CỦA FOUNDER")
            foreach ($x in $picked) { $Pack.Add($x) }
            $Pack.Add("")
        }
    }

    $FinalPack = ($Pack -join "`n") -replace "`r`n", "`n"

    # Che sạch email & tài khoản cá nhân từ STATE.md Mục 1B + git config + mọi chuỗi email
    $AccountsToMask = New-Object System.Collections.Generic.List[string]
    $IgnoredAcct = @("admin", "developer", "founder", "owner", "github", "vercel", "cloudflare", "firebase", "pages", "project", "account", "unknown", "default", "guest", "member", "manager", "support", "staging", "production", "https", "master")
    function Add-CanvasMaskAccount([string]$cand) {
        if (-not $cand) { return }
        $c = $cand.Trim().Trim('`', '"', '''', ' ')
        if ($c.Contains('@') -or $c -match '^https?://') { return }
        if ($c -notmatch '^[A-Za-z0-9][A-Za-z0-9._\-]{4,}$') { return }
        if ($c -match '\.(com|dev|app|io|net|org|vn|local|json|js|ts|md)$') { return }
        if ($c -ieq $ProjName -or ($IgnoredAcct -contains $c.ToLower())) { return }
        if (-not ($AccountsToMask | Where-Object { $_ -ieq $c })) { $AccountsToMask.Add($c) }
    }
    if (Get-Command git -ErrorAction SilentlyContinue) {
        $gu = (git config user.name 2>$null)
        if ($gu) { Add-CanvasMaskAccount $gu }
    }
    $StatePath = Join-Path $Root "STATE.md"
    if (Test-Path $StatePath) {
        $in1B = $false
        foreach ($sl in (Get-Content -LiteralPath $StatePath -Encoding UTF8 -ErrorAction SilentlyContinue)) {
            if ($sl -match '^##\s*1B\.') { $in1B = $true; continue }
            if ($in1B -and ($sl -match '^##\s')) { break }
            if ($in1B -and $sl -match '^\s*\|' -and $sl -notmatch '^\s*\|\s*[-:]+' -and $sl -notmatch 'Nền tảng') {
                $c1B = @($sl.Trim().Trim('|').Split('|') | ForEach-Object { $_.Trim() })
                if ($c1B.Count -ge 2) {
                    foreach ($gm in [regex]::Matches($c1B[1], 'github\.com[:/]([A-Za-z0-9][A-Za-z0-9\-]{2,})/')) {
                        Add-CanvasMaskAccount $gm.Groups[1].Value
                    }
                    $clean1B = ($c1B[1] -replace 'https?://\S+|git@\S+', ' ').Trim()
                    $fSeg = (($clean1B -split '[/|,]')[0] -replace '`', '').Trim()
                    if ($fSeg -and $fSeg -notmatch '\s' -and $fSeg -notmatch '^\[.*\]$') { Add-CanvasMaskAccount $fSeg }
                }
            }
        }
    }

    $FinalPack = [regex]::Replace($FinalPack, '[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}', '[REDACTED_EMAIL]')
    foreach ($acc in ($AccountsToMask | Select-Object -Unique)) {
        if ($acc) { $FinalPack = [regex]::Replace($FinalPack, '(?<![A-Za-z0-9_])' + [regex]::Escape($acc) + '(?![A-Za-z0-9_])', '[REDACTED_ACCOUNT]') }
    }

    # Giữ gọn dưới 15 KB (cắt an toàn phần phụ lục nếu CONTEXT.md quá dài)
    $bytesCheck = $Utf8NoBom.GetByteCount($FinalPack)
    if ($bytesCheck -gt 15000) {
        $FinalPack = $FinalPack.Substring(0, [Math]::Min($FinalPack.Length, 12000)) + "`n`n_(Đã tự rút gọn để giữ < 15 KB cho Gemini Web Canvas)_`n"
    }

    [IO.File]::WriteAllText($ReadyPath, $FinalPack.TrimEnd() + "`n", $Utf8NoBom)
    $kb = [math]::Round((Get-Item $ReadyPath).Length / 1KB, 1)
    Write-Host "Đã xuất gói 1-file kéo thả: _canvas_modules/READY_FOR_GEMINI_WEB.md ($kb KB)" -ForegroundColor Cyan
}
