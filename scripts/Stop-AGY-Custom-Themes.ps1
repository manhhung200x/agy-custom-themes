param([string]$DataDirectory = (Join-Path $env:LOCALAPPDATA 'AGYCustomThemes'))
$ErrorActionPreference = 'Stop'
$taskExecutable = Join-Path (Split-Path -Parent $PSScriptRoot) 'dist\agy-custom-themes.exe'
$taskSession = Join-Path $DataDirectory 'session.json'
if (-not (Test-Path -LiteralPath $taskSession)) { Write-Output 'No session recorded.'; return }
$taskCurrent = Get-Content -LiteralPath $taskSession -Raw | ConvertFrom-Json
$taskProcess = Get-Process -Id $taskCurrent.pid -ErrorAction SilentlyContinue
if (-not $taskProcess) { Write-Output 'Already stopped.'; return }
if ($taskProcess.Path -ne $taskExecutable) { throw 'PID belongs to a different executable; refusing to stop it.' }
Stop-Process -Id $taskProcess.Id
if (-not $taskProcess.WaitForExit(5000)) { throw 'Process did not stop within 5 seconds.' }
Write-Output 'AGY Custom Themes stopped.'
