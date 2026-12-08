$ErrorActionPreference = 'Stop'
foreach ($key in @('MYSQL_HOST', 'MYSQL_USER', 'MYSQL_PASSWORD')) {
  if (-not [Environment]::GetEnvironmentVariable($key)) { throw "请设置 $key" }
}
if (-not $env:MYSQL_PORT) { $env:MYSQL_PORT = '3306' }
$env:MYSQL_PWD = $env:MYSQL_PASSWORD
try {
  foreach ($file in @('01_schema.sql', '02_data.sql', '03_verify.sql')) {
    Get-Content -Raw -Encoding UTF8 $file | & mysql -h $env:MYSQL_HOST -P $env:MYSQL_PORT -u $env:MYSQL_USER
    if ($LASTEXITCODE -ne 0) { throw "导入失败：$file" }
  }
} finally {
  Remove-Item Env:MYSQL_PWD -ErrorAction SilentlyContinue
}
