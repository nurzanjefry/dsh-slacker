@echo off
setlocal
cd /d "%~dp0"
title Stop Slack Bot (Slack connection only)

if not exist "tmp" mkdir "tmp" >nul 2>&1
> "tmp\slack-bridge.paused" echo paused

echo Slack connection stopped. DeepSeek Harness stays open.
echo The Slack API tools and the bot are paused. It takes a few seconds.
echo.
echo To start the Slack connection again, run Start-Slack-Bot.cmd.
echo To stop all of DSH, close DeepSeek Harness.
echo.
pause
exit /b 0
