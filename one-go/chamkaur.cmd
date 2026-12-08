@echo off
rem Chamkaur reel: one executor, two videos (Sonnet, Opus), all through n8n. Run it again to carry on after a stop.
cd /d "E:\video automation"
"%USERPROFILE%\.local\bin\claude.exe" --model claude-sonnet-5-5 --effort high "Read one-go\CHAMKAUR.md. You are only the executor: run the n8n pipeline to make one video with Sonnet and then one with Opus, never without n8n. If some of it is already done, carry on from there. Stop and ask me at each point where it needs my yes."
pause
