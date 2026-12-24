@echo off
chcp 65001 >nul
title Football Expo 3D - V13 Overview Sandbox
pushd "%~dp0lr-world"

if not exist "package.json" (
    echo [ERROR] package.json not found in lr-world
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo Installing dependencies...
    call npm.cmd install
    if errorlevel 1 (
        echo [ERROR] npm install failed.
        pause
        exit /b 1
    )
)

echo ========================================================
echo   Starting Football Expo 3D (V13 Overview Sandbox)...
echo   Browser will open automatically.
echo   Keep this window open while viewing.
echo ========================================================
echo.

call npm.cmd run dev -- --host 127.0.0.1 --port 5173 --open
echo.
pause
