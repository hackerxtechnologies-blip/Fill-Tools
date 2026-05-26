# Run the site locally from the correct folder (no need to cd manually)
Set-Location $PSScriptRoot
Write-Host "Serving FileForge from:" (Get-Location)
Write-Host "Open the URL shown below in your browser`n"
npx --yes serve . -p 3456
