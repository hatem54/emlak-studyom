param(
    [string]$Target = "main"
)

Write-Host "=== Emlak Studyom i18n Geri Donus Araci ===" -ForegroundColor Cyan
$status = git status -s
if ($status) {
    $stashName = "pre-rollback-" + (Get-Date -Format "yyyyMMdd-HHmmss")
    Write-Host "Kaydedilmemis degisiklikler '$stashName' olarak yedekleniyor..." -ForegroundColor Yellow
    git stash push -u -m $stashName
}

if ($Target -eq "main") {
    git checkout main
    Write-Host "Basariyla canli orijinal surume (main / backup-v568-pre-i18n) donuldu." -ForegroundColor Green
} else {
    git checkout $Target
    Write-Host "Basariyla '$Target' kontrol noktasina donuldu." -ForegroundColor Green
}
git log -n 1 --oneline
