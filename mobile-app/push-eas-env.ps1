# Reads local gitignored mobile-app/.env and uploads all EXPO_PUBLIC_* vars to EAS "preview" environment.
# Zero secrets are stored in this script.
$ErrorActionPreference = "Stop"
$envFile = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path $envFile)) {
  Write-Error "mobile-app/.env not found!"
  exit 1
}

Get-Content $envFile | ForEach-Object {
  $line = $_.Trim()
  if ($line -and -not $line.StartsWith("#") -and $line -match "^(EXPO_PUBLIC_[A-Z0-9_]+)=(.+)$") {
    $name = $Matches[1]
    $val = $Matches[2].Trim()
    Write-Host "Uploading $name to EAS (preview)..."
    npx eas-cli env:create --environment preview --name $name --value $val --visibility plaintext --force
  }
}

Write-Host "Done! All EXPO_PUBLIC_* env vars synced to EAS preview."
