@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
 echo Install Node.js 24, then reopen this launcher.
 pause
 exit /b 1
)
echo Keep this window open. Open http://127.0.0.1:4325/ in a browser.
node server.js
pause
