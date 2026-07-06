# 审批流引擎详细设计（最终版 v1.0）

> ZQ Platform 轻量级审批流引擎 + 类钉钉审批 UI
>
> 版本：v1.0 Final | 更新时间：2026-07-05

---

## 1. 概述

### 1.1 目标

为 ZQ Platform 低代码平台提供**轻量级、自研、可控**的审批流能力，包含：

- **后端**：流程引擎 + 完整 REST API
- **前端**：类钉钉审批的完整 UI（设计器 + 列表 + 详情 + 弹窗）

### 1.2 设计原则

| 原则 | 说明 |
|------|------|
| **轻量** | 5 张核心表 + 1 个 Engine Service |
| **Async 友好** | 全链路 async/await（FastAPI + SQLAlchemy 2.0 async） |
| **复用 BaseModel** | NanoId 主键、软删除、`sys_*` 字段 |
| **表单一体化** | 审批单 = 表单数据，零概念负担 |
| **全渠道通知** | 复用 `NotifyService`，站内/邮件/钉钉/企微/飞书/公众号/短信 |
| **审批人字段现成** | `manager_id` + `lead_id` 都有，9 种审批人类型全支持 |
| **JSON 驱动** | 流程定义存 JSON，Pydantic 校验 + 自动生成 Schema 给前端 |
| **驳回行为灵活** | 审批时实时选择：终止 / 退回发起人 / 退回指定节点 |

### 1.3 范围分期

| 阶段 | 内容 |
|------|------|
| **Phase 1（本期）** | 后端全部 + 前端全部（设计器/列表/详情/弹窗） |
| **Phase 2（后续）** | 加签（前/后）、撤回、催办、流程版本对比 |
| **Phase 3（未来）** | 并行网关、子流程、外部系统回调 |

---

## 2. 核心概念

| 概念 | 英文 | 说明 |
|------|------|------|
| 流程定义 | Definition | 流程模板，描述节点图 |
| 流程实例 | Instance | 某次具体审批过程 |
| 节点 | Node | 流程中的一个步骤（审批/抄送/分支等） |
| 任务 | Task | 分配给某用户的待办 |
| 边 | Edge | 节点之间的连接，可带条件 |
| 退回任务 | Return Task | 退回发起人时创建的特殊任务 |

---

## 3. 数据模型

所有表继承 `app.base_model.BaseModel`，自动具备 `id / sort / is_deleted / sys_create_datetime / sys_update_datetime / sys_creator_id / sys_modifier_id / sys_dept_id` 字段。

### 3.1 workflow_definition - 流程定义

| 字段 | 类型 | 说明 |
|------|------|------|
| name | String(100) NOT NULL | 流程名称 |
| code | String(100) UNIQUE | 流程编码 |
| description | Text | 描述 |
| form_id | String(21) | 关联表单 ID（逻辑外键 form_meta.id） |
| version | Integer DEFAULT 1 | 版本号（发布时 +1） |
| status | String(20) DEFAULT 'draft' | draft / published / disabled |
| definition_json | JSON | 流程定义（节点+边） |
| notify_channels | JSON | 默认通知渠道，如 `["site", "email", "dingtalk"]` |
| published_at | DateTime | 最近发布时间 |

索引：`status`、`form_id`

### 3.2 workflow_instance - 流程实例

| 字段 | 类型 | 说明 |
|------|------|------|
| definition_id | String(21) NOT NULL | 流程定义 ID |
| definition_version | Integer | 发起时的版本号 |
| form_data_id | String(21) | 关联表单数据 ID |
| form_id | String(21) | 表单 ID（冗余） |
| title | String(200) | 流程标题 |
| status | String(20) DEFAULT 'running' | running / completed / terminated / returned |
| initiator_id | String(21) NOT NULL | 发起人 |
| initiator_dept_id | String(21) | 发起人部门（冗余） |
| current_node_ids | JSON | 当前节点 ID 列表（为并行预留） |
| return_task_id | String(21) NULL | 当前"退回任务"ID（status=returned 时有值） |
| initiated_at | DateTime | 发起时间 |
| completed_at | DateTime | 完成/终止时间 |

索引：`initiator_id`、`status`、`form_id`、`form_data_id`

### 3.3 workflow_task - 审批任务

| 字段 | 类型 | 说明 |
|------|------|------|
| instance_id | String(21) NOT NULL | 所属流程实例 |
| node_id | String(50) NOT NULL | 节点 ID |
| node_name | String(100) | 节点名称（冗余） |
| assignee_id | String(21) NOT NULL | 处理人 |
| task_type | String(20) DEFAULT 'approval' | approval / return（退回任务） |
| status | String(20) DEFAULT 'pending' | pending / approved / rejected / transferred / cancelled / returned |
| sign_type | String(20) DEFAULT 'or' | or / and / sequential |
| sign_index | Integer | sequential 模式下的顺序号 |
| comment | Text | 审批意见 |
| completed_at | DateTime | 处理时间 |

索引：`instance_id`、`assignee_id + status`、`node_id`

### 3.4 workflow_task_log - 操作日志

| 字段 | 类型 | 说明 |
|------|------|------|
| instance_id | String(21) NOT NULL | 所属流程实例 |
| task_id | String(21) NULL | 关联任务 |
| node_id | String(50) | 节点 ID |
| node_name | String(100) | 节点名称 |
| operator_id | String(21) NOT NULL | 操作人 |
| operator_name | String(100) | 操作人姓名（冗余） |
| action | String(20) NOT NULL | start / approve / reject_terminate / reject_return_initiator / reject_return_node / transfer / cancel / terminate / resubmit |
| target_user_id | String(21) NULL | 目标用户（转交时） |
| return_to_node_id | String(50) NULL | 退回目标节点（reject_return_node 时） |
| comment | Text | 操作意见 |

索引：`instance_id`、`operator_id`

### 3.5 workflow_copy_to - 抄送记录

| 字段 | 类型 | 说明 |
|------|------|------|
| instance_id | String(21) NOT NULL | 所属流程实例 |
| node_id | String(50) | 节点 ID |
| user_id | String(21) NOT NULL | 被抄送人 |
| read_status | Boolean DEFAULT False | 是否已读 |
| read_at | DateTime | 已读时间 |

索引：`user_id + read_status`、`instance_id`

---

## 4. 流程定义 JSON 格式

### 4.1 顶层结构

```json
{
  "name": "请假审批",
  "form_id": "form_xxx",
  "notify_channels": ["site", "email", "dingtalk"],
  "nodes": { ... },
  "edges": [ ... ]
}
```

### 4.2 节点类型

#### start - 开始节点（必须有且仅有一个）
```json
{ "id": "start", "type": "start", "name": "开始" }
```

#### end - 结束节点
```json
{ "id": "end", "type": "end", "name": "结束" }
```

#### approval - 审批节点
```json
{
  "id": "node_manager",
  "type": "approval",
  "name": "直属主管审批",
  "assignee_type": "manager",
  "assignee_value": null,
  "sign_type": "or",
  "can_transfer": true,
  "can_add_sign": false
}
```

#### cc - 抄送节点
```json
{
  "id": "cc_hr",
  "type": "cc",
  "name": "抄送 HR",
  "cc_users": [
    { "type": "role", "value": "hr_manager" },
    { "type": "user", "value": "user_xxx" }
  ]
}
```

#### exclusive_gateway - 条件分支节点
```json
{
  "id": "gw_days",
  "type": "exclusive_gateway",
  "name": "请假天数判断"
}
```

### 4.3 边 (Edge)

```json
{
  "id": "edge_1",
  "from": "node_manager",
  "to": "gw_days"
}
```

带条件的边：
```json
{
  "id": "edge_2",
  "from": "gw_days",
  "to": "node_director",
  "condition": { "field": "days", "op": ">", "value": 3 },
  "is_default": false
}
```

### 4.4 审批人类型 (assignee_type)

| 类型 | 说明 | value 示例 |
|------|------|-----------|
| `user` | 指定用户 | `"user_abc123"` |
| `role` | 指定角色下所有用户 | `"hr_manager"` |
| `manager` | 发起人直属主管 | `null` |
| `multi_level_manager` | 发起人 N 级主管 | `2`（二级主管） |
| `department_head` | 发起人部门负责人 | `null` |
| `multi_dept_heads` | 发起人部门及上级部门负责人 | `null` |
| `form_field` | 表单字段值作为用户 ID | `"supervisor_id"` |
| `initiator` | 发起人自己 | `null` |
| `optional` | 发起人自选（发起时填） | `null` |

### 4.5 签署方式 (sign_type)

| 类型 | 说明 | 通过条件 |
|------|------|---------|
| `or` | 或签 | 任一审批人通过 |
| `and` | 会签 | 所有审批人都通过 |
| `sequential` | 依次审批 | 按 `sign_index` 顺序逐个通过 |

### 4.6 条件表达式 (condition)

单条件：
```json
{ "field": "days", "op": ">", "value": 3 }
```

复合条件：
```json
{
  "op": "and",
  "conditions": [
    { "field": "days", "op": ">", "value": 3 },
    { "field": "leave_type", "op": "==", "value": "annual" }
  ]
}
```

支持的 `op`：`==`, `!=`, `>`, `>=`, `<`, `<=`, `in`, `not_in`, `contains`

---

## 5. 流程引擎核心算法

### 5.1 类结构

```
WorkflowEngine
├── start_workflow(definition_id, form_data_id, initiator_id, initiator_name, optional_assignees=None)
├── advance_instance(instance, from_node_id)
├── approve_task(task_id, user_id, comment)
├── reject_task(task_id, user_id, comment, return_to)      # 关键改动
├── transfer_task(task_id, user_id, target_user_id, comment)
├── resubmit_workflow(instance_id, user_id)                 # 新增
└── terminate_instance(instance_id, user_id, reason)

AssigneeResolver
└── resolve(assignee_config, initiator_id, form_data) → List[user_id]

ConditionEvaluator
└── evaluate(condition, form_data) → bool
```

### 5.2 启动流程

```python
async def start_workflow(definition_id, form_data_id, initiator_id, initiator_name, optional_assignees=None):
    # 1. 校验 definition 存在且 status=published
    # 2. 读取表单数据（FormDataService）
    # 3. 创建 workflow_instance
    #    - title: 根据模板生成，如 "{initiator_name} 的请假申请"
    #    - status: running
    #    - definition_version: definition.version
    # 4. 调用 advance_instance(instance, "start")
    # 5. 记录 task_log (action=start)
    # 6. 通知第一个节点的审批人
    # 7. 返回 instance
```

### 5.3 推进流程（核心）

```python
async def advance_instance(instance, from_node_id):
    # 1. 找出 from_node 的所有出边
    # 2. 分支判断：
    #    - 一条边且无条件 → 直接走
    #    - 多条边（gateway 场景）→ 评估条件选一条
    # 3. 取目标节点 to_node
    # 4. 根据 to_node.type 分发：
    #    - approval:
    #        a. AssigneeResolver.resolve 得审批人列表
    #        b. 根据 sign_type 创建 task(s)
    #        c. 通知审批人
    #    - cc:
    #        a. 解析抄送人列表
    #        b. 创建 copy_to 记录
    #        c. 通知被抄送人
    #        d. 递归 advance_instance(instance, to_node.id)  # CC 自动通过
    #    - end:
    #        a. instance.status = completed
    #        b. instance.completed_at = now
    #        c. 通知发起人
    # 5. 更新 instance.current_node_ids = [to_node.id]
```

### 5.4 审批人解析

```python
async def resolve_assignees(config, initiator_id, form_data, optional_assignees=None):
    # 根据 config.type 查询用户 ID 列表
    # - user: [value]
    # - role: 查 core_user_role + core_user
    # - manager: 查 core_user.manager_id
    # - multi_level_manager: 向上查 N 级
    # - department_head: 查 core_dept.lead_id
    # - form_field: 从 form_data 中取值
    # - initiator: [initiator_id]
    # - optional: optional_assignees
```

### 5.5 同意任务

```python
async def approve_task(task_id, user_id, comment):
    # 1. 校验 task，status=pending，assignee_id=user_id
    # 2. sequential 模式校验 sign_index
    # 3. 更新 task：status=approved, comment, completed_at=now
    # 4. 判断节点是否完成：
    #    - or: 任一人 approved → 完成
    #    - and: 全部 approved → 完成
    #    - sequential: 最后一个 approved → 完成
    # 5. 若未完成但 sequential：激活下一个 sign_index
    # 6. 若节点完成：advance_instance(instance, task.node_id)
    # 7. 记录 task_log (action=approve)
    # 8. 通知发起人
```

### 5.6 驳回任务（核心改动）

**驳回行为由审批人实时选择，不是节点预配置。**

```python
async def reject_task(task_id, user_id, comment, return_to):
    """
    return_to 取值:
      - "terminate": 终止流程
      - "initiator": 退回发起人
      - "<node_id>": 退回到指定节点
    """
    # 1. 校验 task
    # 2. 取消当前节点其他 pending 任务 (会签场景)
    # 3. 根据 return_to 分支:
    
    if return_to == "terminate":
        # 终止整个流程
        instance.status = "terminated"
        instance.completed_at = now
        # 取消所有未完成任务
        action = "reject_terminate"
        
    elif return_to == "initiator":
        # 取消当前节点之后所有已创建的 task (status=cancelled)
        # 给发起人创建一个"退回任务" (task_type=return)
        instance.status = "returned"
        instance.return_task_id = new_task.id
        action = "reject_return_initiator"
        
    elif return_to == "<node_id>":
        # 校验 node_id 在当前节点之前（通过 task_log 判断）
        # 取消该节点之后所有 task (status=cancelled)
        # 在该节点重新创建 task (重新解析审批人)
        instance.current_node_ids = [return_to]
        action = "reject_return_node"
    
    # 4. 更新当前 task: status=rejected, comment
    # 5. 记录 task_log (action, comment, return_to_node_id)
    # 6. 通知相关人员
```

### 5.7 退回发起人后重新提交

```python
async def resubmit_workflow(instance_id, user_id):
    """发起人修改表单后重新提交"""
    # 1. 校验 instance.status=returned, instance.initiator_id=user_id
    # 2. 取消 return_task (status=cancelled)
    # 3. 重新读取表单数据
    # 4. instance.status = running
    # 5. instance.return_task_id = null
    # 6. 调用 advance_instance(instance, "start") 重新走流程
    # 7. 记录 task_log (action=resubmit)
    # 8. 通知新审批人
```

### 5.8 转交任务

```python
async def transfer_task(task_id, user_id, target_user_id, comment):
    # 1. 校验 task.status=pending，assignee_id=user_id
    # 2. 校验节点 can_transfer=true
    # 3. 原 task.status = transferred
    # 4. 创建新 task：assignee_id=target_user_id
    # 5. 记录 task_log (action=transfer, target_user_id)
    # 6. 通知目标用户
```

### 5.9 条件评估

```python
async def evaluate_condition(condition, form_data):
    # 单条件: 取 field 值，应用 op 比较
    # 复合条件: 根据 op (and/or) 组合子条件
```

---

## 6. API 设计

所有接口前缀：`/api/v1/workflow`，通过现有 `AuthPermissionMiddleware` 鉴权。

### 6.1 流程定义管理

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/definitions` | 创建定义 |
| PUT | `/definitions/{id}` | 更新定义（仅 draft） |
| GET | `/definitions/{id}` | 获取定义详情 |
| GET | `/definitions` | 列表查询 |
| DELETE | `/definitions/{id}` | 删除（软删除） |
| POST | `/definitions/{id}/publish` | 发布 |
| POST | `/definitions/{id}/disable` | 禁用 |
| POST | `/definitions/{id}/copy` | 复制 |
| GET | `/definitions/schema` | 返回 Pydantic 生成的 JSON Schema（前端设计器校验用） |

### 6.2 流程实例管理

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | `/instances` | 发起流程 |
| GET | `/instances/{id}` | 获取详情（含任务、日志、时间线） |
| GET | `/instances/my-initiated` | 我发起的 |
| GET | `/instances/by-form-data/{form_data_id}` | 按表单数据查 |
| POST | `/instances/{id}/terminate` | 发起人终止 |
| POST | `/instances/{id}/resubmit` | 发起人重新提交（退回后） |

### 6.3 任务管理

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/tasks/pending` | 我的待办（含审批任务+退回任务） |
| GET | `/tasks/completed` | 我的已办 |
| GET | `/tasks/by-instance/{instance_id}` | 按实例查任务 |
| POST | `/tasks/{id}/approve` | 同意 |
| POST | `/tasks/{id}/reject` | 驳回（含 return_to 参数） |
| POST | `/tasks/{id}/transfer` | 转交 |

**驳回接口请求体**：
```json
{
  "comment": "金额不对，请修改",
  "return_to": "node_manager"     // "terminate" | "initiator" | "<node_id>"
}
```

### 6.4 抄送

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/cc/my` | 我的抄送 |
| POST | `/cc/{id}/read` | 标记已读 |

### 6.5 辅助接口

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | `/instances/{id}/timeline` | 获取审批时间线 |
| GET | `/instances/{id}/diagram` | 获取流程图数据（高亮当前节点） |
| GET | `/instances/{id}/return-history` | 获取可退回的节点列表 |

---

## 7. 与现有模块的集成

### 7.1 与 form_data_manager 集成

**集成点**：
- `form_meta` 表新增字段：`workflow_definition_id` (String(21))
- 表单提交时若绑定了流程，自动创建流程实例
- 表单列表展示审批状态字段
- 表单详情展示审批进度时间线

**数据流**：
```
用户提交表单数据
    ↓
form_data_manager 保存数据
    ↓
检测 form_meta.workflow_definition_id 是否存在
    ↓
存在则调 WorkflowEngine.start_workflow(...)
    ↓
返回表单数据 ID + 流程实例 ID
```

### 7.2 与 RBAC/用户体系集成

复用现有表：
- `core_user`: `manager_id` (直属主管)、`dept_id`
- `core_department`: `lead_id` (部门负责人)、`parent_id`、`path`
- `core_role` + `core_user_role`: 角色相关审批人

### 7.3 与通知系统集成

**完全复用现有 `NotifyService`**，无需新增基础设施：

```python
await NotifyService.send(
    db=db,
    recipient_ids=[user_id],
    title="您有新的待办：${instance.title}",
    content="...",
    channels=definition.notify_channels or ["site"],
    msg_type="workflow",
    link_type="workflow_instance",
    link_id=instance.id,
    context={"instance.title": "...", "user.name": "..."},
)
```

| 触发场景 | 通知对象 | 通知内容模板 |
|---------|---------|-------------|
| 任务创建 | 审批人 | "您有一个新的待办：${instance.title}" |
| 任务被处理 | 发起人 | "您的流程 ${instance.title} 已被 ${user.name} ${action}" |
| 抄送 | 被抄送人 | "您被抄送了一个流程：${instance.title}" |
| 流程完成 | 发起人 | "您的流程 ${instance.title} 已完成" |
| 流程终止 | 发起人 | "您的流程 ${instance.title} 已终止" |
| 退回发起人 | 发起人 | "您的流程 ${instance.title} 被退回，请修改后重新提交" |

---

## 8. 代码组织结构

### 8.1 后端

```
backend/workflow/
├── __init__.py
├── router.py                    # 聚合子路由
│
├── definition/                  # 流程定义模块
│   ├── __init__.py
│   ├── model.py                 # WorkflowDefinition ORM
│   ├── schema.py                # Pydantic schemas (同时用于校验和生成 JSON Schema)
│   ├── service.py               # CRUD + 发布/禁用
│   └── api.py
│
├── instance/                    # 流程实例模块
│   ├── __init__.py
│   ├── model.py                 # WorkflowInstance ORM
│   ├── schema.py
│   ├── service.py
│   └── api.py
│
├── task/                        # 任务模块
│   ├── __init__.py
│   ├── model.py                 # WorkflowTask + WorkflowTaskLog + WorkflowCopyTo
│   ├── schema.py
│   ├── service.py
│   └── api.py
│
├── engine/                      # 流程引擎核心
│   ├── __init__.py
│   ├── core.py                  # WorkflowEngine
│   ├── node_handler.py          # 节点处理器
│   ├── assignee_resolver.py     # 审批人解析
│   ├── condition_evaluator.py   # 条件评估器
│   └── constants.py             # 枚举常量
│
└── utils/
    ├── __init__.py
    ├── timeline.py              # 时间线构建
    └── title_generator.py       # 动态标题生成
```

在 `backend/main.py` 中注册：
```python
from workflow.router import router as workflow_router
app.include_router(workflow_router, prefix="/api/v1/workflow", dependencies=[Depends(oauth2_scheme)])
```

### 8.2 前端

```
web/apps/web-ele/src/views/online-dev/
└── workflow/
    ├── designer/                    # 流程设计器
    │   ├── index.vue                # 设计器主页面
    │   ├── components/
    │   │   ├── FlowCanvas.vue       # 流程画布
    │   │   ├── StartNode.vue        # 发起人节点
    │   │   ├── ApprovalNode.vue     # 审批人节点
    │   │   ├── CcNode.vue           # 抄送人节点
    │   │   ├── ConditionBranch.vue  # 条件分支
    │   │   ├── EndNode.vue          # 结束节点
    │   │   ├── AddNodeButton.vue    # ⊕ 添加节点按钮
    │   │   └── ConfigPanel.vue      # 右侧配置面板
    │   └── composables/
    │       ├── useFlowGraph.ts      # 流程图数据管理
    │       └── useNodeConfig.ts     # 节点配置逻辑
    │
    ├── list/                        # 审批列表页
    │   ├── index.vue                # 4 个 tab 的主页面
    │   └── components/
    │       ├── MyInitiated.vue      # 我发起的
    │       ├── Pending.vue          # 待我处理
    │       ├── Completed.vue        # 我已处理
    │       ├── CcToMe.vue           # 抄送我的
    │       └── ApprovalCard.vue     # 列表项卡片
    │
    ├── detail/                      # 审批详情页
    │   ├── index.vue
    │   └── components/
    │       ├── FormPreview.vue      # 表单数据（复用 form-render）
    │       ├── FlowTimeline.vue     # 流程进度时间线
    │       ├── FlowRenderer.vue     # 流程缩略图（只读版）
    │       └── ActionBar.vue        # 操作按钮
    │
    └── components/                  # 共享组件
        ├── ApprovalDialog.vue       # 同意弹窗
        ├── RejectDialog.vue         # 驳回弹窗（含退回到选择）
        ├── TransferDialog.vue       # 转交弹窗
        └── NodeConfigDrawer.vue     # 节点配置抽屉（设计器用）
```

前端路由：
```
/workflow/designer/:id        流程设计器
/workflow/list                审批列表（4 个 tab）
/workflow/detail/:id          审批详情
```

---

## 9. 前端详细设计

### 9.1 流程设计器（类钉钉）

#### 整体布局

```
┌─────────────────────────────────────────────────────────┐
│ [保存草稿]  [发布]                                        │ ← 顶部操作栏
├────────────────────────────────┬────────────────────────┤
│                                │                        │
│     流程画布（左侧 60%）         │   配置面板（右侧 40%）   │
│                                │   （点击节点时展开）      │
│   [发起人]  所有人可发起         │                        │
│        │                       │   节点名称: [____]      │
│        ⊕                       │   审批人类型: [下拉 ▼]   │
│        │                       │   多人审批: ( )或签      │
│   ┌──────────┐                 │              ( )会签     │
│   │ 审批人   │                 │              ( )依次     │
│   │ 直属主管 │ ← 点击 →         │   可转交: [开关]         │
│   └──────────┘                 │                        │
│        ⊕                       │                        │
│       ╱ ╲                      │                        │
│   条件1   条件2                 │                        │
│     ↓       ↓                  │                        │
│   审批A   审批B                  │                        │
│     ╲     ╱                    │                        │
│        ⊕                       │                        │
│        │                       │                        │
│   [抄送人]  HR                  │                        │
│        │                       │                        │
│     [结束]                      │                        │
│                                │                        │
└────────────────────────────────┴────────────────────────┘
```

#### 核心交互

- **添加节点**：点击 ⊕ 弹出菜单（审批人 / 抄送人 / 条件分支）
- **配置节点**：点击节点 → 右侧抽屉打开配置面板
- **删除节点**：配置面板里有删除按钮，或 hover 节点时显示 ×
- **条件分支**：点击"条件"卡片 → 配置条件表达式
- **拖拽排序**：Phase 1 不做，后续可加

#### 数据模型（前端）

```typescript
// 与后端 definition_json 完全一致
interface WorkflowDefinition {
  name: string
  form_id: string
  notify_channels: string[]
  nodes: Record<string, NodeConfig>
  edges: EdgeConfig[]
}

type NodeConfig = StartNode | ApprovalNode | CcNode | ConditionNode | EndNode

interface ApprovalNode {
  id: string
  type: 'approval'
  name: string
  assignee_type: 'user' | 'role' | 'manager' | 'multi_level_manager' | 
                 'department_head' | 'form_field' | 'initiator' | 'optional'
  assignee_value: any
  sign_type: 'or' | 'and' | 'sequential'
  can_transfer: boolean
  can_add_sign: boolean
}
```

#### 校验策略

- 使用后端 `GET /definitions/schema` 返回的 JSON Schema 做前端实时校验
- 设计器底部显示实时校验状态（错误节点红框高亮）
- 发布前强制校验：必须有 start/end，图连通，条件分支必须有 default

### 9.2 审批列表页

#### 布局

```
┌─────────────────────────────────────────────────────────┐
│ 审批中心                                                 │
├─────────────────────────────────────────────────────────┤
│  [我发起的] [待我处理] [我已处理] [抄送我的]               │
├─────────────────────────────────────────────────────────┤
│  搜索: [________]  状态: [全部 ▼]  时间: [日期范围]       │
├─────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────┐   │
│  │ 张三的请假申请                          [审批中]   │   │
│  │ 发起人: 张三  |  当前节点: 部门经理审批            │   │
│  │ 发起时间: 2026-07-05 10:30                       │   │
│  └─────────────────────────────────────────────────┘   │
│  ┌─────────────────────────────────────────────────┐   │
│  │ 李四的报销申请                          [已驳回]   │   │
│  │ 发起人: 李四  |  驳回原因: 发票不全               │   │
│  │ 发起时间: 2026-07-04 15:20                       │   │
│  └─────────────────────────────────────────────────┘   │
│                                                        │
│  [分页]                                                 │
└─────────────────────────────────────────────────────────┘
```

#### 4 个 Tab

| Tab | API | 排序 |
|-----|-----|------|
| 我发起的 | GET /instances/my-initiated | initiated_at DESC |
| 待我处理 | GET /tasks/pending | created_at DESC |
| 我已处理 | GET /tasks/completed | completed_at DESC |
| 抄送我的 | GET /cc/my | created_at DESC |

### 9.3 审批详情页

#### 三栏布局

```
┌─────────────────────────────────────────────────────────┐
│  ← 返回列表           张三的请假申请                      │
├──────────────┬──────────────────────┬───────────────────┤
│              │                      │                   │
│ 流程缩略图    │   表单数据            │  审批时间线        │
│ (只读版)     │   (复用 form-render)  │                   │
│              │                      │  ● 张三 发起       │
│ ┌──────────┐ │  请假类型: 年假       │    2026-07-05      │
│ │[发起人]  │ │  开始日期: 2026-07-10 │    10:30           │
│ │   ↓      │ │  结束日期: 2026-07-12 │                   │
│ │[主管审批]│ │  天数: 3              │  ○ 主管审批        │
│ │   ↓      │ │  事由: 家庭旅行        │    等待处理中...    │
│ │[抄送HR]  │ │                      │                   │
│ │   ↓      │ │                      │  ○ 结束            │
│ │[结束]    │ │                      │                   │
│ └──────────┘ │                      │                   │
│              │                      │                   │
└──────────────┴──────────────────────┴───────────────────┘
                            [同意]  [驳回]  [转交]  ← 底部操作栏
```

**当前用户角色决定显示哪些按钮**：
- 当前是审批人：显示 同意/驳回/转交
- 当前是发起人：显示 撤回（如允许）/ 修改重提（如已退回）
- 其他人：不显示操作按钮

### 9.4 审批弹窗

#### 同意弹窗

```
┌──────────────────────────────────┐
│ 同意审批                          │
├──────────────────────────────────┤
│ 审批意见 (可选):                   │
│ ┌────────────────────────────┐  │
│ │                            │  │
│ └────────────────────────────┘  │
├──────────────────────────────────┤
│              [取消]  [确认同意]    │
└──────────────────────────────────┘
```

#### 驳回弹窗（核心）

```
┌──────────────────────────────────┐
│ 驳回流程                          │
├──────────────────────────────────┤
│ 驳回去向:                         │
│  ( ) 终止流程                     │
│  ( ) 退回发起人                    │
│  (●) 退回至指定节点                │
│      [主管审批            ▼]       │
│       └─ 发起人                   │
│       └─ 部门经理审批              │
│       └─ 主管审批                  │
│       (列出所有已执行的节点)         │
├──────────────────────────────────┤
│ 驳回意见 (必填):                   │
│ ┌────────────────────────────┐  │
│ │ 金额不对，请修改              │  │
│ └────────────────────────────┘  │
├──────────────────────────────────┤
│              [取消]  [确认驳回]    │
└──────────────────────────────────┘
```

"退回至指定节点"的下拉数据来源：`GET /instances/{id}/return-history`，返回当前节点之前已执行的节点列表（去重）。

#### 转交弹窗

```
┌──────────────────────────────────┐
│ 转交审批                          │
├──────────────────────────────────┤
│ 转交给:                           │
│ [请选择用户                ]       │
├──────────────────────────────────┤
│ 转交说明:                         │
│ ┌────────────────────────────┐  │
│ └────────────────────────────┘  │
├──────────────────────────────────┤
│              [取消]  [确认转交]    │
└──────────────────────────────────┘
```

### 9.5 组件复用策略

| 复用来源 | 用途 |
|---------|------|
| `form-render` | 详情页表单数据展示 |
| Element Plus Timeline | 审批时间线 |
| Element Plus Drawer | 节点配置面板 |
| Element Plus Dialog | 审批弹窗 |
| 现有 UserPicker (如有) | 用户选择 |
| 现有 RolePicker (如有) | 角色选择 |

### 9.6 状态管理

Pinia stores:

```typescript
// 设计器状态
useWorkflowDesignerStore
  - definition: WorkflowDefinition
  - selectedNodeId: string | null
  - validationErrors: ValidationError[]
  - isDirty: boolean

// 列表状态
useWorkflowListStore
  - activeTab: 'initiated' | 'pending' | 'completed' | 'cc'
  - filters: { keyword, status, dateRange }
  - pagination: { page, pageSize, total }

// 详情状态
useWorkflowDetailStore
  - instance: WorkflowInstance
  - tasks: WorkflowTask[]
  - logs: WorkflowTaskLog[]
  - timeline: TimelineItem[]
```

---

## 10. 关键场景时序图

### 10.1 发起 + 单级审批

```
用户 → API → start_workflow
                ↓
        [创建 instance]
                ↓
        [advance: start → node_manager]
                ↓
        [resolve: manager → user_B]
                ↓
        [创建 task: assignee=user_B]
                ↓
        [NotifyService: 通知 user_B]
                ↓
user_B → API → approve_task
                ↓
        [task.status=approved]
                ↓
        [节点完成: advance → end]
                ↓
        [instance.status=completed]
                ↓
        [NotifyService: 通知发起人]
```

### 10.2 驳回 - 终止

```
user_B → API → reject_task(return_to="terminate")
                    ↓
            [取消当前节点其他 pending 任务]
                    ↓
            [task.status=rejected]
                    ↓
            [instance.status=terminated]
                    ↓
            [NotifyService: 通知发起人 "流程已终止"]
```

### 10.3 驳回 - 退回指定节点

```
流程路径: start → node_A → node_B(当前) → node_C

user_B → API → reject_task(return_to="node_A")
                    ↓
            [取消 node_B 其他 pending 任务]
                    ↓
            [取消 node_C 已创建的任务]
                    ↓
            [task_B.status=rejected]
                    ↓
            [重新解析 node_A 的审批人]
                    ↓
            [创建 node_A 的新任务]
                    ↓
            [instance.current_node_ids = ["node_A"]]
                    ↓
            [NotifyService: 通知 node_A 的新审批人]
```

### 10.4 驳回 - 退回发起人 + 重新提交

```
流程路径: start → node_A → node_B(当前)

user_B → API → reject_task(return_to="initiator")
                    ↓
            [取消 node_B 其他 pending 任务]
                    ↓
            [instance.status=returned]
                    ↓
            [创建 return_task: assignee=initiator, task_type=return]
                    ↓
            [NotifyService: 通知发起人 "请修改后重新提交"]

... 发起人修改表单 ...

发起人 → API → resubmit_workflow
                    ↓
            [取消 return_task]
                    ↓
            [instance.status=running]
                    ↓
            [advance: start → node_A]
                    ↓
            [重新创建 node_A 的任务]
```

---

## 11. 扩展性考虑

### 11.1 Phase 2 预留

| 特性 | 预留位置 |
|------|---------|
| 加签 | task 表加 `is_added_sign / sign_order` 字段，engine 增加 `add_sign_before / add_sign_after` 方法 |
| 催办 | task 表加 `urge_count / last_urged_at` 字段 |
| 流程版本对比 | definition 表已有 `version` 字段，记录历史版本 JSON |
| 流程模板库 | 提供预置流程模板（请假/报销/出差等） |

### 11.2 Phase 3 预留

| 特性 | 设计 |
|------|------|
| 并行网关 | 新增 `parallel_gateway` 节点，`current_node_ids` 已支持多节点 |
| 子流程 | definition 增加 `sub_definition_id` 字段 |
| 外部回调 | engine 暴露 `on_event` 钩子 |
| 表单字段权限 | 每个节点配置哪些字段可见/可编辑/隐藏 |

### 11.3 性能考虑

- 所有查询走索引（见 3.1~3.5）
- 大量历史数据：instance / task / task_log 按 `sys_create_datetime` 分表（可选）
- 时间线接口：单条 SQL 查 task_log + 缓存

---

## 12. 实施计划

### 12.1 后端（8 天）

| Step | 内容 | 预估 |
|------|------|------|
| 1 | 数据模型（5 张表的 ORM）+ Alembic 迁移脚本 | 0.5 天 |
| 2 | 流程定义模块（CRUD + 发布 + JSON Schema 生成） | 1 天 |
| 3 | 流程引擎核心（WorkflowEngine + 节点处理 + 审批人解析 + 条件评估） | 2 天 |
| 4 | 实例/任务/抄送 API（含退回/重新提交） | 1.5 天 |
| 5 | 与 form_data_manager 集成（表单提交触发流程） | 1 天 |
| 6 | 通知对接（复用 NotifyService） | 0.5 天 |
| 7 | 单元测试 + 集成测试 | 1.5 天 |

### 12.2 前端（19 天）

| Step | 内容 | 预估 |
|------|------|------|
| 1 | 流程设计器（画布 + 节点组件 + ⊕ 按钮） | 4 天 |
| 2 | 节点配置面板（审批人/抄送人/条件分支配置 UI） | 3 天 |
| 3 | 审批列表页（4 个 tab + 列表卡片 + 筛选） | 3 天 |
| 4 | 审批详情页（表单 + 时间线 + 流程图） | 3 天 |
| 5 | 审批弹窗（同意/驳回/转交 + 退回到选择） | 2 天 |
| 6 | 共用组件（FlowRenderer / API 封装 / 状态管理） | 2 天 |
| 7 | 前后端联调 | 2 天 |

### 12.3 总计

| 模块 | 预估 |
|------|------|
| 后端 | 8 天 |
| 前端 | 19 天 |
| 联调 + 测试 | 3 天 |
| **总计** | **30 天** |

---

## 13. 已确认事项汇总

| # | 问题 | 答案 |
|---|------|------|
| 1 | 表单数据存取方式 | 动态表，通过 `FormDataService` 读取 |
| 2 | 通知渠道 | 全部渠道，复用现有 `NotifyService` |
| 3 | 审批人字段 | `manager_id` + `lead_id` 都有，9 种类型全支持 |
| 4 | 驳回策略 | 审批时实时选择：终止 / 退回发起人 / 退回指定节点 |
| 5 | JSON 校验 | Pydantic 为主，自动生成 JSON Schema 给前端 |
| 6 | 前端 UI | 类钉钉审批，完全自研 |
| 7 | 前端范围 | 设计器 + 列表 + 详情 + 弹窗，全部 Phase 1 |
| 8 | 退回发起人行为 | 原实例继续存在，发起人修改表单后重新提交，保留完整历史 |
| 9 | 退回指定节点行为 | 重新解析审批人，确保最新 |
| 10 | 重新提交行为 | 保留审批历史，流程编号不变 |

---

*文档结束*
