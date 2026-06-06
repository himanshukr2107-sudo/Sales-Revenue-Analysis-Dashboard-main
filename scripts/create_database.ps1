param(
  [string]$DatabaseName = "sales_dashboard",
  [string]$PostgresUser = "postgres"
)

Write-Host "Creating PostgreSQL database '$DatabaseName'..."
createdb -U $PostgresUser $DatabaseName
Write-Host "Done. If createdb is not found, add PostgreSQL bin folder to PATH, usually C:\Program Files\PostgreSQL\16\bin."
