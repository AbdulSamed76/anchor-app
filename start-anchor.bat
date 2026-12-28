@echo off
title Anchor - start the app
cd /d "%~dp0"

echo ==============================================
echo   Anchor - one-click start
echo ==============================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Step 1 of 3: Node.js is not installed yet.
  echo Installing Node.js LTS from Microsoft's winget store...
  echo If Windows asks "Do you want to allow this app to make changes", click Yes.
  echo.
  winget install -e --id OpenJS.NodeJS.LTS --accept-source-agreements --accept-package-agreements
  echo.
  echo Node.js is installed.
  echo IMPORTANT: close this window, then double-click start-anchor.bat again.
  echo.
  pause
  exit /b
)

if not exist "node_modules" (
  echo Step 2 of 3: Installing the app's packages. The first time takes a few minutes...
  echo.
  call npm install
  if errorlevel 1 (
    echo.
    echo The install failed. Check your internet connection and try again.
    pause
    exit /b
  )
)

echo.
echo Step 3 of 3: Starting Anchor.
echo  - Open Expo Go on your Samsung and tap "Scan QR code".
echo  - Your phone and laptop must be on the same Wi-Fi.
echo  - If Windows asks to allow Node.js through the firewall, click Allow.
echo  - Keep this window open while you use the app.
echo.
call npx expo start
pause
