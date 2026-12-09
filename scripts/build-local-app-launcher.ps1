$ErrorActionPreference = "Stop"

$projectDirectory = Split-Path -Parent $PSScriptRoot
$desktopDirectory = [Environment]::GetFolderPath("Desktop")
$startupDirectory = Join-Path $env:APPDATA "Microsoft\Windows\Start Menu\Programs\Startup"
$sourcePath = Join-Path $PSScriptRoot "start-local-app.pyw"
$launcherPath = Join-Path $desktopDirectory "pescaoferta Local.pyw"
$shortcutPath = Join-Path $desktopDirectory "pescaoferta Local.lnk"
$startupShortcutPath = Join-Path $startupDirectory "pescaoferta Local.lnk"
$pythonw = (Get-Command pythonw.exe -ErrorAction Stop).Source

Copy-Item -LiteralPath $sourcePath -Destination $launcherPath -Force
New-Item -ItemType Directory -Path $startupDirectory -Force | Out-Null

$shell = New-Object -ComObject WScript.Shell
foreach ($path in @($shortcutPath, $startupShortcutPath)) {
    $shortcut = $shell.CreateShortcut($path)
    $shortcut.TargetPath = $pythonw
    $shortcut.Arguments = '"' + $launcherPath + '"'
    $shortcut.WorkingDirectory = $projectDirectory
    $shortcut.Description = "Inicia o pescaoferta.com local para testes"
    $shortcut.IconLocation = "$pythonw,0"
    $shortcut.Save()
}

Write-Host "Script criado: $launcherPath"
Write-Host "Atalho criado: $shortcutPath"
Write-Host "Atalho de inicialização criado: $startupShortcutPath"
Write-Host "O app abrirá após entrar no Windows. Fixe o atalho da Área de Trabalho na barra de tarefas para abri-lo manualmente."
