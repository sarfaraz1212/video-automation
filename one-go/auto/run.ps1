# Continues the one-go task unattended, in up to two usage windows. Started by Windows Task Scheduler (tasks onego-continue*).
#   run.ps1            window A now, then window B at -SecondAt (default 20:12)
#   run.ps1 -Slot second   backup for window B: leaves at once when the first runner is still alive
#   run.ps1 -Test      one tiny session, to prove the setup works
# Log: pipeline\tmp\auto-logs\runner.log. Stop for good: create one-go\auto\DONE.flag, or Unregister-ScheduledTask onego-continue,onego-continue-2
param([string]$Slot = 'first', [string]$SecondAt = '20:12', [switch]$Test)

$ErrorActionPreference = 'Continue'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$auto = Join-Path $root 'one-go\auto'
$logs = Join-Path $root 'pipeline\tmp\auto-logs'
$claude = (Get-Command claude -ErrorAction SilentlyContinue).Source
if (-not $claude) { $claude = Join-Path $HOME '.local\bin\claude.exe' }
New-Item -ItemType Directory -Force $logs | Out-Null
function Say($m) { "$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss') [$Slot] $m" | Out-File (Join-Path $logs 'runner.log') -Append -Encoding utf8 }

# keep the PC awake while this process lives (nothing to undo)
Add-Type -Namespace OneGo -Name Power -MemberDefinition '[DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint esFlags);'
[OneGo.Power]::SetThreadExecutionState([uint32]2147483649) | Out-Null

$mutex = New-Object System.Threading.Mutex($false, $(if ($Test) { 'Local\onego-test' } else { 'Local\onego-auto' }))
try { $free = $mutex.WaitOne(0) } catch [System.Threading.AbandonedMutexException] { $free = $true }
if (-not $free) { Say 'another runner is working; leaving'; exit 0 }

$env:BASH_DEFAULT_TIMEOUT_MS = '600000'
$env:BASH_MAX_TIMEOUT_MS = '7200000'
Set-Location $root

function Get-Usage {
    $t = (& $claude -p '/usage' 2>$null | Out-String)
    $s = -1; $w = -1
    if ($t -match 'Current session: (\d+)% used') { $s = [int]$Matches[1] }
    if ($t -match 'Current week \(all models\): (\d+)% used') { $w = [int]$Matches[1] }
    return @{ session = $s; week = $w }
}

# one headless session; returns done | week | limit | short (ended with budget left) | error
function Invoke-Session {
    if (-not $Test -and (Test-Path (Join-Path $auto 'DONE.flag'))) { Say 'work is marked done'; return 'done' }
    $u = Get-Usage; Say "usage before: window $($u.session)% week $($u.week)%"
    if ($u.week -ge 97) { Say 'weekly limit reached'; return 'week' }
    if ($u.session -ge 90) { return 'limit' }
    $prompt = if ($Test) { Join-Path $auto 'TEST.md' } else { Join-Path $auto 'CONTINUE.md' }
    $log = Join-Path $logs "session-$(Get-Date -Format 'MMdd-HHmmss').jsonl"
    $flags = '-p --model claude-sonnet-5-5 --fallback-model claude-opus-5-5 --effort high --output-format stream-json --verbose --strict-mcp-config --permission-mode dontAsk ' +
        '--allowedTools "Bash" "PowerShell" "Read" "Write" "Edit" "Glob" "Grep" "Monitor" "TaskStop" "ToolSearch" ' +
        '--disallowedTools "Agent" "Bash(rclone copy:*)" "Bash(rclone copyto:*)" "Bash(rclone move:*)" "Bash(rclone sync:*)" "Bash(wrangler:*)" "Bash(npx wrangler:*)" "Bash(git push --force:*)" "Bash(git push -f:*)" ' +
        "--add-dir `"$(Join-Path (Split-Path $root) 'coding\shorts-github')`""
    Say "session starts -> $log"
    cmd.exe /d /c "`"$claude`" $flags < `"$prompt`" > `"$log`" 2>&1"
    $code = $LASTEXITCODE
    $tail = (Get-Content $log -Tail 3 -Encoding UTF8 -ErrorAction SilentlyContinue | Out-String)
    $u = Get-Usage; Say "session ended (exit $code); usage window $($u.session)% week $($u.week)%"
    if (-not $Test -and (Test-Path (Join-Path $auto 'DONE.flag'))) { return 'done' }
    if ($u.week -ge 97) { return 'week' }
    if ($u.session -ge 85 -or $tail -match 'hit your .{0,20}limit|usage limit|rate_limit') { if ($u.session -ge 85 -or $code -ne 0) { return 'limit' } }
    if ($code -ne 0) { Say ('error tail: ' + $tail.Substring(0, [Math]::Min(300, $tail.Length))); return 'error' }
    return 'short'
}

if ($Test) { $r = Invoke-Session; Say "test result: $r"; exit 0 }

$second = Get-Date $SecondAt
Say "runner starts; second window from $($second.ToString('HH:mm'))"

if ($Slot -eq 'first') {
    $errors = 0
    for ($i = 0; $i -lt 6 -and (Get-Date) -lt $second; $i++) {
        $r = Invoke-Session
        if ($r -in 'done', 'week') { Say "stopping: $r"; exit 0 }
        if ($r -eq 'limit') { break }
        if ($r -eq 'error') { $errors++; if ($errors -ge 3) { break }; Start-Sleep -Seconds 600 } else { Start-Sleep -Seconds 30 }
    }
    while ((Get-Date) -lt $second) { Start-Sleep -Seconds 120 }
}

$end = $second.AddHours(4.8)
$errors = 0
for ($i = 0; $i -lt 8 -and (Get-Date) -lt $end; $i++) {
    $r = Invoke-Session
    if ($r -in 'done', 'week') { Say "stopping: $r"; break }
    if ($r -eq 'limit') {
        $u = Get-Usage
        if ($i -gt 0 -and (Get-Date) -gt $second.AddHours(1)) { Say 'second window used up'; break }
        Start-Sleep -Seconds 900      # the reset may be a little later than expected
        continue
    }
    if ($r -eq 'error') { $errors++; if ($errors -ge 4) { break }; Start-Sleep -Seconds 600 } else { Start-Sleep -Seconds 30 }
}
Say 'runner ends'
