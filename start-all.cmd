@echo off
rem Double-click: the same as  npm start  in this folder. scripts\start.mjs starts everything this PC has and leaves out what it does not.
cd /d "%~dp0"
call npm start
pause
