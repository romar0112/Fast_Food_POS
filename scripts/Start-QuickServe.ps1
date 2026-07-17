$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$runtimeDirectory = Join-Path $projectRoot '.runtime'
New-Item -ItemType Directory -Path $runtimeDirectory -Force | Out-Null

$processes = @(
    Start-Process dotnet -ArgumentList @('run', '--project', 'QuickServe.MenuCatalog.Api.csproj', '--no-build') -WorkingDirectory (Join-Path $projectRoot 'src\Services\MenuCatalog') -WindowStyle Hidden -PassThru
    Start-Process dotnet -ArgumentList @('run', '--project', 'QuickServe.Ordering.Api.csproj', '--no-build') -WorkingDirectory (Join-Path $projectRoot 'src\Services\Ordering') -WindowStyle Hidden -PassThru
    Start-Process dotnet -ArgumentList @('run', '--project', 'QuickServe.ApiGateway.csproj', '--no-build') -WorkingDirectory (Join-Path $projectRoot 'src\ApiGateway') -WindowStyle Hidden -PassThru
    Start-Process cmd.exe -ArgumentList @('/c', 'npm.cmd run dev') -WorkingDirectory (Join-Path $projectRoot 'src\WebApp') -WindowStyle Hidden -PassThru
)

$processes.Id | Set-Content (Join-Path $runtimeDirectory 'quickserve.pids')
Write-Host 'QuickServe is starting at http://localhost:5173' -ForegroundColor Green
Write-Host 'Use .\scripts\Stop-QuickServe.ps1 to stop all services.'
