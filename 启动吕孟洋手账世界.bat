@echo off
cd /d "%~dp0lr-world"
echo Starting server... Browser will open automatically.
node .\node_modules\vite\bin\vite.js --open --host 127.0.0.1
pause
