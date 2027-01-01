@echo off
setlocal
cd /d "%~dp0"
title Start Slack Bot (DeepSeek Harness)

echo [1/3] Check Slack credentials...
node scripts\check-slack.mjs
if errorlevel 1 (
  echo.
  echo Slack credentials are not ready. Read docs\SLACK_SETUP.md.
  pause
  exit /b 1
)

if exist "tmp\slack-bridge.paused" (
  del "tmp\slack-bridge.paused" >NUL 2>&1
  echo Slack connection pause cleared.
)

set "DSH_EXE=%LOCALAPPDATA%\Programs\DeepSeek Harness\DeepSeek Harness.exe"
if not exist "%DSH_EXE%" set "DSH_EXE=%ProgramFiles%\DeepSeek Harness\DeepSeek Harness.exe"
if not exist "%DSH_EXE%" (
  echo.
  echo DeepSeek Harness was not found.
  echo Edit DSH_EXE in this file, or install DeepSeek Harness.
  pause
  exit /b 1
)

echo.
echo [2/3] Start DeepSeek Harness...
tasklist /FI "IMAGENAME eq DeepSeek Harness.exe" 2>NUL | find /I "DeepSeek Harness.exe" >NUL
if errorlevel 1 (
  start "" "%DSH_EXE%"
  echo DSH is starting.
) else (
  echo DSH is already running.
)

echo.
echo [3/3] Wait for the Slack bot...
timeout /t 8 /nobreak >NUL

echo.
echo The Slack bot runs inside DSH. It connects by itself.
echo In DSH, run slack_health and check: socketMode: connected
echo If it is not connected, wait 20 seconds and run slack_health again.
echo The bot answers only while DSH is open. Close DSH to stop it, or run Stop-Slack-Bot.cmd to stop only the Slack connection.
echo.
pause
exit /b 0
