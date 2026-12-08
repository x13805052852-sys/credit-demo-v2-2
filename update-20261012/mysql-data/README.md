# 信贷 Demo 独立 MySQL 数据包

本包从当前运行版本的 SQLite 快照导出，共 56 条业务记录，覆盖贷前、贷中、贷后及使用助手的持久化数据。`records` 表的三个字段与原持久化表一一对应；附件文件放在 `attachments/` 目录。

本包是 **MySQL/MariaDB 可导入的数据快照**，不是从 MySQL 服务器执行的原生 `mysqldump`。当前 Demo 仍以 SQLite 运行；若要让应用直接读写 MySQL，还需实现数据库连接适配，导入本包本身不会自动切换应用数据库。

## 导入

1. 准备 MySQL 5.7+ 或 MariaDB，以及具有建库和建表权限的账号。
2. 依次执行 `01_schema.sql`、`02_data.sql`、`03_verify.sql`；也可设置 `MYSQL_HOST`、`MYSQL_PORT`、`MYSQL_USER`、`MYSQL_PASSWORD` 后运行 `import.sh` 或 `import.ps1`。
3. 数据库名：`credit_demo_v12`；表名：`records`。导入后 `record_count` 应为 56、`invalid_json_count` 应为 0。各类记录数量见 `manifest.json`。
4. 如部署页面需要下载已上传材料，将 `attachments/` 放到应用配置的材料存储目录。SQL 不包含附件二进制正文。

导入脚本只创建数据库与表并插入当前快照，不删除现有数据库或记录。请使用新库导入，以免同名业务记录冲突。
