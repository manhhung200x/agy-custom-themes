Option Explicit
Dim shell, files, root, executable, data, command
Set shell = CreateObject("WScript.Shell")
Set files = CreateObject("Scripting.FileSystemObject")
root = files.GetParentFolderName(files.GetParentFolderName(WScript.ScriptFullName))
executable = files.BuildPath(root, "dist\agy-custom-themes.exe")
data = files.BuildPath(shell.ExpandEnvironmentStrings("%LOCALAPPDATA%"), "AGYCustomThemes")
If Not files.FileExists(executable) Then WScript.Quit 2
command = Chr(34) & executable & Chr(34) & " serve --data " & Chr(34) & data & Chr(34) & " --connect-antigravity"
shell.CurrentDirectory = root
' Keep the task running with the daemon, without showing a console window.
WScript.Quit shell.Run(command, 0, True)
