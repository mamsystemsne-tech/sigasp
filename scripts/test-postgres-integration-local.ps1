param([int]$Port = 55433)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
$envPath = Join-Path $root '.env.mvp.local'
if (-not (Test-Path -LiteralPath $envPath)) {
  throw '.env.mvp.local is required to configure the disposable PostgreSQL test server.'
}

$settings = @{}
foreach ($line in Get-Content -LiteralPath $envPath) {
  if ($line -match '^([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
    $settings[$Matches[1]] = $Matches[2]
  }
}
$required = @(
  'DATABASE_NAME', 'DATABASE_USER', 'DATABASE_PASSWORD',
  'MIGRATION_DATABASE_USER', 'MIGRATION_DATABASE_PASSWORD',
  'POSTGRES_BOOTSTRAP_USER', 'POSTGRES_BOOTSTRAP_PASSWORD'
)
foreach ($key in $required) {
  if (-not $settings[$key]) { throw "$key is missing in .env.mvp.local." }
}

$container = "sigasp-pg-integration-$([guid]::NewGuid().ToString('N').Substring(0, 10))"
$image = 'postgres@sha256:f2f98726820d0342055351c6e9d36e705f5bfffb3dd53ff556325114b08afb6d'
$started = $false
$listener = Get-NetTCPConnection -State Listen -LocalPort $Port -ErrorAction SilentlyContinue
if ($listener) { throw "Port $Port is already in use; choose another disposable PostgreSQL port." }
Push-Location $root
try {
  foreach ($key in $settings.Keys) {
    [Environment]::SetEnvironmentVariable($key, [string]$settings[$key], 'Process')
  }
  [Environment]::SetEnvironmentVariable('NODE_ENV', 'test', 'Process')
  [Environment]::SetEnvironmentVariable('RUN_PG_INTEGRATION', 'true', 'Process')
  [Environment]::SetEnvironmentVariable('DATABASE_HOST', '127.0.0.1', 'Process')
  [Environment]::SetEnvironmentVariable('DATABASE_PORT', [string]$Port, 'Process')
  [Environment]::SetEnvironmentVariable('POSTGRES_DB', $settings.DATABASE_NAME, 'Process')
  [Environment]::SetEnvironmentVariable('POSTGRES_USER', $settings.POSTGRES_BOOTSTRAP_USER, 'Process')
  [Environment]::SetEnvironmentVariable('POSTGRES_PASSWORD', $settings.POSTGRES_BOOTSTRAP_PASSWORD, 'Process')
  [Environment]::SetEnvironmentVariable('PGPASSWORD', $settings.POSTGRES_BOOTSTRAP_PASSWORD, 'Process')
  [Environment]::SetEnvironmentVariable('POSTGRES_PUBLISHED_PORT', [string]$Port, 'Process')

  docker run --detach --rm --name $container --publish "127.0.0.1:${Port}:5432" --env-file $envPath --env POSTGRES_DB --env POSTGRES_USER --env POSTGRES_PASSWORD $image | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Could not start disposable PostgreSQL 16.16.' }
  $started = $true

  $ready = $false
  for ($attempt = 0; $attempt -lt 60; $attempt++) {
    $client = [System.Net.Sockets.TcpClient]::new()
    try {
      $pending = $client.BeginConnect('127.0.0.1', $Port, $null, $null)
      if ($pending.AsyncWaitHandle.WaitOne(1000)) {
        $client.EndConnect($pending)
        $ready = $true
        break
      }
    } catch {
      $ready = $false
    } finally {
      $client.Dispose()
    }
    Start-Sleep -Seconds 2
  }
  if (-not $ready) { throw 'Disposable PostgreSQL did not become ready.' }
  Start-Sleep -Seconds 5

  docker cp (Join-Path $root 'scripts/postgres/10-create-application-roles.sh') "${container}:/tmp/10-create-application-roles.sh" | Out-Null
  docker exec $container mkdir -p /opt/sigasp | Out-Null
  docker cp (Join-Path $root 'scripts/postgres/create-application-roles.sql') "${container}:/opt/sigasp/create-application-roles.sql" | Out-Null
  docker exec --env PGHOST=127.0.0.1 --env PGPASSWORD $container sh /tmp/10-create-application-roles.sh | Out-Null
  if ($LASTEXITCODE -ne 0) { throw 'Could not provision the runtime and migration roles.' }

  npm run test:integration
  if ($LASTEXITCODE -ne 0) { throw 'PostgreSQL integration tests failed.' }
} catch {
  if ($started) { docker logs --tail 40 $container 2>&1 }
  throw
} finally {
  if ($started) { docker stop $container 2>&1 | Out-Null }
  foreach ($key in @(
    'DATABASE_PASSWORD', 'MIGRATION_DATABASE_PASSWORD', 'POSTGRES_BOOTSTRAP_PASSWORD',
    'POSTGRES_PASSWORD', 'PGPASSWORD', 'JWT_ACCESS_SECRET', 'MFA_ENCRYPTION_KEY'
  )) {
    [Environment]::SetEnvironmentVariable($key, $null, 'Process')
  }
  Pop-Location
}
