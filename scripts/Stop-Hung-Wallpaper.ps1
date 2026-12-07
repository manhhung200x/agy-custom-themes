param([string]$DataDirectory = (Join-Path $env:LOCALAPPDATA 'HungWallpaper'))
$ErrorActionPreference = 'Stop'
$taskExecutable = Join-Path (Split-Path -Parent $PSScriptRoot) 'dist\hung-wallpaper.exe'
$taskSession = Join-Path $DataDirectory 'session.json'
if (-not (Test-Path -LiteralPath $taskSession)) { Write-Output 'No session recorded.'; return }
$taskCurrent = Get-Content -LiteralPath $taskSession -Raw | ConvertFrom-Json
$taskProcess = Get-Process -Id $taskCurrent.pid -ErrorAction SilentlyContinue
if (-not $taskProcess) { Write-Output 'Already stopped.'; return }
if ($taskProcess.Path -ne $taskExecutable) { throw 'PID belongs to a different executable; refusing to stop it.' }
Stop-Process -Id $taskProcess.Id
Write-Output 'redRum-wallpaper stopped.'
