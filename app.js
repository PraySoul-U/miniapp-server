const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const mysql = require('mysql2/promise');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 数据库连接配置
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_DATABASE || 'chengyou_tianxia'
};

// 创建数据库连接池
const pool = mysql.createPool(dbConfig);

// 测试数据库连接
pool.getConnection()
  .then(connection => {
    console.log('✅ 数据库连接成功');
    connection.release();
  })
  .catch(err => {
    console.error('❌ 数据库连接失败:', err.message);
  });

// 响应格式化函数
function success(res, data, message = 'success') {
  res.json({
    code: '0000',
    data: data,
    message: message
  });
}

function fail(res, message = 'error') {
  res.json({
    code: '9999',
    data: null,
    message: message
  });
}

// ============================================
// 路由 - 用户相关
// ============================================

// 用户登录
app.post('/api/user/login', async (req, res) => {
  try {
    const { loginName, mobile, loginPassword, verifyCode, loginType, code } = req.body;
    const md5 = require('md5');
    const hashedPassword = md5(loginPassword);

    let sql, params;

    if (loginType == 0) {
      // 账号密码登录
      sql = 'SELECT * FROM user WHERE loginName = ? AND loginPassword = ?';
      params = [loginName, hashedPassword];
    } else {
      // 手机验证码登录
      sql = 'SELECT * FROM user WHERE mobile = ?';
      params = [mobile];
    }

    const [rows] = await pool.query(sql, params);

    if (rows.length > 0) {
      const user = rows[0];
      const token = Math.random().toString(36).substr(2);

      // 更新 token
      await pool.query('UPDATE user SET token = ? WHERE id = ?', [token, user.id]);

      success(res, {
        user: {
          userId: user.userId,
          id: user.id,
          nickName: user.nickName,
          mobile: user.mobile,
          openId: user.openId,
          token: token,
          swx_session: Math.random().toString(36).substr(2)
        }
      }, '登录成功');
    } else {
      fail(res, '账号或密码错误');
    }
  } catch (err) {
    console.error('登录错误:', err);
    fail(res, '登录失败');
  }
});

// 用户注册
app.post('/api/user/register', async (req, res) => {
  try {
    const { loginName, mobile, loginPassword, confirmPassword, nickName } = req.body;
    const md5 = require('md5');
    const hashedPassword = md5(loginPassword);

    // 检查用户名是否已存在
    const [existingUser] = await pool.query('SELECT * FROM user WHERE loginName = ?', [loginName]);
    if (existingUser.length > 0) {
      return fail(res, '用户名已存在');
    }

    // 检查手机号是否已存在
    const [existingMobile] = await pool.query('SELECT * FROM user WHERE mobile = ?', [mobile]);
    if (existingMobile.length > 0) {
      return fail(res, '手机号已被注册');
    }

    const userId = 'U' + Date.now();
    const token = Math.random().toString(36).substr(2);

    await pool.query(
      'INSERT INTO user (userId, loginName, loginPassword, mobile, nickName, token) VALUES (?, ?, ?, ?, ?, ?)',
      [userId, loginName, hashedPassword, mobile, nickName, token]
    );

    success(res, null, '注册成功');
  } catch (err) {
    console.error('注册错误:', err);
    fail(res, '注册失败');
  }
});

// 获取验证码
app.get('/api/user/getVerifyCode', async (req, res) => {
  try {
    const { mobile } = req.query;

    if (!mobile) {
      return fail(res, '请输入手机号');
    }

    // 生成6位验证码
    const code = Math.floor(100000 + Math.random() * 900000).toString();
    const expireTime = new Date(Date.now() + 5 * 60 * 1000); // 5分钟后过期

    // 保存验证码
    await pool.query(
      'INSERT INTO verify_code (mobile, code, expireTime) VALUES (?, ?, ?)',
      [mobile, code, expireTime]
    );

    console.log(`验证码已发送到 ${mobile}: ${code}`);

    success(res, code, '验证码发送成功');
  } catch (err) {
    console.error('获取验证码错误:', err);
    fail(res, '获取验证码失败');
  }
});

// ============================================
// 路由 - 分类相关
// ============================================

// 获取分类列表
app.get('/api/category/getCategoryList', async (req, res) => {
  try {
    // 获取所有一级分类
    const [categories] = await pool.query('SELECT * FROM category WHERE status = 1 ORDER BY sort ASC');

    // 为每个一级分类获取对应的二级分类
    for (let category of categories) {
      const [children] = await pool.query(
        'SELECT * FROM category_detail WHERE firstId = ? AND status = 1 ORDER BY sort ASC',
        [category.firstId]
      );
      category.children = children;
    }

    success(res, categories);
  } catch (err) {
    console.error('获取分类列表错误:', err);
    fail(res, '获取分类列表失败');
  }
});

// ============================================
// 路由 - 商品相关
// ============================================

// 获取商品列表（按类型）
app.get('/api/goods/getGoodsListByType', async (req, res) => {
  try {
    const { type } = req.query;

    let sql = 'SELECT * FROM goods WHERE status = 1';
    let params = [];

    if (type == 0) {
      // 热门景点
      sql += ' ORDER BY sales DESC';
    } else if (type == 1) {
      // 特惠套餐
      sql += ' ORDER BY (goodsCost - goodsPrice) DESC';
    } else if (type == 2) {
      // 精选路线
      sql += ' ORDER BY sales DESC';
    } else {
      sql += ' ORDER BY createTime DESC';
    }

    const [goods] = await pool.query(sql, params);
    success(res, goods);
  } catch (err) {
    console.error('获取商品列表错误:', err);
    fail(res, '获取商品列表失败');
  }
});

// 获取商品列表（通用）
app.get('/api/goods/getGoodsList', async (req, res) => {
  try {
    const { firstId, secondId, type } = req.query;

    let sql = 'SELECT * FROM goods WHERE status = 1';
    let params = [];

    if (type == 0) {
      // 热门景点
      sql += ' ORDER BY sales DESC LIMIT 6';
    } else if (type == 1) {
      // 特惠套餐
      sql += ' ORDER BY (goodsCost - goodsPrice) DESC LIMIT 6';
    } else if (type == 2) {
      // 精选路线
      sql += ' ORDER BY sales DESC LIMIT 6';
    } else {
      // 按分类查询
      if (firstId) {
        sql += ' AND firstId = ?';
        params.push(firstId);
      }
      if (secondId) {
        sql += ' AND secondId = ?';
        params.push(secondId);
      }
      sql += ' ORDER BY createTime DESC';
    }

    const [goods] = await pool.query(sql, params);
    success(res, goods);
  } catch (err) {
    console.error('获取商品列表错误:', err);
    fail(res, '获取商品列表失败');
  }
});

// 搜索商品
app.get('/api/goods/search', async (req, res) => {
  try {
    const { keyword } = req.query;

    if (!keyword) {
      return fail(res, '请输入搜索关键词');
    }

    const sql = 'SELECT * FROM goods WHERE goodsName LIKE ? AND status = 1 ORDER BY sales DESC';
    const [goods] = await pool.query(sql, [`%${keyword}%`]);

    success(res, goods);
  } catch (err) {
    console.error('搜索商品错误:', err);
    fail(res, '搜索失败');
  }
});

// 获取商品详情
app.get('/api/goods/getGoodsDetail', async (req, res) => {
  try {
    const { id } = req.query;

    if (!id) {
      return fail(res, '商品ID不能为空');
    }

    const [goods] = await pool.query('SELECT * FROM goods WHERE id = ?', [id]);

    if (goods.length > 0) {
      success(res, goods[0]);
    } else {
      fail(res, '商品不存在');
    }
  } catch (err) {
    console.error('获取商品详情错误:', err);
    fail(res, '获取商品详情失败');
  }
});

// ============================================
// 路由 - 购物车相关
// ============================================

// 获取购物车
app.get('/api/cart/getCart', async (req, res) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return fail(res, '请先登录');
    }

    const sql = `
      SELECT c.*, g.goodsName, g.listPic, g.goodsPrice
      FROM shopping_cart c
      LEFT JOIN goods g ON c.goodsId = g.goodsId
      WHERE c.userId = ?
    `;
    const [cart] = await pool.query(sql, [userId]);

    success(res, cart);
  } catch (err) {
    console.error('获取购物车错误:', err);
    fail(res, '获取购物车失败');
  }
});

// 添加到购物车
app.post('/api/cart/addToCart', async (req, res) => {
  try {
    const { userId, goodsId, num } = req.body;

    if (!userId || !goodsId) {
      return fail(res, '参数不完整');
    }

    // 检查是否已在购物车中
    const [existing] = await pool.query(
      'SELECT * FROM shopping_cart WHERE userId = ? AND goodsId = ?',
      [userId, goodsId]
    );

    if (existing.length > 0) {
      // 更新数量
      await pool.query(
        'UPDATE shopping_cart SET num = num + ? WHERE userId = ? AND goodsId = ?',
        [num, userId, goodsId]
      );
    } else {
      // 新增
      await pool.query(
        'INSERT INTO shopping_cart (userId, goodsId, num) VALUES (?, ?, ?)',
        [userId, goodsId, num || 1]
      );
    }

    success(res, null, '添加成功');
  } catch (err) {
    console.error('添加到购物车错误:', err);
    fail(res, '添加失败');
  }
});

// ============================================
// 路由 - 订单相关
// ============================================

// 获取订单列表
app.get('/api/order/getOrderList', async (req, res) => {
  try {
    const { userId, status } = req.query;

    let sql = 'SELECT * FROM orders WHERE userId = ?';
    let params = [userId];

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    sql += ' ORDER BY createTime DESC';
    const [orders] = await pool.query(sql, params);

    success(res, orders);
  } catch (err) {
    console.error('获取订单列表错误:', err);
    fail(res, '获取订单列表失败');
  }
});

// 创建订单
app.post('/api/order/createOrder', async (req, res) => {
  try {
    const { userId, goodsId, num, addressId } = req.body;

    // 获取商品信息
    const [goods] = await pool.query('SELECT * FROM goods WHERE goodsId = ?', [goodsId]);
    if (goods.length === 0) {
      return fail(res, '商品不存在');
    }

    const good = goods[0];
    const payAmount = good.goodsPrice * num;
    const orderId = 'ORD' + Date.now();

    await pool.query(
      'INSERT INTO orders (orderId, userId, goodsId, goodsName, listPic, goodsPrice, num, payAmount, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [orderId, userId, goodsId, good.goodsName, good.listPic, good.goodsPrice, num, payAmount, 1]
    );

    success(res, { orderId, payAmount }, '订单创建成功');
  } catch (err) {
    console.error('创建订单错误:', err);
    fail(res, '创建订单失败');
  }
});

// 删除订单
app.post('/api/order/deleteOrder', async (req, res) => {
  try {
    const { id, status } = req.body;

    await pool.query('DELETE FROM orders WHERE id = ?', [id]);
    success(res, null, '删除成功');
  } catch (err) {
    console.error('删除订单错误:', err);
    fail(res, '删除失败');
  }
});

// ============================================
// 路由 - 地址相关
// ============================================

// 获取地址列表
app.get('/api/address/getAddressList', async (req, res) => {
  try {
    const { userId } = req.query;

    const [addresses] = await pool.query(
      'SELECT * FROM address WHERE userId = ? ORDER BY isDefault DESC',
      [userId]
    );

    success(res, addresses);
  } catch (err) {
    console.error('获取地址列表错误:', err);
    fail(res, '获取地址列表失败');
  }
});

// 添加地址
app.post('/api/address/addAddress', async (req, res) => {
  try {
    const { userId, personName, sex, contactNumber, city, address, houseNumber } = req.body;

    await pool.query(
      'INSERT INTO address (userId, personName, sex, contactNumber, city, address, houseNumber) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [userId, personName, sex, contactNumber, city, address, houseNumber]
    );

    success(res, null, '添加成功');
  } catch (err) {
    console.error('添加地址错误:', err);
    fail(res, '添加失败');
  }
});

// 更新地址
app.post('/api/address/updateAddress', async (req, res) => {
  try {
    const { id, personName, sex, contactNumber, city, address, houseNumber } = req.body;

    await pool.query(
      'UPDATE address SET personName = ?, sex = ?, contactNumber = ?, city = ?, address = ?, houseNumber = ? WHERE id = ?',
      [personName, sex, contactNumber, city, address, houseNumber, id]
    );

    success(res, null, '更新成功');
  } catch (err) {
    console.error('更新地址错误:', err);
    fail(res, '更新失败');
  }
});

// 启动服务器
app.listen(PORT, () => {
  console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
  console.log(`📡 API 地址: http://localhost:${PORT}/api`);
});

module.exports = app;
