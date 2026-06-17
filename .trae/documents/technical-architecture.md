## 1. 架构设计

```mermaid
graph TB
    subgraph "前端层"
        A["React + Vite + TailwindCSS"]
        A1["Zustand 状态管理"]
        A2["React Router 路由"]
    end
    subgraph "后端层"
        B["Express.js + TypeScript"]
        B1["REST API"]
        B2["业务逻辑层"]
    end
    subgraph "数据层"
        C["SQLite + better-sqlite3"]
    end
    A --> B1
    B1 --> B2
    B2 --> C
```

## 2. 技术说明

- **前端**：React@18 + TailwindCSS@3 + Vite
- **初始化工具**：vite-init（react-express-ts 模板）
- **后端**：Express@4 + TypeScript
- **数据库**：SQLite（better-sqlite3），适合单机小型应用，无需额外数据库服务
- **状态管理**：Zustand
- **图表库**：Recharts（轻量 React 图表库）

## 3. 路由定义

| 路由 | 用途 |
|------|------|
| / | 工作台，今日概览和快捷入口 |
| /id-photo | 证件照订单列表 |
| /id-photo/new | 新建证件照订单 |
| /printing | 照片打印列表 |
| /printing/new | 新建打印任务 |
| /customers | 客户列表（含搜索） |
| /customers/:id | 客户详情（含历史订单） |
| /inventory | 库存管理 |
| /statistics | 月度统计 |

## 4. API 定义

### 4.1 客户相关

```
GET    /api/customers          - 获取客户列表（支持 name/phone 搜索）
GET    /api/customers/:id      - 获取客户详情（含历史订单）
POST   /api/customers          - 新建客户
PUT    /api/customers/:id      - 更新客户信息
```

### 4.2 证件照订单

```
GET    /api/id-photos           - 获取证件照订单列表（支持日期/状态筛选）
GET    /api/id-photos/:id       - 获取证件照订单详情
POST   /api/id-photos           - 新建证件照订单
PUT    /api/id-photos/:id       - 更新证件照订单（标记完成等）
```

### 4.3 照片打印

```
GET    /api/printings           - 获取打印列表（支持日期筛选）
GET    /api/printings/:id       - 获取打印详情
POST   /api/printings           - 新建打印任务（自动扣库存）
PUT    /api/printings/:id       - 更新打印任务（标记完成等）
```

### 4.4 库存管理

```
GET    /api/inventory           - 获取库存列表
POST   /api/inventory/restock   - 入库操作
GET    /api/inventory/alerts     - 获取低库存预警列表
```

### 4.5 统计

```
GET    /api/statistics/monthly  - 获取月度统计（支持月份参数）
GET    /api/statistics/trend    - 获取趋势数据（近6个月）
GET    /api/statistics/ranking  - 获取尺寸排行
```

### 4.6 TypeScript 类型定义

```typescript
interface Customer {
  id: number;
  name: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

type IdPhotoSize = "one_inch" | "two_inch" | "passport";
type BackgroundColor = "red" | "white" | "blue";
type OrderStatus = "pending" | "completed";

interface IdPhotoOrder {
  id: number;
  customer_id: number;
  size: IdPhotoSize;
  background: BackgroundColor;
  price: number;
  status: OrderStatus;
  note: string;
  created_at: string;
  updated_at: string;
}

type PrintSize = "5inch" | "6inch" | "7inch";

interface PrintingOrder {
  id: number;
  customer_id: number;
  size: PrintSize;
  quantity: number;
  price: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
}

interface Inventory {
  id: number;
  size: PrintSize;
  quantity: number;
  alert_threshold: number;
  updated_at: string;
}

interface MonthlyStatistics {
  id_photo_count: number;
  printing_count: number;
  total_revenue: number;
  size_ranking: { size: PrintSize; count: number }[];
}
```

## 5. 数据模型

### 5.1 数据模型定义

```mermaid
erDiagram
    Customer ||--o{ IdPhotoOrder : "has"
    Customer ||--o{ PrintingOrder : "has"

    Customer {
        int id PK
        string name
        string phone
        datetime created_at
        datetime updated_at
    }

    IdPhotoOrder {
        int id PK
        int customer_id FK
        string size
        string background
        real price
        string status
        string note
        datetime created_at
        datetime updated_at
    }

    PrintingOrder {
        int id PK
        int customer_id FK
        string size
        int quantity
        real price
        string status
        datetime created_at
        datetime updated_at
    }

    Inventory {
        int id PK
        string size
        int quantity
        int alert_threshold
        datetime updated_at
    }
```

### 5.2 数据定义语言

```sql
CREATE TABLE customers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT NOT NULL DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE id_photo_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    size TEXT NOT NULL CHECK(size IN ('one_inch', 'two_inch', 'passport')),
    background TEXT NOT NULL CHECK(background IN ('red', 'white', 'blue')),
    price REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'completed')),
    note TEXT DEFAULT '',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE printing_orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL,
    size TEXT NOT NULL CHECK(size IN ('5inch', '6inch', '7inch')),
    quantity INTEGER NOT NULL CHECK(quantity > 0),
    price REAL NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'completed')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE inventory (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    size TEXT NOT NULL UNIQUE CHECK(size IN ('5inch', '6inch', '7inch')),
    quantity INTEGER NOT NULL DEFAULT 0,
    alert_threshold INTEGER NOT NULL DEFAULT 20,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_customers_name ON customers(name);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_id_photo_orders_customer ON id_photo_orders(customer_id);
CREATE INDEX idx_id_photo_orders_created ON id_photo_orders(created_at);
CREATE INDEX idx_printing_orders_customer ON printing_orders(customer_id);
CREATE INDEX idx_printing_orders_created ON printing_orders(created_at);

INSERT INTO inventory (size, quantity, alert_threshold) VALUES ('5inch', 100, 20);
INSERT INTO inventory (size, quantity, alert_threshold) VALUES ('6inch', 100, 20);
INSERT INTO inventory (size, quantity, alert_threshold) VALUES ('7inch', 50, 15);
```
