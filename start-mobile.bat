@echo off
title Califnco Aqua - Mobile App (Expo)
cd /d "C:\Users\varun dongare\.gemini\antigravity\scratch\califnco-aqua\mobile-app"
echo ================================================
echo   Califnco Aqua - Mobile App (Expo Go)
echo   Scan the QR code below with Expo Go on Android
echo ================================================
echo.
if not exist "node_modules" (
  echo Installing Mobile App dependencies...
  call npm.cmd install --legacy-peer-deps
)
call npx.cmd expo start
echo.
echo Expo server stopped. Press any key to close.
pause >nul
