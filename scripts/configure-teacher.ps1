param([string]$Origin = 'http://localhost:5173')

$ErrorActionPreference = 'Stop'
if (Test-Path -LiteralPath '.env') { throw 'An .env file already exists.' }
$secret = Read-Host 'Enter a six-digit teacher PIN' -AsSecureString
$pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secret)
try {
    [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer) | node scripts/configure-teacher.mjs $Origin
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
} finally {
    [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
}
