# Meme generator — local static server (avoids port 5173, which Vite and other tools often use).
$ErrorActionPreference = "Stop"
$port = 8765
$root = $PSScriptRoot
Set-Location $root

Write-Host ""
Write-Host "  Meme generator" -ForegroundColor Cyan
Write-Host "  -------------" -ForegroundColor Cyan
Write-Host "  Open in your normal browser (Chrome / Edge / Firefox):" -ForegroundColor Gray
Write-Host "  http://127.0.0.1:$port/" -ForegroundColor Yellow
Write-Host ""
Write-Host "  Press Ctrl+C to stop the server." -ForegroundColor Gray
Write-Host ""

python -m http.server $port -b 127.0.0.1 -d $root
