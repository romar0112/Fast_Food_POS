param([string]$NewName = 'quickserve-pos-platform')

$projectRoot = Split-Path -Parent $PSScriptRoot
$parentDirectory = Split-Path -Parent $projectRoot
$destination = Join-Path $parentDirectory $NewName

if (Test-Path -LiteralPath $destination) {
    throw "The destination already exists: $destination"
}

Get-Process 'QuickServe*' -ErrorAction SilentlyContinue | Stop-Process -Force
Set-Location $parentDirectory
Rename-Item -LiteralPath $projectRoot -NewName $NewName
Write-Host "Project renamed to $destination" -ForegroundColor Green
