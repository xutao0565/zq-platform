# 本地开发环境搭建指南

> 本文档描述如何在 macOS（Apple Silicon）上从零搭建 ZQ Platform 本地开发环境。
> 前置要求：Homebrew 已安装。

## 环境要求

| 组件 | 最低版本 | 安装方式 |
|------|---------|---------|
| Python | 3.12 | `brew install python@3.12` |
| Node.js | 20.10 | `brew install node` |
| PostgreSQL | 16 | `brew install postgresql@16` |
| Redis | 7 | `brew install redis` |
| pnpm | 9.12 | `brew install pnpm` |

---

## 第一步：安装基础设施

```bash
brew install python@3.12 postgresql@16 redis pnpm
```

启动 PostgreSQL 和 Redis 为后台服务（开机自启）：

```bash
brew services start postgresql@16
brew services start redis
```

验证：

```bash
pg_isready          # 应输出 "接受连接"
redis-cli ping      # 应输出 "PONG"
python3.12 --version  # Python 3.12.x
pnpm --version       # 9.x 或更高
```

---

## 第二步：创建数据库

```bash
createdb zq_platform
```

> brew 安装的 PostgreSQL 默认使用 macOS 用户名免密认证，无需额外创建用户。

---

## 第三步：配置后端环境

```bash
cd backend
cp env/example.env env/dev.env
```

编辑 `env/dev.env`，填入本地开发配置：

```env
ENV=dev
DEBUG=True

APP_NAME=ZQ-Platform
APP_HOST=0.0.0.0
APP_PORT=8000

# 数据库（brew 本地 postgres，当前用户免密）
DB_HOST=localhost
DB_PORT=5432
DB_USER=xutao          # 改成你自己的 macOS 用户名
DB_PASSWORD=
DB_NAME=zq_platform

# Redis（brew 本地，默认无密码）
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
REDIS_DB=0

# 缓存
CACHE_DEFAULT_EXPIRE=300
CACHE_PREFIX=fastapi:dev:

# 文件存储：本地（开发用）
FILE_STORAGE_TYPE=local

# OAuth 全部关闭（开发环境不需要）
GITEE_CLIENT_ID=None
GITHUB_CLIENT_ID=None
QQ_APP_ID=None
GOOGLE_CLIENT_ID=None
WECHAT_APP_ID=None
MICROSOFT_CLIENT_ID=None
DINGTALK_APP_ID=None
FEISHU_APP_ID=None
```

---

## 第四步：初始化后端

创建 Python 3.12 虚拟环境并安装依赖：

```bash
cd backend
python3.12 -m venv venv
./venv/bin/pip install --upgrade pip
./venv/bin/pip install -r requirements.txt
```

> **注意**：必须用 Python 3.12，不要用系统默认的 3.14（asyncpg 等 C 扩展在 3.14 上可能没有预编译 wheel）。

运行数据库迁移：

```bash
ENV=dev ./venv/bin/alembic upgrade head
```

导入初始数据（菜单、用户、角色、部门、页面模板等，共 214 条）：

```bash
ENV=dev ./venv/bin/python scripts/loaddata.py db_init.json
```

> ⚠️ `db_init.json` 是 Django 风格的 fixture 文件，包含完整的初始数据。
> 如果之前用 `seed_org_data.py` 初始化过，**必须清空数据库重新导入**，否则主键冲突。

---

## 第五步：启动后端

```bash
cd backend
ENV=dev ./venv/bin/uvicorn main:app --host 127.0.0.1 --port 8002 --reload
```

> **端口说明**：默认端口 8000 可能被 `oMLX.app` 或其他进程占用。
> 启动后检查 `http://127.0.0.1:8002/` 返回 `{"message":"Welcome to ZQ-Platform",...}` 即成功。
> Swagger 文档：`http://127.0.0.1:8002/docs`

### 验证登录接口

```bash
curl -X POST http://127.0.0.1:8002/api/core/login \
  -H "Content-Type: application/json" \
  -d '{"username":"zhangwei","password":"123456"}'
```

应返回 JWT token。

---

## 第六步：配置前端代理

编辑 `web/apps/web-ele/vite.config.mts`，将 proxy target 改为后端实际端口：

```typescript
proxy: {
  '/basic-api': {
    changeOrigin: true,
    rewrite: (path) => path.replace(/^\/basic-api/, ''),
    target: 'http://localhost:8002',  // ← 改成后端实际端口
    ws: true,
  },
  '/ws': {
    changeOrigin: true,
    target: 'ws://localhost:8002',    // ← 同上
    ws: true,
  },
},
```

---

## 第七步：启动前端

```bash
cd web
pnpm install
pnpm dev
```

Vite 开发服务器启动后访问 `http://localhost:5777/`。

---

## 登录信息

| 项目 | 值 |
|------|-----|
| 前端地址 | http://localhost:5777/ |
| 后端 Swagger | http://127.0.0.1:8002/docs |
| 管理员账号 | `zhangwei` |
| 密码 | `123456` |
| 默认角色 | 系统管理员（superuser，拥有全部权限） |

---

## 日常启停

### 启动

```bash
# 基础设施（brew 服务通常已开机自启，无需每次启动）
brew services start postgresql@16
brew services start redis

# 后端
cd backend && ENV=dev ./venv/bin/uvicorn main:app --host 127.0.0.1 --port 8002 --reload

# 前端（新终端）
cd web && pnpm dev
```

### 停止

```bash
pkill -f 'uvicorn main:app'       # 后端
pkill -f 'vite --mode development' # 前端
brew services stop postgresql@16 redis  # 基础设施（可选）
```

---

## 重建数据库（清空所有数据）

当需要完全重置数据库时：

```bash
# 1. 停止后端（释放数据库连接）
pkill -f 'uvicorn main:app'
sleep 2

# 2. 删除并重建数据库
dropdb zq_platform
createdb zq_platform

# 3. 重新跑迁移 + 导入数据
cd backend
ENV=dev ./venv/bin/alembic upgrade head
ENV=dev ./venv/bin/python scripts/loaddata.py db_init.json

# 4. 重启后端
ENV=dev ./venv/bin/uvicorn main:app --host 127.0.0.1 --port 8002 --reload
```

---

## 常见问题

### 1. 端口 8000 被占用

```bash
lsof -i :8000 -P
```

如果是 `oMLX.app` 占用，改用 8002 端口并同步修改 `vite.config.mts`。

### 2. Python 3.14 安装依赖失败

asyncpg、psycopg 等 C 扩展在 Python 3.14 上可能没有预编译 wheel。
**解决**：使用 Python 3.12：`brew install python@3.12`，然后用 `python3.12 -m venv venv`。

### 3. 登录后页面 404 / 菜单为空

原因：数据库里没有菜单数据。
**解决**：运行 `ENV=dev ./venv/bin/python scripts/loaddata.py db_init.json` 导入完整初始数据。
不要只运行 `seed_org_data.py`——它只创建组织数据，不包含菜单。

### 4. `dropdb` 提示 "database is being accessed by other users"

后端进程仍持有数据库连接。先 `pkill -f 'uvicorn main:app'`，等 2 秒后再 `dropdb`。

### 5. Redis 连接失败

检查 Redis 是否运行：`redis-cli ping` 应返回 `PONG`。
如果失败：`brew services start redis`。

### 6. 前端 pnpm install 报 "only-allow pnpm"

项目配置了 `preinstall` 钩子强制使用 pnpm。确保用 `pnpm install` 而不是 `npm install`。

---

## 文件变更清单

搭建过程中会新增/修改以下文件：

| 文件 | 说明 |
|------|------|
| `backend/env/dev.env` | 后端开发环境配置（新建） |
| `backend/venv/` | Python 虚拟环境（新建，建议加入 `.gitignore`） |
| `web/apps/web-ele/vite.config.mts` | 前端代理配置（修改 target 端口） |
| `backend/db_init.json` | 初始数据 fixture（项目自带，勿修改） |
