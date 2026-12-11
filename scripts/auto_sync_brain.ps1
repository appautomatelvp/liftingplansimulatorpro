# @purpose: Tự động đồng bộ ảnh chụp dự án (AUTO_SNAPSHOT), brain_outbox.md & kit_proposals.md sang Kho Trung Tâm Bộ Não Thứ Hai mỗi khi git commit (fail-safe tuyệt đối, không bao giờ làm lỗi commit)
param (
    [switch]$RefreshSnapshot
)
$ErrorActionPreference = "Continue"

try {
    $Root = (Get-Location).Path.TrimEnd('\')
    $ProjName = Split-Path $Root -Leaf
    $SafeProj = ($ProjName -replace '[^\p{L}\p{Nd}_\-]', '_')
    $Utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    $IsKitRepo = (Test-Path (Join-Path $Root "scripts\manual_khoi_tao.ps1")) -and (Test-Path (Join-Path $Root "templates\STATE.md"))

    # Tìm Kho Trung Tâm (ưu tiên _second_brain trong dự án -> env -> ~/.ai_second_brain_path)
    $BrainRoot = ""
    $LocalLink = Join-Path $Root "_second_brain"
    if (Test-Path $LocalLink) {
        $BrainRoot = $LocalLink
    } elseif ($env:AI_SECOND_BRAIN_PATH -and (Test-Path $env:AI_SECOND_BRAIN_PATH)) {
        $BrainRoot = $env:AI_SECOND_BRAIN_PATH.TrimEnd('\')
    } else {
        $cfg = Join-Path $env:USERPROFILE ".ai_second_brain_path"
        if (Test-Path $cfg) {
            $p = (Get-Content -LiteralPath $cfg -Raw -Encoding UTF8 -ErrorAction SilentlyContinue).Trim()
            if ($p -and (Test-Path $p)) { $BrainRoot = $p.TrimEnd('\') }
        }
    }

    if (-not $BrainRoot -or (-not (Test-Path $BrainRoot))) {
        exit 0
    }

    $PlaybooksDir = Join-Path $BrainRoot "01_PLAYBOOKS"
    $ProjectsDir  = Join-Path $BrainRoot "02_PROJECTS"
    $ProposalsDir = Join-Path $BrainRoot "03_KIT_PROPOSALS"
    foreach ($d in @($PlaybooksDir, $ProjectsDir, $ProposalsDir)) {
        if (-not (Test-Path $d)) { New-Item -ItemType Directory -Path $d -Force | Out-Null }
    }

    $Stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
    $DateSlug = Get-Date -Format "yyyyMMdd_HHmm"
    $ChangedBrain = $false

    # -------------------------------------------------------------------------
    # 0. TỰ ĐỘNG CẬP NHẬT ẢNH CHỤP HỒ SƠ DỰ ÁN (02_PROJECTS/<TenDuAn>.md)
    #    Chỉ cập nhật vùng <!-- AUTO_SNAPSHOT_START -->..<!-- AUTO_SNAPSHOT_END -->
    #    Giữ nguyên 100% ghi chú tay & bài học tái sử dụng bên dưới!
    # -------------------------------------------------------------------------
    if (-not $IsKitRepo) {
        $Tags = New-Object System.Collections.Generic.List[string]
        $Deps = New-Object System.Collections.Generic.List[string]
        $AppDesc = ""

        $CtxPath = Join-Path $Root "auto_memory\CONTEXT.md"
        if (Test-Path $CtxPath) {
            $ctxLines = @(Get-Content -LiteralPath $CtxPath -TotalCount 25 -Encoding UTF8 -ErrorAction SilentlyContinue)
            foreach ($cl in $ctxLines) {
                if ($cl -match '^\s*-\s*(Làm gì|Mô tả|Mục tiêu)[^:]*:\s*(.+)$') {
                    $cand = $Matches[2].Trim()
                    if ($cand -and ($cand -notmatch '^\[điền\]$')) { $AppDesc = $cand; break }
                }
            }
        }

        $PkgPath = Join-Path $Root "package.json"
        if (Test-Path $PkgPath) {
            try {
                $pkg = Get-Content -LiteralPath $PkgPath -Raw -Encoding UTF8 | ConvertFrom-Json
                if (-not $AppDesc -and $pkg.description) { $AppDesc = [string]$pkg.description }
                $allDepNames = New-Object System.Collections.Generic.List[string]
                if ($pkg.dependencies) {
                    foreach ($pr in $pkg.dependencies.PSObject.Properties) {
                        $allDepNames.Add($pr.Name)
                        $Deps.Add("$($pr.Name)@$($pr.Value)")
                    }
                }
                if ($pkg.devDependencies) {
                    foreach ($pr in $pkg.devDependencies.PSObject.Properties) {
                        $allDepNames.Add($pr.Name)
                    }
                }
                $joinedDeps = ($allDepNames -join " ").ToLower()
                if ($joinedDeps -match '\breact\b')      { $Tags.Add("[[architecture]]"); $Tags.Add("#react") }
                if ($joinedDeps -match '\bthree\b')      { $Tags.Add("[[3d-canvas]]"); $Tags.Add("#threejs") }
                if ($joinedDeps -match 'firebase')       { $Tags.Add("[[deploy-cloud]]"); $Tags.Add("#firebase") }
                if ($joinedDeps -match 'tailwind')       { $Tags.Add("[[ui-ux]]"); $Tags.Add("#tailwind") }
                if ($joinedDeps -match 'jspdf|pdf|xlsx|exceljs') { $Tags.Add("[[ui-ux]]"); $Tags.Add("#pdf-excel") }
                if ($joinedDeps -match 'vite')           { $Tags.Add("#vite") }
                if ($joinedDeps -match 'typescript')     { $Tags.Add("#typescript") }
                if ($joinedDeps -match 'playwright|vitest') { $Tags.Add("[[bugs-lessons]]"); $Tags.Add("#testing") }
            } catch {}
        } elseif (Test-Path (Join-Path $Root "index.html")) {
            $Tags.Add("[[ui-ux]]"); $Tags.Add("#vanilla-html")
        }

        # Liệt kê module có thể tái sử dụng trong src/utils, src/core, src/lib, functions/api
        $Reusable = New-Object System.Collections.Generic.List[string]
        foreach ($sub in @("src\core", "src\utils", "src\lib", "functions\api", "api")) {
            $subFull = Join-Path $Root $sub
            if (Test-Path $subFull) {
                Get-ChildItem -LiteralPath $subFull -File -ErrorAction SilentlyContinue | Where-Object {
                    $_.Extension -in ".js", ".jsx", ".ts", ".tsx", ".mjs"
                } | Select-Object -First 8 | ForEach-Object {
                    $relM = $_.FullName.Substring($Root.Length + 1).Replace('\', '/')
                    $Reusable.Add("``$relM``")
                }
            }
        }

        # 5 commit gần nhất
        $Commits = @()
        if ((Get-Command git -ErrorAction SilentlyContinue) -and (Test-Path (Join-Path $Root ".git"))) {
            $Commits = @(git log -5 --pretty="- %ad | %s" --date=short 2>$null | Where-Object { $_ })
        }

        $TagLine = if ($Tags.Count -gt 0) { ($Tags | Select-Object -Unique) -join " · " } else { "[[architecture]]" }
        $DepLine = if ($Deps.Count -gt 0) { ($Deps | Select-Object -First 12) -join ", " } else { "(Không dùng npm dependencies)" }
        $ModLine = if ($Reusable.Count -gt 0) { ($Reusable | Select-Object -First 15) -join ", " } else { "(Chưa tách module trong src/utils hoặc src/core)" }
        $DescLine = if ($AppDesc) { $AppDesc } else { "(Bổ sung mô tả trong auto_memory/CONTEXT.md)" }

        $SnapLines = New-Object System.Collections.Generic.List[string]
        $SnapLines.Add("<!-- AUTO_SNAPSHOT_START -->")
        $SnapLines.Add("- **Mô tả:** $DescLine")
        $SnapLines.Add("- **Liên kết Playbook & Công nghệ:** $TagLine")
        $SnapLines.Add("- **Thư viện chính:** $DepLine")
        $SnapLines.Add("- **Module có thể tái sử dụng:** $ModLine")
        if ($Commits.Count -gt 0) {
            $SnapLines.Add("- **Cập nhật gần đây (Git):**")
            foreach ($cm in $Commits) { $SnapLines.Add("  $cm") }
        }
        $SnapLines.Add("<!-- AUTO_SNAPSHOT_END -->")
        $SnapBlock = $SnapLines -join "`n"

        $ProjNote = Join-Path $ProjectsDir "$SafeProj.md"
        if (-not (Test-Path $ProjNote)) {
            $newDoc = @"
# Dự án: $ProjName
> Liên kết: [[$SafeProj]] · [[00_BRAIN_INDEX]]

## 1. Hồ sơ tự động (tự cập nhật mỗi khi git commit)
$SnapBlock

## 2. Ghi chú cá nhân & Kinh nghiệm tái sử dụng (giữ nguyên khi tự cập nhật)
"@
            [IO.File]::WriteAllText($ProjNote, ($newDoc -replace "`r`n", "`n") + "`n", $Utf8NoBom)
            $ChangedBrain = $true
        } else {
            $curDoc = [IO.File]::ReadAllText($ProjNote, $Utf8NoBom) -replace "`r`n", "`n"
            if ($curDoc -match '(?s)<!-- AUTO_SNAPSHOT_START -->.*?<!-- AUTO_SNAPSHOT_END -->') {
                $nextDoc = [regex]::Replace($curDoc, '(?s)<!-- AUTO_SNAPSHOT_START -->.*?<!-- AUTO_SNAPSHOT_END -->', [System.Text.RegularExpressions.MatchEvaluator]{ param($m) $SnapBlock })
                if ($nextDoc -ne $curDoc) {
                    [IO.File]::WriteAllText($ProjNote, $nextDoc, $Utf8NoBom)
                    $ChangedBrain = $true
                }
            } else {
                # Nâng cấp file hồ sơ sơ bộ cũ lên chuẩn có vùng AUTO_SNAPSHOT mà vẫn giữ phần ghi chú bên dưới
                $nextDoc = "# Dự án: $ProjName`n> Liên kết: [[$SafeProj]] · [[00_BRAIN_INDEX]]`n`n## 1. Hồ sơ tự động (tự cập nhật mỗi khi git commit)`n$SnapBlock`n`n## 2. Ghi chú cá nhân & Kinh nghiệm tái sử dụng (giữ nguyên khi tự cập nhật)`n"
                if ($curDoc -match '(?s)##\s*2\.\s*Module hay.*?\n(.*)$') {
                    $tailUser = $Matches[1].Trim()
                    if ($tailUser) { $nextDoc += "`n$tailUser`n" }
                }
                [IO.File]::WriteAllText($ProjNote, $nextDoc, $Utf8NoBom)
                $ChangedBrain = $true
            }
        }
    }

    # -------------------------------------------------------------------------
    # 1. Xử lý brain_outbox.md -> 01_PLAYBOOKS/ hoặc 02_PROJECTS/
    # -------------------------------------------------------------------------
    $OutboxPath = Join-Path $Root "auto_memory\brain_outbox.md"
    $PropPath   = Join-Path $Root "auto_memory\kit_proposals.md"

    function Get-MeaningfulBody([string]$filePath) {
        if (-not (Test-Path $filePath)) { return "" }
        $raw = [IO.File]::ReadAllText($filePath, $Utf8NoBom) -replace "`r`n", "`n"
        $noComments = [regex]::Replace($raw, '(?s)<!--.*?-->', '')
        $lines = @($noComments -split "`n" | Where-Object {
            $t = $_.Trim()
            $t -ne "" -and $t -notmatch '^#\s*(BRAIN OUTBOX|KIT PROPOSALS)' -and $t -notmatch '^>\s*'
        })
        return ($lines -join "`n").Trim()
    }

    $outboxBody = Get-MeaningfulBody $OutboxPath
    $propBody   = Get-MeaningfulBody $PropPath

    if ($outboxBody) {
        $rawOutbox = [IO.File]::ReadAllText($OutboxPath, $Utf8NoBom) -replace "`r`n", "`n"
        $targetTag = "playbook:bugs-lessons"
        if ($rawOutbox -match '<!--\s*TARGET:\s*([a-zA-Z0-9_\-:]+)\s*-->') {
            $targetTag = $Matches[1].Trim().ToLower()
        }

        if ($targetTag -eq "project") {
            $destFile = Join-Path $ProjectsDir "$SafeProj.md"
            if (-not (Test-Path $destFile)) {
                [IO.File]::WriteAllText($destFile, "# Dự án: $ProjName`n> Liên kết: [[$SafeProj]]`n", $Utf8NoBom)
            }
        } else {
            $pbSlug = ($targetTag -replace '^playbook:', '') -replace '[^a-z0-9_\-]', '-'
            if (-not $pbSlug) { $pbSlug = "bugs-lessons" }
            $destFile = Join-Path $PlaybooksDir "$pbSlug.md"
            if (-not (Test-Path $destFile)) {
                [IO.File]::WriteAllText($destFile, "# Playbook: $pbSlug`n", $Utf8NoBom)
            }
        }

        $appendBlock = "`n### $Stamp — Từ [[$SafeProj]]`n$outboxBody`n"
        [IO.File]::AppendAllText($destFile, $appendBlock, $Utf8NoBom)
        $ChangedBrain = $true

        $cleanOutbox = @"
# BRAIN OUTBOX — HỘP THƯ GỬI KIẾN THỨC SANG BỘ NÃO THỨ HAI
> Tự động chuyển sang ``_second_brain/`` sau mỗi ``git commit`` thành công rồi dọn sạch. Chỉ ghi 3–7 gạch đầu dòng tinh túy (nguyên nhân gốc lỗi khó, mẫu kiến trúc, bài học tái sử dụng), kèm liên kết ``[[Chủ_Đề]]`` và ``[[Tên_Dự_Án]]``.
<!-- TARGET: playbook:bugs-lessons -->
<!-- Đổi TARGET thành: playbook:architecture | playbook:3d-canvas | playbook:deploy-cloud | playbook:bugs-lessons | playbook:ui-ux | project -->
"@
        [IO.File]::WriteAllText($OutboxPath, ($cleanOutbox -replace "`r`n", "`n") + "`n", $Utf8NoBom)
        Write-Host "🧠 [Second Brain] Đã đồng bộ kiến thức mới từ $ProjName -> $(Split-Path $destFile -Leaf)" -ForegroundColor Green
    }

    # 2. Xử lý kit_proposals.md -> 03_KIT_PROPOSALS/
    if ($propBody) {
        $propFile = Join-Path $ProposalsDir "${DateSlug}_${SafeProj}.md"
        $propContent = @"
# ĐỀ XUẤT NÂNG CẤP AI STARTER KIT PRO
- **Nguồn dự án:** [[$SafeProj]]
- **Thời điểm:** $Stamp
- **Trạng thái:** PENDING_REVIEW

$propBody
"@
        [IO.File]::WriteAllText($propFile, ($propContent -replace "`r`n", "`n") + "`n", $Utf8NoBom)
        $ChangedBrain = $true

        $cleanProp = @"
# KIT PROPOSALS — HÒM ĐỀ XUẤT CẢI TIẾN NGƯỢC VỀ AI STARTER KIT PRO
> Tự động chuyển sang ``_second_brain/03_KIT_PROPOSALS/`` sau mỗi ``git commit`` rồi dọn sạch. Chỉ ghi các cải tiến dùng chung cho NHIỀU dự án (đã lược bỏ tên/dữ liệu riêng của dự án hiện tại).
"@
        [IO.File]::WriteAllText($PropPath, ($cleanProp -replace "`r`n", "`n") + "`n", $Utf8NoBom)
        Write-Host "💡 [Kit Evolution] Đã gửi đề xuất nâng cấp Kit -> 03_KIT_PROPOSALS/$(Split-Path $propFile -Leaf)" -ForegroundColor Cyan
    }

    # 3. Cập nhật lại 00_BRAIN_INDEX.md siêu mỏng (chỉ ghi khi nội dung thật sự đổi)
    if ($ChangedBrain -or $RefreshSnapshot) {
        $idxPath = Join-Path $BrainRoot "00_BRAIN_INDEX.md"
        $out = New-Object System.Collections.Generic.List[string]
        $out.Add("# BỘ NÃO THỨ HAI — MỤC LỤC TỔNG (SECOND BRAIN INDEX)")
        $out.Add("> **Luật Quota-Safe:** AI chỉ đọc file này trước, rồi mở tối đa 1–2 file khớp bài toán.")
        $out.Add("")
        $out.Add("## 0. Hồ sơ Founder & Gu làm việc")
        $out.Add("- [[00_MY_PROFILE]] (``00_MY_PROFILE.md``) — Vai trò, gu UI/UX mặc định, stack ưu tiên & nguyên tắc sắt")
        $out.Add("")
        $out.Add("## 1. Bí kíp tái sử dụng (``01_PLAYBOOKS/``)")
        foreach ($f in @(Get-ChildItem -LiteralPath $PlaybooksDir -Filter "*.md" -File -ErrorAction SilentlyContinue | Sort-Object Name)) {
            $firstH = (Get-Content -LiteralPath $f.FullName -TotalCount 3 -Encoding UTF8 -ErrorAction SilentlyContinue | Where-Object { $_ -match '^#\s+' } | Select-Object -First 1)
            $title = if ($firstH) { ($firstH -replace '^#\s+', '').Trim() } else { $f.BaseName }
            $out.Add("- [[$($f.BaseName)]] (``01_PLAYBOOKS/$($f.Name)``) — $title")
        }
        $out.Add("")
        $out.Add("## 2. Hồ sơ dự án (``02_PROJECTS/``)")
        $pjs = @(Get-ChildItem -LiteralPath $ProjectsDir -Filter "*.md" -File -ErrorAction SilentlyContinue | Sort-Object Name)
        if ($pjs.Count -eq 0) { $out.Add("- _(Chưa có dự án)_") } else {
            foreach ($f in $pjs) { $out.Add("- [[$($f.BaseName)]] (``02_PROJECTS/$($f.Name)``)") }
        }
        $out.Add("")
        $out.Add("## 3. Hòm Sáng Kiến Nâng Cấp AI Starter Kit Pro (``03_KIT_PROPOSALS/``)")
        $props = @(Get-ChildItem -LiteralPath $ProposalsDir -Filter "*.md" -File -ErrorAction SilentlyContinue | Sort-Object Name -Descending)
        if ($props.Count -eq 0) { $out.Add("- _(Chưa có đề xuất chờ duyệt)_") } else {
            foreach ($f in ($props | Select-Object -First 20)) { $out.Add("- ``03_KIT_PROPOSALS/$($f.Name)``") }
        }
        $newIdx = ($out -join "`n") + "`n"
        $oldIdx = if (Test-Path $idxPath) { ([IO.File]::ReadAllText($idxPath, $Utf8NoBom) -replace "`r`n", "`n") } else { "" }
        if ($newIdx -ne $oldIdx) {
            [IO.File]::WriteAllText($idxPath, $newIdx, $Utf8NoBom)
        }
    }
} catch {
    Write-Host "⚠️ [Second Brain] Lỗi nhẹ khi đồng bộ (không ảnh hưởng git commit): $($_.Exception.Message)" -ForegroundColor Yellow
}
exit 0
