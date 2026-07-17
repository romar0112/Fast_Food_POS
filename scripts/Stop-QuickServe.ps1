$projectRoot = Split-Path -Parent $PSScriptRoot
$pidFile = Join-Path $projectRoot '.runtime\quickserve.pids'
if (-not (Test-Path $pidFile)) {
    Write-Host 'No QuickServe runtime record was found.'
    exit 0
}

Get-Content $pidFile | ForEach-Object {
    $process = Get-Process -Id $_ -ErrorAction SilentlyContinue
    if ($process) { Stop-Process -Id $process.Id -Force }
}
Remove-Item -LiteralPath $pidFile -Force
Write-Host 'QuickServe services stopped.' -ForegroundColor Green
