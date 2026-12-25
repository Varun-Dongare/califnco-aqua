@echo off
title Califnco Aqua - Admin Panel
cd /d "C:\Users\varun dongare\.gemini\antigravity\scratch\califnco-aqua\admin-web"
echo ================================================
echo   Califnco Aqua - Admin Panel
echo   Opening http://localhost:5173 ...
echo ================================================
echo.
if not exist "node_modules" (
  echo Installing Admin Panel dependencies...
  call npm.cmd install
)
call npm.cmd run dev -- --host --port 5173 --open
echo.
echo Server stopped. Press any key to close.
pause >nul
