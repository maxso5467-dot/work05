const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../models/User');

// 生成 Token
const generateToken = (userId) => {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// 返回用户信息（不含密码）
const formatUser = (user) => ({
  id: user._id,
  username: user.username,
  email: user.email,
  avatar: user.avatar,
  createdAt: user.createdAt,
});

// POST /api/users/register  用户注册
exports.register = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        code: 1,
        message: errors.array().map((e) => e.msg).join('；'),
        data: null,
      });
    }

    const { username, email, password } = req.body;

    const existingUser = await User.findOne({
      $or: [{ username }, { email }],
    });

    if (existingUser) {
      const field = existingUser.username === username ? '用户名' : '邮箱';
      return res.status(400).json({ code: 1, message: `${field}已被占用`, data: null });
    }

    const user = await User.create({ username, email, password });
    const token = generateToken(user._id);

    res.status(201).json({
      code: 0,
      message: '注册成功',
      data: { token, user: formatUser(user) },
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ code: 1, message: '用户名或邮箱已存在', data: null });
    }
    next(error);
  }
};

// POST /api/users/login  用户登录
exports.login = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        code: 1,
        message: errors.array().map((e) => e.msg).join('；'),
        data: null,
      });
    }

    const { username, password } = req.body;

    const user = await User.findOne({ username }).select('+password');

    if (!user || !(await user.comparePassword(password))) {
      return res.status(400).json({ code: 1, message: '用户名或密码错误', data: null });
    }

    const token = generateToken(user._id);

    res.json({
      code: 0,
      message: '登录成功',
      data: { token, user: formatUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/users/profile  获取当前用户信息
exports.getProfile = async (req, res, next) => {
  try {
    res.json({ code: 0, message: '获取用户信息成功', data: formatUser(req.user) });
  } catch (error) {
    next(error);
  }
};

// PUT /api/users/password  修改密码
exports.changePassword = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        code: 1,
        message: errors.array().map((e) => e.msg).join('；'),
        data: null,
      });
    }

    const { oldPassword, newPassword } = req.body;

    const user = await User.findById(req.userId).select('+password');

    if (!(await user.comparePassword(oldPassword))) {
      return res.status(400).json({ code: 1, message: '旧密码错误', data: null });
    }

    user.password = newPassword;
    await user.save();

    res.json({ code: 0, message: '密码修改成功', data: null });
  } catch (error) {
    next(error);
  }
};
