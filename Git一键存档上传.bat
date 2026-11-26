@echo off
cd /d "%~dp0"
set /p MSG=Enter commit note (press Enter for auto timestamp): 
if "%MSG%"=="" set MSG=Archive snapshot %date% %time%
git add -A
git commit -m "%MSG%"
git push
echo.
echo [OK] Saved and pushed to GitHub!
pause
