# 畅游天下小程序后端服务

基于 Node.js + Express + MySQL 的后端服务

## 功能特性

- ✅ 用户登录/注册
- ✅ 分类管理
- ✅ 商品列表/搜索/详情
- ✅ 购物车管理
- ✅ 订单管理
- ✅ 地址管理

## 环境要求

- Node.js >= 14.0
- MySQL >= 5.7
- npm 或 yarn

## 快速开始

### 1. 安装依赖

```bash
cd server
npm install
```

### 2. 配置数据库

编辑 `.env` 文件，修改数据库配置：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_DATABASE=chengyou_tianxia

PORT=3000
```

### 3. 创建数据库

运行根目录下的 `database.sql` 文件：

```bash
mysql -u root -p < database.sql
```

或在 MySQL 客户端中导入 `database.sql` 文件

### 4. 启动服务器

```bash
# 开发模式（自动重启）
npm run dev

# 生产模式
npm start
```

服务器将运行在 `http://localhost:3000`

## API 接口文档

### 用户相关

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/user/login` | POST | 用户登录 |
| `/api/user/register` | POST | 用户注册 |
| `/api/user/getVerifyCode` | GET | 获取验证码 |

### 分类相关

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/category/getCategoryList` | GET | 获取分类列表 |

### 商品相关

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/goods/getGoodsList` | GET | 获取商品列表 |
| `/api/goods/search` | GET | 搜索商品 |
| `/api/goods/getGoodsDetail` | GET | 获取商品详情 |

### 购物车相关

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/cart/getCart` | GET | 获取购物车 |
| `/api/cart/addToCart` | POST | 添加到购物车 |

### 订单相关

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/order/getOrderList` | GET | 获取订单列表 |
| `/api/order/createOrder` | POST | 创建订单 |
| `/api/order/deleteOrder` | POST | 删除订单 |

### 地址相关

| 接口 | 方法 | 说明 |
|------|------|------|
| `/api/address/getAddressList` | GET | 获取地址列表 |
| `/api/address/addAddress` | POST | 添加地址 |
| `/api/address/updateAddress` | POST | 更新地址 |

## 接口说明

### 响应格式

成功：
```json
{
  "code": "0000",
  "data": {},
  "message": "success"
}
```

失败：
```json
{
  "code": "9999",
  "data": null,
  "message": "error message"
}
```

### 示例请求

#### 用户登录

```bash
curl -X POST http://localhost:3000/api/user/login \
  -H "Content-Type: application/json" \
  -d '{
    "loginName": "admin",
    "loginPassword": "123456",
    "loginType": 0
  }'
```

#### 获取商品列表

```bash
curl http://localhost:3000/api/goods/getGoodsList?type=0
```

#### 获取分类列表

```bash
curl http://localhost:3000/api/category/getCategoryList
```

## 项目结构

```
server/
├── app.js              # 主应用文件
├── package.json         # 项目依赖
├── .env               # 环境配置
└── README.md           # 说明文档
```

## 注意事项

1. 确保数据库服务已启动
2. 修改 `.env` 文件中的数据库密码
3. 首次运行需要导入 `database.sql` 创建数据库表
4. 默认测试账号：admin / 123456

## 开发工具推荐

- API 测试：Postman、Insomnia
- 数据库管理：Navicat、phpMyAdmin
- 代码编辑：VS Code

## 故障排除

### 数据库连接失败

检查 `.env` 文件中的数据库配置是否正确：
- 数据库服务是否启动
- 用户名和密码是否正确
- 数据库名称是否存在

### 端口被占用

修改 `.env` 文件中的 `PORT` 为其他端口，或关闭占用端口的程序：

```bash
# macOS/Linux
lsof -ti:3000 | xargs kill -9

# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

## 技术栈

- **后端框架**: Express.js
- **数据库**: MySQL
- **数据库驱动**: mysql2
- **密码加密**: MD5
- **跨域处理**: CORS
