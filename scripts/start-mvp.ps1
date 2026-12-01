param(
  [string]$TenantCode = "SIGASP-DEV",
  [string]$AdminEmail = "admin@sigasp.local",
  [string]$AdminName = "Administrateur local SIGASP",
  [string]$ProjectName = "sigasp-mvp-local",
  [int]$ApiPublishedPort = 0,
  [int]$WebPublishedPort = 0,
  [int]$PostgresPublishedPort = 0
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Get-RandomBase64Url {
  $bytes = New-Object byte[] 32
  $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
  try {
    $rng.GetBytes($bytes)
  } finally {
    $rng.Dispose()
  }
  return [Convert]::ToBase64String($bytes).TrimEnd("=").Replace("+", "-").Replace("/", "_")
}

function Set-EnvEntry {
  param([string[]]$Lines, [string]$Name, [string]$Value)
  $found = $false
  for ($i = 0; $i -lt $Lines.Count; $i++) {
    if ($Lines[$i] -match "^$([regex]::Escape($Name))=") {
      $Lines[$i] = "$Name=$Value"
      $found = $true
    }
  }
  if (-not $found) {
    $Lines += "$Name=$Value"
  }
  return $Lines
}

function Write-EnvFile {
  param([string]$Path, [string[]]$Lines)
  [IO.File]::WriteAllText(
    $Path,
    (($Lines | Where-Object { $_ -ne $null }) -join "`n") + "`n",
    (New-Object System.Text.UTF8Encoding($false))
  )
}

function Find-FreePort {
  param([int]$Preferred)
  $listener = Get-NetTCPConnection -State Listen -LocalPort $Preferred -ErrorAction SilentlyContinue
  if (-not $listener) { return $Preferred }
  for ($port = 55100; $port -le 55999; $port++) {
    $listener = Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue
    if (-not $listener) { return $port }
  }
  throw "Aucun port TCP libre trouvé dans la plage locale 55100-55999."
}

function Wait-ComposeHealthy {
  param([string]$Service)
  for ($i = 0; $i -lt 90; $i++) {
    $containerId = (docker compose --env-file $envPath --project-name $ProjectName ps -q $Service).Trim()
    if ($containerId) {
      $inspection = docker inspect $containerId | ConvertFrom-Json
      $status = $inspection[0].State.Status
      $health = $inspection[0].State.Health.Status
      if ($status -eq "running" -and $health -eq "healthy") {
        return
      }
    }
    Start-Sleep -Seconds 1
  }
  throw "$Service did not become healthy within 90 seconds."
}

if (-not (Get-Command docker -ErrorAction SilentlyContinue)) {
  throw "Docker Desktop/Docker CLI est requis."
}
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  throw "Node.js/npm 22 est requis."
}

docker version *> $null
if ($LASTEXITCODE -ne 0) {
  throw "Docker Desktop n'est pas démarré ou Docker Engine est inaccessible."
}

Write-Output "Installation locale des outils Node du lanceur..."
npm ci --include-workspace-root
if ($LASTEXITCODE -ne 0) {
  throw "La restauration des dépendances Node locales a échoué."
}

$envPath = Join-Path $root ".env.mvp.local"
$examplePath = Join-Path $root ".env.example"
if (-not (Test-Path $envPath)) {
  if (-not (Test-Path $examplePath)) {
    throw "Le fichier .env.example est absent."
  }
  Copy-Item $examplePath $envPath
  $lines = Get-Content -LiteralPath $envPath
  $lines = Set-EnvEntry $lines "POSTGRES_BOOTSTRAP_PASSWORD" (Get-RandomBase64Url)
  $lines = Set-EnvEntry $lines "DATABASE_PASSWORD" (Get-RandomBase64Url)
  $lines = Set-EnvEntry $lines "MIGRATION_DATABASE_PASSWORD" (Get-RandomBase64Url)
  $lines = Set-EnvEntry $lines "JWT_ACCESS_SECRET" (Get-RandomBase64Url)
  $lines = Set-EnvEntry $lines "MFA_ENCRYPTION_KEY" (Get-RandomBase64Url)
  $lines = Set-EnvEntry $lines "CORS_ORIGINS" "http://localhost:3001,http://127.0.0.1:3001"
  Write-EnvFile $envPath $lines
  Write-Output "Configuration locale créée avec des secrets aléatoires."
} else {
  $lines = Get-Content -LiteralPath $envPath
  $lines = Set-EnvEntry $lines "CORS_ORIGINS" "http://localhost:3001,http://127.0.0.1:3001"
  Write-EnvFile $envPath $lines
}

if ($ProjectName -ne "sigasp-mvp-local") {
  if ($ApiPublishedPort -eq 0) { $ApiPublishedPort = Find-FreePort 30010 }
  if ($WebPublishedPort -eq 0) { $WebPublishedPort = Find-FreePort 30011 }
  if ($PostgresPublishedPort -eq 0) { $PostgresPublishedPort = Find-FreePort 55432 }
} else {
  if ($ApiPublishedPort -eq 0) { $ApiPublishedPort = 3000 }
  if ($WebPublishedPort -eq 0) { $WebPublishedPort = 3001 }
  if ($PostgresPublishedPort -eq 0) { $PostgresPublishedPort = 5432 }
}

$lines = Get-Content -LiteralPath $envPath
$lines = Set-EnvEntry $lines "API_PUBLISHED_PORT" ([string]$ApiPublishedPort)
$lines = Set-EnvEntry $lines "WEB_PUBLISHED_PORT" ([string]$WebPublishedPort)
$lines = Set-EnvEntry $lines "POSTGRES_PUBLISHED_PORT" ([string]$PostgresPublishedPort)
$lines = Set-EnvEntry $lines "NEXT_PUBLIC_SIGASP_API_URL" "http://localhost:$ApiPublishedPort/api/v1"
$lines = Set-EnvEntry $lines "CORS_ORIGINS" "http://localhost:$WebPublishedPort,http://127.0.0.1:$WebPublishedPort"
Write-EnvFile $envPath $lines

$settings = @{}
foreach ($line in Get-Content -LiteralPath $envPath) {
  if ($line -match "^([A-Za-z_][A-Za-z0-9_]*)=(.*)$") {
    $settings[$Matches[1]] = $Matches[2]
  }
}

foreach ($required in @(
  "DATABASE_NAME","DATABASE_USER","DATABASE_PASSWORD",
  "MIGRATION_DATABASE_USER","MIGRATION_DATABASE_PASSWORD",
  "POSTGRES_BOOTSTRAP_USER","POSTGRES_BOOTSTRAP_PASSWORD",
  "JWT_ACCESS_SECRET","MFA_ENCRYPTION_KEY"
)) {
  if (-not $settings.ContainsKey($required) -or -not $settings[$required]) {
    throw "$required est absent de la configuration locale."
  }
}

Write-Output "Construction des images locales..."
docker compose --env-file $envPath --project-name $ProjectName build db api migrate web
if ($LASTEXITCODE -ne 0) {
  throw "La construction des images locales a échoué."
}

Write-Output "Démarrage de PostgreSQL isolé..."
docker compose --env-file $envPath --project-name $ProjectName up -d db
if ($LASTEXITCODE -ne 0) {
  throw "Le démarrage de PostgreSQL isolé a échoué."
}
Wait-ComposeHealthy "db"

Write-Output "Application explicite des migrations..."
docker compose --env-file $envPath --project-name $ProjectName --profile tools run --rm migrate
if ($LASTEXITCODE -ne 0) {
  throw "L'application des migrations a échoué."
}

$baseEnv = @{
  ENV_FILE = $envPath
  NODE_ENV = "development"
  DATABASE_HOST = "127.0.0.1"
  DATABASE_PORT = $settings["POSTGRES_PUBLISHED_PORT"]
  DATABASE_NAME = $settings["DATABASE_NAME"]
  DATABASE_USER = $settings["DATABASE_USER"]
  DATABASE_PASSWORD = $settings["DATABASE_PASSWORD"]
  MIGRATION_DATABASE_USER = $settings["MIGRATION_DATABASE_USER"]
  MIGRATION_DATABASE_PASSWORD = $settings["MIGRATION_DATABASE_PASSWORD"]
  DATABASE_SSL = "false"
}

$previousEnv = @{}
foreach ($name in $baseEnv.Keys) {
  $previousEnv[$name] = [Environment]::GetEnvironmentVariable($name, "Process")
  [Environment]::SetEnvironmentVariable($name, [string]$baseEnv[$name], "Process")
}

try {
  npm run db:seed --workspace @sigasp/api
  if ($LASTEXITCODE -ne 0) {
    throw "Le seed local a échoué."
  }

  $tenantCount = docker compose --env-file $envPath --project-name $ProjectName exec -T db `
    psql -U $settings["POSTGRES_BOOTSTRAP_USER"] -d $settings["DATABASE_NAME"] -tAc `
    "SELECT count(*) FROM tenants WHERE code='$TenantCode'"
  if ($LASTEXITCODE -ne 0 -or ($tenantCount -join "").Trim() -ne "1") {
    throw "Le tenant local n'a pas pu être vérifié."
  }

  $userCount = docker compose --env-file $envPath --project-name $ProjectName exec -T db `
    psql -U $settings["POSTGRES_BOOTSTRAP_USER"] -d $settings["DATABASE_NAME"] -tAc `
    "SELECT count(*) FROM users"
  if ($LASTEXITCODE -ne 0) {
    throw "Impossible de vérifier les utilisateurs locaux."
  }

  if (($userCount -join "").Trim() -eq "0") {
    $password = Get-RandomBase64Url
    [Environment]::SetEnvironmentVariable("BOOTSTRAP_ADMIN_TENANT_CODE", $TenantCode, "Process")
    [Environment]::SetEnvironmentVariable("BOOTSTRAP_ADMIN_EMAIL", $AdminEmail, "Process")
    [Environment]::SetEnvironmentVariable("BOOTSTRAP_ADMIN_NAME", $AdminName, "Process")
    [Environment]::SetEnvironmentVariable("BOOTSTRAP_ADMIN_PASSWORD", $password, "Process")

    npm run auth:bootstrap
    if ($LASTEXITCODE -ne 0) {
      throw "Le bootstrap administrateur local a échoué."
    }

    $lines = Get-Content -LiteralPath $envPath
    $lines = Set-EnvEntry $lines "LOCAL_ADMIN_TENANT_CODE" $TenantCode
    $lines = Set-EnvEntry $lines "LOCAL_ADMIN_EMAIL" $AdminEmail
    $lines = Set-EnvEntry $lines "LOCAL_ADMIN_NAME" $AdminName
    $lines = Set-EnvEntry $lines "LOCAL_ADMIN_PASSWORD" $password
    $lines = Set-EnvEntry $lines "BOOTSTRAP_ADMIN_TENANT_CODE" ""
    $lines = Set-EnvEntry $lines "BOOTSTRAP_ADMIN_EMAIL" ""
    $lines = Set-EnvEntry $lines "BOOTSTRAP_ADMIN_NAME" ""
    $lines = Set-EnvEntry $lines "BOOTSTRAP_ADMIN_PASSWORD" ""
    $lines = $lines | Where-Object { $_ -notmatch '^BOOTSTRAP_ADMIN_' }
    Write-EnvFile $envPath $lines
    Write-Output "Administrateur local créé. Le mot de passe reste dans le fichier local ignoré."
  }
} finally {
  foreach ($name in $baseEnv.Keys) {
    [Environment]::SetEnvironmentVariable($name, $previousEnv[$name], "Process")
  }
  [Environment]::SetEnvironmentVariable("BOOTSTRAP_ADMIN_TENANT_CODE", $null, "Process")
  [Environment]::SetEnvironmentVariable("BOOTSTRAP_ADMIN_EMAIL", $null, "Process")
  [Environment]::SetEnvironmentVariable("BOOTSTRAP_ADMIN_NAME", $null, "Process")
  [Environment]::SetEnvironmentVariable("BOOTSTRAP_ADMIN_PASSWORD", $null, "Process")
}

Write-Output "Démarrage de l'API et du web..."
docker compose --env-file $envPath --project-name $ProjectName up -d api web
if ($LASTEXITCODE -ne 0) {
  throw "Le démarrage API/web a échoué."
}
Wait-ComposeHealthy "api"
Wait-ComposeHealthy "web"

$apiUrl = "http://localhost:$($settings["API_PUBLISHED_PORT"])/api/v1/health"
$webUrl = "http://localhost:$($settings["WEB_PUBLISHED_PORT"])/"

try {
  $apiHealth = Invoke-RestMethod -Uri $apiUrl -TimeoutSec 15
  $webResponse = Invoke-WebRequest -UseBasicParsing -Uri $webUrl -TimeoutSec 20
  if ($apiHealth.status -ne "ok" -or $webResponse.StatusCode -ne 200) {
    throw "Les healthchecks HTTP locaux ont échoué."
  }
} catch {
  throw "Les vérifications HTTP finales ont échoué: $($_.Exception.Message)"
}

Write-Output "MVP SIGASP démarré."
Write-Output "Web: $webUrl"
Write-Output "API: $apiUrl"
Write-Output "Configuration locale: $envPath"
Write-Output "Cette livraison est locale; aucune base locale existante n'est migrée ou réinitialisée."
