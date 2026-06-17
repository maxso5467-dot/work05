const jwt = require('jsonwebtoken');
const User = require('../models/User');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.get('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ code: 1, message: '请先登录', data: null });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ code: 1, message: '用户不存在', data: null });
    }

    req.user = user;
    req.userId = user._id;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ code: 1, message: 'Token 无效', data: null });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ code: 1, message: 'Token 已过期，请重新登录', data: null });
    }
    res.status(500).json({ code: 1, message: '服务器内部错误', data: null });
  }
};

module.exports = auth;
