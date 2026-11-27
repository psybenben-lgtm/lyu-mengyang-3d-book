# 一键构建并发布最新成品至公开试玩仓库（GitHub Pages）
# 用法：在项目根目录执行  powershell -ExecutionPolicy Bypass -File .\scripts\deploy_public_pages.ps1
$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$AppDir = Join-Path $RootDir "lr-world"
$DistDir = Join-Path $AppDir "dist"
$TempDir = Join-Path $RootDir ".deploy-pages"
$PublicRepo = "psybenben-lgtm/football-boys-9th-expo"
$PublicUrl = "https://github.com/$PublicRepo.git"

Write-Host "[1/4] 构建最新生产包 lr-world/dist ..." -ForegroundColor Cyan
Push-Location $AppDir
npm run build
Pop-Location

Write-Host "[2/4] 准备干净的静态部署目录（仅含编译成品，不含任何源码）..." -ForegroundColor Cyan
if (Test-Path $TempDir) { Remove-Item -Recurse -Force $TempDir }
New-Item -ItemType Directory -Path $TempDir | Out-Null
Copy-Item -Path (Join-Path $DistDir "*") -Destination $TempDir -Recurse -Force
# 禁用 GitHub Jekyll 处理，确保所有静态资源原样直出
New-Item -ItemType File -Path (Join-Path $TempDir ".nojekyll") -Force | Out-Null

# 为公开展示仓库放一份极简入口说明
@"
# 中国足球小将九周年线上展馆 · 公开试玩版

在线试玩地址：<https://psybenben-lgtm.github.io/football-boys-9th-expo/>

> 本仓库仅托管静态构建成品用于在线体验，源代码保留在私有主仓库。
"@ | Set-Content -Path (Join-Path $TempDir "README.md") -Encoding UTF8

Write-Host "[3/4] 推送最新成品至公开仓库 $PublicRepo ..." -ForegroundColor Cyan
$GitName = (git -C $RootDir config user.name)
$GitEmail = (git -C $RootDir config user.email)
if (-not $GitName) { $GitName = "psybenben-lgtm" }
if (-not $GitEmail) { $GitEmail = "psybenben-lgtm@users.noreply.github.com" }

Push-Location $TempDir
git init -b main | Out-Null
git config user.name $GitName
git config user.email $GitEmail
git add -A
$Stamp = Get-Date -Format "yyyy-MM-dd HH:mm"
git commit -m "deploy: 发布中国足球小将九周年线上展馆成品 ($Stamp)" | Out-Null
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "git commit 失败" }
git remote add origin $PublicUrl
git push -u origin main --force
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "git push 失败" }
Pop-Location

Write-Host "[4/4] 清理临时目录..." -ForegroundColor Cyan
Remove-Item -Recurse -Force $TempDir

Write-Host "发布完成！公开访问链接（约 30~60 秒生效）：https://psybenben-lgtm.github.io/football-boys-9th-expo/" -ForegroundColor Green
