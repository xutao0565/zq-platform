# ZQ Platform 文档中心

本目录存放 ZQ Platform 的**对外交付文档**——面向团队协作、版本化、可 review 的正式文档。

> 📝 **个人设计底稿**（大体积、按领域 dump 的系统全貌笔记）存放在 `~/Desktop/zq-platform/`，
> 本目录只收纳从底稿中**精炼拆分**出的聚焦文档。

## 目录结构

```
docs/
├── README.md              # 本文件，文档索引
├── design/                # 模块级设计文档（方案/选型/架构）
├── api/                   # 对外 API 文档
├── guides/                # 使用与开发指南（部署、配置、上手）
├── rfcs/                  # RFC 提案：重大变更与架构决策
└── _reference/            # 内部参考（架构全景底稿快照，非交付物）
```

## 各目录职责

| 目录 | 读者 | 内容 | 命名约定 |
|------|------|------|----------|
| `design/` | 架构师、开发者 | 单功能/模块的详细设计（数据模型、流程、接口、交互） | `kebab-case.md`，如 `workflow-engine-design.md` |
| `api/` | 对接方、前端 | REST/GraphQL/RPC 接口说明，按模块拆分 | `<module>.md` |
| `guides/` | 运维、新人 | 部署、配置、开发环境搭建、常见问题 | 动宾短语，如 `getting-started.md` |
| `rfcs/` | 全体 | 重大架构变更提案，需团队评审 | `NNNN-<slug>.md`，如 `0001-workflow-engine.md` |
| `_reference/` | 自己、AI | 桌面底稿的快照，用于快速查阅系统全貌 | 与桌面保持一致的编号命名 |

## 现有文档

### design/

- [workflow-engine-design.md](design/workflow-engine-design.md) — 审批流引擎详细设计 v1.0（流程引擎 + 类钉钉审批 UI）

### guides/

- [local-dev-setup.md](guides/local-dev-setup.md) — 本地开发环境搭建指南（PostgreSQL / Redis / pnpm / 后端 / 前端，含常见问题）

### _reference/（待同步）

桌面底稿（`~/Desktop/zq-platform/`）可按需拷贝快照到这里，作为架构参考：

```
00-overview.md
01-infrastructure.md
02-auth-permission.md
03-communication.md
04-data-system.md
05-sync-monitor.md
06-zero-code-scheduler-utils.md
web-01-config-entry.md
...
```

## 写作与提交规范

1. **一个文件讲清一件事**：单文件建议 < 200KB；超过则拆分到子模块。
2. **文件名 kebab-case**：全小写，单词用 `-` 连接。
3. **文档头写元信息**：标题、版本/日期、作者（可选）、状态（Draft / Final / Superseded）。
4. **RFC 必须编号**：`NNNN-<slug>.md`，编号递增，永不复用。
5. **代码片段要可运行**：引用代码时给出文件路径 + 行号，便于跳转。
6. **链接用相对路径**：仓库内互链使用相对路径，避免硬编码 URL。

## 桌面底稿 → repo 文档 的提炼流程

```
[桌面：系统底稿，单文件 MB 级]
   │
   │  提炼（拆解/精简/面向读者重写）
   ▼
[repo docs/：聚焦文档，单文件 < 200KB]
   │
   ├── 单模块设计  →  design/<module>.md
   ├── API 接口    →  api/<module>.md
   ├── 操作指南    →  guides/<topic>.md
   └── 重大决策    →  rfcs/NNNN-<slug>.md
```

底稿是"矿山"，repo 文档是"精炼后的成品"。
