param([string]$TaskName = 'AGYCustomThemes')
$ErrorActionPreference = 'Stop'
$taskRoot = Split-Path -Parent $PSScriptRoot
$taskLauncher = Join-Path $PSScriptRoot 'Start-AGY-Custom-Themes.vbs'
if (-not (Test-Path -LiteralPath (Join-Path $taskRoot 'dist\agy-custom-themes.exe'))) {
    throw 'Build and install dist\agy-custom-themes.exe first.'
}
$taskUser = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$taskAction = New-ScheduledTaskAction -Execute (Join-Path $env:WINDIR 'System32\wscript.exe') -Argument ('//B //Nologo "' + $taskLauncher + '"') -WorkingDirectory $taskRoot
$taskTrigger = New-ScheduledTaskTrigger -AtLogOn -User $taskUser
$taskPrincipal = New-ScheduledTaskPrincipal -UserId $taskUser -LogonType Interactive -RunLevel Limited
$taskSettings = New-ScheduledTaskSettingsSet -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries -StartWhenAvailable -ExecutionTimeLimit ([TimeSpan]::Zero) -MultipleInstances IgnoreNew -RestartCount 3 -RestartInterval (New-TimeSpan -Minutes 1)
Register-ScheduledTask -TaskName $TaskName -Action $taskAction -Trigger $taskTrigger -Principal $taskPrincipal -Settings $taskSettings -Description 'AGY Custom Themes: waits for Antigravity and reconnects after restart.' -Force | Out-Null
Write-Output ('Enabled startup task: ' + $TaskName)
