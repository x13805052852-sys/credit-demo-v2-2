"""Export every current workflow record into a standalone MySQL import ZIP."""
from __future__ import annotations

from collections import Counter
from datetime import datetime
import hashlib
import json
from pathlib import Path
import sqlite3
import tempfile
import zipfile


ROOT = Path(__file__).resolve().parent
DATABASE = ROOT / "data" / "workflow.sqlite"
ATTACHMENTS = ROOT / "data" / "attachments"
OUTPUT = ROOT.parents[1] / "outputs" / "credit-ai-mysql-data-chinese-details-2026-10-12.zip"
SCHEMA = "credit_demo_v12"


def mysql_text(value: str) -> str:
    return f"CONVERT(0x{value.encode('utf-8').hex()} USING utf8mb4)"


def write(path: Path, value: str) -> None:
    path.write_text(value, encoding="utf-8", newline="\n")


def main() -> None:
    if not DATABASE.is_file():
        raise FileNotFoundError(DATABASE)
    with sqlite3.connect(DATABASE) as source, sqlite3.connect(":memory:") as snapshot:
        source.backup(snapshot)
        rows = snapshot.execute(
            "SELECT kind, id, payload FROM records ORDER BY kind, id"
        ).fetchall()
    if not rows:
        raise RuntimeError("当前数据库没有可导出的记录")
    for kind, ident, payload in rows:
        if not isinstance(json.loads(payload), (dict, list)):
            raise RuntimeError(f"记录内容不是 JSON 对象或数组：{kind}/{ident}")
        if len(kind) > 80 or len(ident) > 191:
            raise RuntimeError(f"记录主键超出 MySQL 字段长度：{kind}/{ident}")

    schema_sql = f"""CREATE DATABASE IF NOT EXISTS `{SCHEMA}`
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `{SCHEMA}`;
CREATE TABLE IF NOT EXISTS `records` (
  `kind` VARCHAR(80) NOT NULL,
  `id` VARCHAR(191) NOT NULL,
  `payload` LONGTEXT NOT NULL,
  PRIMARY KEY (`kind`, `id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
"""
    values = ",\n".join(
        f"({mysql_text(kind)}, {mysql_text(ident)}, {mysql_text(payload)})"
        for kind, ident, payload in rows
    )
    data_sql = (f"USE `{SCHEMA}`;\nSTART TRANSACTION;\n"
                "INSERT INTO `records` (`kind`, `id`, `payload`) VALUES\n"
                + values + ";\n"
                "COMMIT;\n")
    verify_sql = f"""USE `{SCHEMA}`;
SELECT COUNT(*) AS record_count,
       SUM(CASE WHEN JSON_VALID(payload) = 0 THEN 1 ELSE 0 END) AS invalid_json_count
FROM `records`;
SELECT kind, COUNT(*) AS record_count FROM `records` GROUP BY kind ORDER BY kind;
SELECT JSON_LENGTH(JSON_EXTRACT(payload, '$.leads')) AS leads,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.applications')) AS applications,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.products')) AS products,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.loans')) AS loans,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.repayments')) AS repayments,
       JSON_LENGTH(JSON_EXTRACT(payload, '$.genericDocuments')) AS module_records
FROM `records` WHERE kind = 'legacy' AND id = 'state';
"""
    if ATTACHMENTS.is_dir():
        attachments = sorted(p for p in ATTACHMENTS.rglob("*") if p.is_file())
    else:
        attachments = []
    manifest = {
        "database": SCHEMA,
        "source": "data/workflow.sqlite / records",
        "exported_at": datetime.now().isoformat(timespec="seconds"),
        "record_count": len(rows),
        "record_counts_by_kind": dict(sorted(Counter(row[0] for row in rows).items())),
        "attachments": [
            {"path": str(p.relative_to(ATTACHMENTS)).replace("\\", "/"),
             "bytes": p.stat().st_size,
             "sha256": hashlib.sha256(p.read_bytes()).hexdigest()}
            for p in attachments
        ],
    }
    readme = f"""# 信贷 Demo 独立 MySQL 数据包

本包从当前运行版本的 SQLite 快照导出，共 {len(rows)} 条业务记录，覆盖贷前、贷中、贷后及使用助手的持久化数据。`records` 表的三个字段与原持久化表一一对应；附件文件放在 `attachments/` 目录。

本包是 **MySQL/MariaDB 可导入的数据快照**，不是从 MySQL 服务器执行的原生 `mysqldump`。当前 Demo 仍以 SQLite 运行；若要让应用直接读写 MySQL，还需实现数据库连接适配，导入本包本身不会自动切换应用数据库。

## 导入

1. 准备 MySQL 5.7+ 或 MariaDB，以及具有建库和建表权限的账号。
2. 依次执行 `01_schema.sql`、`02_data.sql`、`03_verify.sql`；也可设置 `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_USER`、`MYSQL_PASSWORD` 后运行 `import.sh` 或 `import.ps1`。
3. 数据库名：`{SCHEMA}`；表名：`records`。导入后 `record_count` 应为 {len(rows)}、`invalid_json_count` 应为 0。各类记录数量见 `manifest.json`。
4. 如部署页面需要下载已上传材料，将 `attachments/` 放到应用配置的材料存储目录。SQL 不包含附件二进制正文。

导入脚本只创建数据库与表并插入当前快照，不删除现有数据库或记录。请使用新库导入，以免同名业务记录冲突。
"""
    import_sh = """#!/usr/bin/env bash
set -Eeuo pipefail
: "${MYSQL_HOST:?请设置 MYSQL_HOST}"
: "${MYSQL_USER:?请设置 MYSQL_USER}"
: "${MYSQL_PASSWORD:?请设置 MYSQL_PASSWORD}"
export MYSQL_PWD="$MYSQL_PASSWORD"
for file in 01_schema.sql 02_data.sql 03_verify.sql; do
  mysql -h "$MYSQL_HOST" -P "${MYSQL_PORT:-3306}" -u "$MYSQL_USER" < "$file"
done
unset MYSQL_PWD
"""
    import_ps1 = """$ErrorActionPreference = 'Stop'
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
"""
    OUTPUT.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(prefix="credit-mysql-") as directory:
        folder = Path(directory) / "credit-ai-mysql-data"
        folder.mkdir()
        for name, body in {
            "01_schema.sql": schema_sql,
            "02_data.sql": data_sql,
            "03_verify.sql": verify_sql,
            "README.md": readme,
            "import.sh": import_sh,
            "import.ps1": import_ps1,
            "manifest.json": json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        }.items():
            write(folder / name, body)
        for file in attachments:
            target = folder / "attachments" / file.relative_to(ATTACHMENTS)
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(file.read_bytes())
        hashes = [f"{hashlib.sha256(p.read_bytes()).hexdigest()}  {p.relative_to(folder).as_posix()}"
                  for p in sorted(folder.rglob("*")) if p.is_file()]
        write(folder / "SHA256SUMS.txt", "\n".join(hashes) + "\n")
        with zipfile.ZipFile(OUTPUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as archive:
            for file in sorted(folder.rglob("*")):
                if file.is_file():
                    archive.write(file, file.relative_to(folder.parent))
    print(json.dumps({"archive": str(OUTPUT), "record_count": len(rows),
                      "attachments": len(attachments), "bytes": OUTPUT.stat().st_size,
                      "sha256": hashlib.sha256(OUTPUT.read_bytes()).hexdigest()}, ensure_ascii=False))


if __name__ == "__main__":
    main()
