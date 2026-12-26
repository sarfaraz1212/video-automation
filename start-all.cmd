@echo off
rem Starts everything the pipeline needs, each in its own window (close a window to stop that one):
rem   n8n (:5678), the API (:8000), the admin panel (:3000), Ollama (:11434), Docker Desktop with SearXNG (:8080).
rem Run it again any time: a service that is already up just reports that its port is taken.
rem Also the upload worker. Not started: VoiceStudio (open its app).
cd /d "%~dp0"

rem Ollama is the Windows install, not a container
curl -s -m 2 http://127.0.0.1:11434/api/version >nul 2>&1 || start "ollama" /min ollama serve

start "n8n" cmd /k "n8n\start-n8n.cmd"
start "api" /d "%~dp0api" cmd /k ".venv\Scripts\python.exe run.py"
rem the upload worker: sends queued YouTube and Instagram uploads, including ones queued while it was off
start "uploads" /d "%~dp0api" cmd /k ".venv\Scripts\python.exe social_host.py"
rem the panel is a production build: after changing it run  npm run build  in admin first
start "panel" /d "%~dp0admin" cmd /k "npm run start -- --hostname 127.0.0.1"

rem Docker Desktop, then the SearXNG search container once the daemon answers (up to about 5 minutes)
docker info >nul 2>&1 && goto :docker_up
set "DD=%~d0\Docker\DockerDesktop\Docker Desktop.exe"
if not exist "%DD%" set "DD=%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
echo Starting Docker Desktop ...
start "" "%DD%"
set /a tries=0
:wait_docker
set /a tries+=1
if %tries% gtr 60 echo Docker did not come up in 5 minutes: start SearXNG yourself with  docker start searxng & goto :done
timeout /t 5 /nobreak >nul
docker info >nul 2>&1 || goto :wait_docker
:docker_up
docker start searxng || echo the searxng container does not exist yet: see README section 3

:done
echo.
echo Panel:  http://localhost:3000    n8n: http://localhost:5678    API: http://127.0.0.1:8000
