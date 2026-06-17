const express = require('express');
const { body } = require('express-validator');
const taskController = require('../controllers/taskController');
const auth = require('../middleware/auth');

const router = express.Router();

// 所有任务路由需要登录
router.use(auth);

// POST /api/tasks
router.post(
  '/',
  [
    body('title').trim().notEmpty().withMessage('任务标题不能为空')
      .isLength({ max: 100 }).withMessage('任务标题最多100个字符'),
    body('priority').optional().isIn(['high', 'medium', 'low']).withMessage('优先级不合法'),
    body('status').optional().isIn(['pending', 'done']).withMessage('状态不合法'),
  ],
  taskController.create
);

// GET /api/tasks/stats（放在 /:id 之前）
router.get('/stats', taskController.stats);

// PATCH /api/tasks/batch（放在 /:id 之前）
router.patch('/batch', taskController.batch);

// GET /api/tasks
router.get('/', taskController.list);

// GET /api/tasks/:id
router.get('/:id', taskController.getOne);

// PUT /api/tasks/:id
router.put(
  '/:id',
  [
    body('title').optional().trim().notEmpty().withMessage('任务标题不能为空'),
    body('priority').optional().isIn(['high', 'medium', 'low']).withMessage('优先级不合法'),
    body('status').optional().isIn(['pending', 'done']).withMessage('状态不合法'),
  ],
  taskController.update
);

// DELETE /api/tasks/:id
router.delete('/:id', taskController.remove);

module.exports = router;
