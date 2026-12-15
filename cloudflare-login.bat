@echo off
setlocal
cd /d "%~dp0" || exit /b 1
if not exist "node_modules\.bin\wrangler.cmd" (
  echo Run npm.cmd ci in this folder first, then reopen this file.
  pause
  exit /b 1
)
echo Sign in to Cloudflare in your browser and approve Wrangler access.
echo Keep this window open until sign-in finishes.
call "node_modules\.bin\wrangler.cmd" login
if errorlevel 1 (
  echo Sign-in did not finish. Reopen this file to try again.
  pause
  exit /b 1
)
echo Cloudflare sign-in complete. Return to the Mangrove Go chat.
pause
exit /b 0
