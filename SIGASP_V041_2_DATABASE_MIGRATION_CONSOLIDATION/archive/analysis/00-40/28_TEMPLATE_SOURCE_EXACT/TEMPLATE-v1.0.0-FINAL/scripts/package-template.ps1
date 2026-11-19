param([string]$Output = "TEMPLATE-v1.0.0-FINAL.zip")

$root = Resolve-Path (Join-Path $PSScriptRoot "..")
node (Join-Path $root "scripts\package-template.mjs") $Output
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
