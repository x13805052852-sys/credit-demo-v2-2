#!/usr/bin/env bash
set -Eeuo pipefail
: "${MYSQL_HOST:?请设置 MYSQL_HOST}"
: "${MYSQL_USER:?请设置 MYSQL_USER}"
: "${MYSQL_PASSWORD:?请设置 MYSQL_PASSWORD}"
export MYSQL_PWD="$MYSQL_PASSWORD"
for file in 01_schema.sql 02_data.sql 03_verify.sql; do
  mysql -h "$MYSQL_HOST" -P "${MYSQL_PORT:-3306}" -u "$MYSQL_USER" < "$file"
done
unset MYSQL_PWD
