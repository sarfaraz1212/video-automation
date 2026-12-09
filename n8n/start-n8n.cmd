@echo off
rem Starts n8n for the Video pipeline workflow.
rem It moves into its own folder first, so every command in the workflow that says scripts\... or logs\...
rem is read from THIS folder, wherever it is and however this file is started.
rem Nothing below is a fixed path: each value is found from where this folder is, or from the PC.
rem To override one, set the variable before running this file (for example: set VP_PYTHON=D:\py\python.exe).
cd /d "%~dp0"

rem the drive this folder is on: everything (models, n8n) is expected there
set "VP_DRIVE=%~d0"

rem where n8n itself is installed and keeps its database (not part of this folder)
if not defined N8N_HOME set "N8N_HOME=%VP_DRIVE%\n8n"
set "N8N_USER_FOLDER=%N8N_HOME%\data"
set GENERIC_TIMEZONE=Asia/Kolkata
set N8N_DIAGNOSTICS_ENABLED=false
rem only this PC can open n8n
set N8N_LISTEN_ADDRESS=127.0.0.1
rem enable the Execute Command node, used by the "Video pipeline" workflow
set NODES_EXCLUDE=[]
rem the pipeline reads its models from here
if not defined HF_HOME set "HF_HOME=%VP_DRIVE%\hf-cache"
rem the video agent copies the run and runs.db to the R2 bucket named in env.json after every stage (set VP_R2_SYNC=0 to stop it)
if not defined VP_R2_SYNC set "VP_R2_SYNC=1"

rem the programs the workflow's commands call (the commands say %%VP_PYTHON%% and %%VP_BASH%%, never a fixed path)
rem Python: the first "python" on PATH that is not the Microsoft Store stub
if not defined VP_PYTHON for /f "delims=" %%P in ('where python 2^>nul') do (
  echo %%P | find /i "WindowsApps" >nul || if not defined VP_PYTHON set "VP_PYTHON=%%P"
)
rem Git Bash: Git for Windows' standard place
if not defined VP_BASH if exist "%ProgramFiles%\Git\bin\bash.exe" set "VP_BASH=%ProgramFiles%\Git\bin\bash.exe"
if not defined VP_BASH if exist "%VP_DRIVE%\Git\bin\bash.exe" set "VP_BASH=%VP_DRIVE%\Git\bin\bash.exe"

rem ffmpeg and ffprobe: if they are not on PATH, add their folder to n8n's own PATH (your Windows settings stay as they are)
where ffmpeg >nul 2>&1 && goto :ffmpeg_ok
for /d %%D in ("%LOCALAPPDATA%\hermes\tools\ffmpeg*") do if exist "%%D\bin\ffmpeg.exe" set "PATH=%%D\bin;%PATH%"
where ffmpeg >nul 2>&1 && goto :ffmpeg_ok
if exist "%VP_DRIVE%\ffmpeg\bin\ffmpeg.exe" set "PATH=%VP_DRIVE%\ffmpeg\bin;%PATH%"
:ffmpeg_ok

if not defined VP_PYTHON echo WARNING: Python was not found on PATH. Set VP_PYTHON to python.exe and start again.
if not defined VP_BASH echo WARNING: Git Bash was not found. Install Git for Windows or set VP_BASH to bash.exe.

echo n8n is starting from %CD% ... open http://localhost:5678 in your browser. Close this window to stop it.
echo   Python: %VP_PYTHON%
echo   Bash:   %VP_BASH%
call "%N8N_HOME%\node_modules\.bin\n8n.cmd" start
