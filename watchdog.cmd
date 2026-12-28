@echo off
cd /d "F:\highrise-bot-builder"
:loop
netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul
if %errorlevel% neq 0 (
  start /min "HighriseBotBuilder" node "F:\highrise-bot-builder\server.js"
)
ping -n 21 127.0.0.1 >nul
goto loop
