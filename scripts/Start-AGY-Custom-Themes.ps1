param(
    [string]$DataDirectory = (Join-Path $env:LOCALAPPDATA 'AGYCustomThemes'),
    [switch]$ConnectAntigravity
)
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskExecutable = Join-Path $taskRoot 'dist\agy-custom-themes.exe'
if (-not (Test-Path -LiteralPath $taskExecutable)) { throw 'Build and copy agy-custom-themes.exe into dist first.' }
New-Item -ItemType Directory -Path $DataDirectory -Force | Out-Null
$taskSession = Join-Path $DataDirectory 'session.json'
if (Test-Path -LiteralPath $taskSession) {
    $taskPrevious = Get-Content -LiteralPath $taskSession -Raw | ConvertFrom-Json
    $taskProcess = Get-Process -Id $taskPrevious.pid -ErrorAction SilentlyContinue
    if ($taskProcess -and $taskProcess.Path -eq $taskExecutable) { throw 'AGY Custom Themes is already running. Stop it before restarting.' }
}
$taskArguments = @('serve', '--data', ('"' + [IO.Path]::GetFullPath($DataDirectory) + '"'))
if ($ConnectAntigravity) {
    $taskPortFile = Join-Path $env:APPDATA 'Antigravity\DevToolsActivePort'
    if (-not (Test-Path -LiteralPath $taskPortFile)) { throw 'Antigravity CDP port file is unavailable. Preview remains available without -ConnectAntigravity.' }
    $taskPort = 0
    if (-not [int]::TryParse((Get-Content -LiteralPath $taskPortFile -TotalCount 1), [ref]$taskPort) -or $taskPort -lt 1 -or $taskPort -gt 65535) { throw 'Invalid Antigravity CDP port.' }
    $taskArguments += @('--cdp-port', $taskPort)
}
$taskStarted = Start-Process -FilePath $taskExecutable -ArgumentList $taskArguments -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $DataDirectory 'server.log') -RedirectStandardError (Join-Path $DataDirectory 'errors.log')
$taskReady = $false
for ($taskAttempt = 0; $taskAttempt -lt 100; $taskAttempt++) {
    if (Test-Path -LiteralPath $taskSession) {
        $taskCurrent = Get-Content -LiteralPath $taskSession -Raw | ConvertFrom-Json
        if ($taskCurrent.pid -eq $taskStarted.Id) { $taskReady = $true; break }
    }
    if ($taskStarted.HasExited) { throw 'AGY Custom Themes exited; inspect errors.log in the data directory.' }
    Start-Sleep -Milliseconds 50
}
if (-not $taskReady) { throw 'Startup did not confirm readiness.' }
Write-Output ('Started PID ' + $taskStarted.Id)
if ($ConnectAntigravity) { Write-Output 'Open settings with the wallpaper button inside Antigravity.' }
else { Write-Output ('Standalone development preview: ' + (Join-Path $DataDirectory 'Open-AGY-Custom-Themes.url')) }
