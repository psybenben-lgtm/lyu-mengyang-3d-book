# 一键构建并发布最新成品至公开仓库（GitHub Pages）
# 用法：在项目根目录执行  powershell -ExecutionPolicy Bypass -File .\scripts\deploy_public_pages.ps1
$ErrorActionPreference = "Stop"

$RootDir = Split-Path -Parent $PSScriptRoot
$AppDir = Join-Path $RootDir "lr-world"
$DistDir = Join-Path $AppDir "dist"
$TempDir = Join-Path $RootDir ".deploy-pages"
$ExpoRepo = "psybenben-lgtm/football-boys-9th-expo"
$ExpoUrl = "https://github.com/$ExpoRepo.git"
$SourceRepo = "psybenben-lgtm/lyu-mengyang-3d-book"
$SourceUrl = "https://github.com/$SourceRepo.git"

Write-Host "[1/4] 构建最新生产包 lr-world/dist ..." -ForegroundColor Cyan
Push-Location $AppDir
npm run build
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "npm run build 失败" }
Pop-Location

Write-Host "[2/4] 准备干净的静态部署目录..." -ForegroundColor Cyan
if (Test-Path $TempDir) { Remove-Item -Recurse -Force $TempDir }
New-Item -ItemType Directory -Path $TempDir | Out-Null
Copy-Item -Path (Join-Path $DistDir "*") -Destination $TempDir -Recurse -Force
# 禁用 GitHub Jekyll 处理，确保所有静态资源原样直出
New-Item -ItemType File -Path (Join-Path $TempDir ".nojekyll") -Force | Out-Null

# 为公开展示仓库放一份入口说明（指向公开源码主仓库）
@"
# 中国足球小将九周年线上展馆 · 在线试玩版

- 在线试玩地址：<https://psybenben-lgtm.github.io/football-boys-9th-expo/>
- 公开源码仓库：<https://github.com/psybenben-lgtm/lyu-mengyang-3d-book>
"@ | Set-Content -Path (Join-Path $TempDir "README.md") -Encoding UTF8

Write-Host "[3/4] 同步推送最新成品至公开试玩库与主源码库 gh-pages ..." -ForegroundColor Cyan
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

git remote add expo $ExpoUrl
git push -u expo main --force
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "推送 $ExpoRepo 失败" }

git remote add source $SourceUrl
git push source main:gh-pages --force
if ($LASTEXITCODE -ne 0) { Pop-Location; throw "推送 $SourceRepo gh-pages 失败" }
Pop-Location

Write-Host "[4/4] 清理临时目录..." -ForegroundColor Cyan
Remove-Item -Recurse -Force $TempDir

Write-Host "发布完成！" -ForegroundColor Green
Write-Host "  试玩链接 1：https://psybenben-lgtm.github.io/football-boys-9th-expo/" -ForegroundColor Green
Write-Host "  试玩链接 2：https://psybenben-lgtm.github.io/lyu-mengyang-3d-book/" -ForegroundColor Green
