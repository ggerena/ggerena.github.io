$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$dpapi = 'C:\Users\gery_\.codex\cloudflare-personal\cf-api.dpapi'
if (-not (Test-Path $dpapi)) {
  throw "No existe $dpapi"
}

git push origin master

$sec = Get-Content $dpapi | ConvertTo-SecureString
$env:CLOUDFLARE_API_TOKEN = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
  [Runtime.InteropServices.Marshal]::SecureStringToBSTR($sec)
)
$env:CLOUDFLARE_ACCOUNT_ID = 'ae6f0b8a94c55e92a7541f9a26a2be3a'
$env:WRANGLER_HIDE_BANNER = 'true'

try {
  wrangler pages deploy . --project-name=ggerena-cl --branch=master --commit-dirty=true
} finally {
  Remove-Item Env:CLOUDFLARE_API_TOKEN -ErrorAction SilentlyContinue
  Remove-Item -Recurse -Force (Join-Path $PSScriptRoot '.wrangler') -ErrorAction SilentlyContinue
}
