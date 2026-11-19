Set-Location 'C:\Users\OUSSEÏNI\Desktop\TEMPLATE\apps\web'
& "C:\Program Files\nodejs\npx.cmd" playwright test tests/e2e/visual-regression.spec.js --project=desktop --grep "dashboard/v1" --reporter=line
$code = $LASTEXITCODE
Write-Host "E2E_EXIT:$code"
exit $code
