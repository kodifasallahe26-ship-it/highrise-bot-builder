@echo off
cd /d "F:\highrise-bot-builder"
netstat -ano | findstr ":3000 " | findstr "LISTENING" >nul
if %errorlevel%==0 exit /b 0
start /min "HighriseBotBuilder" node "F:\highrise-bot-builder\server.js"
exit /b 0
