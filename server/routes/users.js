const express = require('express');
const { body } = require('express-validator');
const userController = require('../controllers/userController');
const auth = require('../middleware/auth');

const router = express.Router();

// POST /api/users/register
router.post(
  '/register',
  [
    body('username').trim().notEmpty().withMessage('用户名不能为空')
      .isLength({ min: 2, max: 20 }).withMessage('用户名长度2-20个字符'),
    body('email').trim().notEmpty().withMessage('邮箱不能为空')
      .isEmail().withMessage('请输入有效的邮箱地址'),
    body('password').notEmpty().withMessage('密码不能为空')
      .isLength({ min: 6 }).withMessage('密码至少6个字符'),
  ],
  userController.register
);

// POST /api/users/login
router.post(
  '/login',
  [
    body('username').trim().notEmpty().withMessage('请输入用户名'),
    body('password').notEmpty().withMessage('请输入密码'),
  ],
  userController.login
);

// GET /api/users/profile
router.get('/profile', auth, userController.getProfile);

// PUT /api/users/password
router.put(
  '/password',
  auth,
  [
    body('oldPassword').notEmpty().withMessage('请输入旧密码'),
    body('newPassword').isLength({ min: 6 }).withMessage('新密码至少6个字符'),
  ],
  userController.changePassword
);

module.exports = router;
