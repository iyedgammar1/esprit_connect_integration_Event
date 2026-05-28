# ============================================================
# Script de lancement de l'API en mode développement
# Remplissez vos vraies valeurs une seule fois ici
# NE JAMAIS committer ce fichier avec de vraies valeurs !
# ============================================================

# --- LinkedIn OAuth ---
$env:LINKEDIN_CLIENT_ID     = $env:LINKEDIN_CLIENT_ID
$env:LINKEDIN_CLIENT_SECRET = $env:LINKEDIN_CLIENT_SECRET

# --- Email (optionnel) ---
# $env:MAIL_ENABLED   = "true"
# $env:SMTP_HOST      = "smtp.gmail.com"
# $env:SMTP_PORT      = "587"
# $env:SMTP_USERNAME  = "rahmaniameni12@gmail.com"
# $env:SMTP_PASSWORD  = "motdepasseapplication"
# $env:MAIL_FROM      = "Esprit Connect <votre@gmail.com>"

Write-Host "==> Lancement de l'API avec LinkedIn Client ID: $env:LINKEDIN_CLIENT_ID"
.\mvnw spring-boot:run
