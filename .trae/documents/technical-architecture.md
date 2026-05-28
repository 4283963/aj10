## 1. 架构设计

```mermaid
flowchart TD
    subgraph "客户端"
        FE["React 前端"]
        THREE["Three.js 3D 渲染"]
        PHYSICS["物理化学计算引擎"]
        WS_C["WebSocket 客户端"]
    end
    
    subgraph "服务端"
        WS_S["WebSocket 服务"]
        SYNC["同步控制模块"]
        MATERIAL["耗材扣减模块"]
        AUTH["认证模块"]
    end
    
    subgraph "数据层"
        REDIS["Redis 实时状态"]
        DB["PostgreSQL 持久化"]
    end
    
    FE --> THREE
    FE --> PHYSICS
    FE --> WS_C
    WS_C <--> WS_S
    WS_S --> SYNC
    SYNC --> MATERIAL
    SYNC --> REDIS
    AUTH --> DB
    MATERIAL --> DB
```

## 2. 技术描述

- **前端**: React@18 + TypeScript + Vite
- **3D引擎**: Three.js + @react-three/fiber + @react-three/drei + @react-three/postprocessing
- **状态管理**: Zustand (轻量级，支持中间件同步)
- **样式**: TailwindCSS@3 + Framer Motion 动画
- **实时通信**: Socket.io (WebSocket)
- **后端**: Node.js + Express@4 + TypeScript
- **数据库**: PostgreSQL + Prisma ORM
- **缓存**: Redis (实时状态存储)
- **物理化学计算**: 前端实时计算引擎 + 后端校验

## 3. 路由定义

| 路由 | 用途 |
|-------|---------|
| /login | 登录页面 |
| /teacher/dashboard | 教师主控台 |
| /teacher/monitor | 实时监控面板 |
| /teacher/materials | 耗材管理 |
| /student/lobby | 学生实验大厅 |
| /student/lab/chemistry | 3D化学实验台 |
| /student/lab/physics | 3D物理实验台 |

## 4. API 定义

### 4.1 WebSocket 事件

```typescript
// 实验步骤同步
interface LabStepSync {
  studentId: string;
  labId: string;
  action: 'add_solution' | 'connect_circuit' | 'heat' | 'switch';
  payload: Record<string, any>;
  timestamp: number;
}

// 耗材扣减
interface MaterialConsume {
  studentId: string;
  materialId: string;
  amount: number;
  labId: string;
}

// 教师广播
interface TeacherBroadcast {
  type: 'pause' | 'resume' | 'reset' | 'highlight';
  targetStudentIds?: string[];
  payload: Record<string, any>;
}
```

### 4.2 REST API

```typescript
// 班级管理
POST /api/class/create
GET  /api/class/:id/students

// 耗材管理
GET    /api/materials
POST   /api/materials/:id/distribute
GET    /api/materials/consumption/log

// 实验配置
GET  /api/labs/:id/config
POST /api/labs/:id/submit
```

## 5. 服务端架构

```mermaid
flowchart LR
    A["WebSocket 网关"] --> B["同步控制器"]
    C["HTTP 路由"] --> D["认证中间件"]
    D --> E["班级控制器"]
    D --> F["耗材控制器"]
    B --> G["同步服务"]
    E --> H["班级服务"]
    F --> I["耗材服务"]
    G --> J["Redis 缓存"]
    H --> K["Prisma ORM"]
    I --> K
    K --> L["PostgreSQL"]
```

## 6. 数据模型

### 6.1 ER 图

```mermaid
erDiagram
    TEACHER ||--o{ CLASS : "创建"
    CLASS ||--o{ STUDENT : "包含"
    CLASS ||--o{ LAB_SESSION : "进行"
    STUDENT ||--o{ LAB_ACTION : "执行"
    STUDENT ||--o{ MATERIAL_RECORD : "消耗"
    MATERIAL ||--o{ MATERIAL_RECORD : "被消耗"
    LAB_TEMPLATE ||--o{ LAB_SESSION : "实例化"
    LAB_SESSION ||--o{ LAB_ACTION : "记录"
```

### 6.2 DDL

```sql
-- 教师表
CREATE TABLE teachers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 班级表
CREATE TABLE classes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id UUID REFERENCES teachers(id),
  name VARCHAR(50) NOT NULL,
  class_code VARCHAR(8) UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 学生表
CREATE TABLE students (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID REFERENCES classes(id),
  name VARCHAR(50) NOT NULL,
  student_no VARCHAR(20),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 耗材表
CREATE TABLE materials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(50) NOT NULL,
  type VARCHAR(20) NOT NULL, -- 'chemical' | 'circuit'
  unit VARCHAR(20) NOT NULL,
  total_stock DECIMAL(10,2) DEFAULT 0,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 耗材消耗记录
CREATE TABLE material_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID REFERENCES students(id),
  material_id UUID REFERENCES materials(id),
  amount DECIMAL(10,2) NOT NULL,
  lab_session_id UUID REFERENCES lab_sessions(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- 实验模板
CREATE TABLE lab_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  type VARCHAR(20) NOT NULL, -- 'chemistry' | 'physics'
  config JSONB NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 实验会话
CREATE TABLE lab_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  class_id UUID REFERENCES classes(id),
  lab_template_id UUID REFERENCES lab_templates(id),
  status VARCHAR(20) DEFAULT 'pending',
  started_at TIMESTAMP,
  ended_at TIMESTAMP
);

-- 实验操作记录
CREATE TABLE lab_actions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lab_session_id UUID REFERENCES lab_sessions(id),
  student_id UUID REFERENCES students(id),
  action_type VARCHAR(50) NOT NULL,
  payload JSONB NOT NULL,
  timestamp BIGINT NOT NULL
);
```
