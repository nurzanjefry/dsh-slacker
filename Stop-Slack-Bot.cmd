@echo off
setlocal
title Stop Slack Bot (DeepSeek Harness)

tasklist /FI "IMAGENAME eq DeepSeek Harness.exe" 2>NUL | find /I "DeepSeek Harness.exe" >NUL
if errorlevel 1 goto :notrunning

echo The Slack bot runs inside DeepSeek Harness.
echo To stop only the bot and keep DSH open, turn off the plugin:
echo   Plugins ^> Slack (official API)
echo.
echo This script closes DeepSeek Harness. It also closes all DSH sessions.
echo.
choice /C YN /M "Close DeepSeek Harness now?" /D N /T 15
if errorlevel 2 goto :cancel
if errorlevel 1 goto :stop
goto :cancel

:stop
echo.
echo [1/2] Close DeepSeek Harness...
taskkill /IM "DeepSeek Harness.exe" >nul 2>&1
timeout /t 5 /nobreak >nul
tasklist /FI "IMAGENAME eq DeepSeek Harness.exe" 2>NUL | find /I "DeepSeek Harness.exe" >NUL
if errorlevel 1 goto :stopped
echo [2/2] DeepSeek Harness did not close. Force stop...
taskkill /F /T /IM "DeepSeek Harness.exe" >nul 2>&1
timeout /t 2 /nobreak >nul
tasklist /FI "IMAGENAME eq DeepSeek Harness.exe" 2>NUL | find /I "DeepSeek Harness.exe" >NUL
if errorlevel 1 goto :stopped
echo.
echo DeepSeek Harness is still running. Close it from Task Manager, or turn off the Slack (official API) plugin in DSH.
pause
exit /b 1

:stopped
echo.
echo DeepSeek Harness closed. The Slack bot is stopped.
echo To start it again, run Start-Slack-Bot.cmd or open DeepSeek Harness.
echo.
pause
exit /b 0

:notrunning
echo DeepSeek Harness is not running. The Slack bot is already stopped.
echo.
pause
exit /b 0

:cancel
echo.
echo Cancelled. DeepSeek Harness is still running.
echo The Slack bot still runs while DSH is open.
echo.
pause
exit /b 0
