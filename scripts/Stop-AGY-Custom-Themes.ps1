param([string]$DataDirectory = (Join-Path $env:LOCALAPPDATA 'AGYCustomThemes'))
$ErrorActionPreference = 'Stop'
$taskExecutable = Join-Path (Split-Path -Parent $PSScriptRoot) 'dist\agy-custom-themes.exe'
# Stop our own scheduled run first, so its crash-restart policy does not undo a manual stop.
$taskStartup = Get-ScheduledTask -TaskName 'AGYCustomThemes' -ErrorAction SilentlyContinue
$taskLauncher = Join-Path $PSScriptRoot 'Start-AGY-Custom-Themes.vbs'
if ($taskStartup -and @($taskStartup.Actions | Where-Object { $_.Arguments -eq ('//B //Nologo "' + $taskLauncher + '"') }).Count) {
    if ($taskStartup.State -eq 'Running') {
        Stop-ScheduledTask -TaskName 'AGYCustomThemes'
        Start-Sleep -Milliseconds 300
    }
}
$taskSession = Join-Path $DataDirectory 'session.json'
if (-not (Test-Path -LiteralPath $taskSession)) { Write-Output 'No session recorded.'; return }
$taskCurrent = Get-Content -LiteralPath $taskSession -Raw | ConvertFrom-Json
$taskProcess = Get-Process -Id $taskCurrent.pid -ErrorAction SilentlyContinue
if (-not $taskProcess) { Write-Output 'Already stopped.'; return }
if ($taskProcess.Path -ne $taskExecutable) { throw 'PID belongs to a different executable; refusing to stop it.' }
Stop-Process -Id $taskProcess.Id
if (-not $taskProcess.WaitForExit(5000)) { throw 'Process did not stop within 5 seconds.' }
Write-Output 'AGY Custom Themes stopped.'
