const { validationResult } = require('express-validator');
const Task = require('../models/Task');

// 排序字段白名单
const ALLOWED_SORT = ['createdAt', 'updatedAt', 'dueDate', 'priority', 'title', 'status'];
const ALLOWED_ORDER = ['asc', 'desc'];

// 转义正则特殊字符，防止 ReDoS
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// 判断是否为无效的 ObjectId
const isInvalidId = (error) =>
  error.name === 'CastError' && error.kind === 'ObjectId';

// POST /api/tasks  创建任务
exports.create = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        code: 1,
        message: errors.array().map((e) => e.msg).join('；'),
        data: null,
      });
    }

    const { title, description, dueDate, priority, status } = req.body;

    const task = await Task.create({
      title,
      description,
      dueDate: dueDate || null,
      priority,
      status,
      user: req.userId,
    });

    res.status(201).json({ code: 0, message: '任务创建成功', data: task });
  } catch (error) {
    next(error);
  }
};

// GET /api/tasks  获取任务列表
exports.list = async (req, res, next) => {
  try {
    const {
      status,
      keyword,
      priority,
      page = 1,
      pageSize = 20,
      sort = 'createdAt',
      order = 'desc',
    } = req.query;

    const filter = { user: req.userId };

    if (status && ['pending', 'done'].includes(status)) {
      filter.status = status;
    }
    if (priority && ['high', 'medium', 'low'].includes(priority)) {
      filter.priority = priority;
    }
    if (keyword && typeof keyword === 'string') {
      filter.title = { $regex: escapeRegex(keyword.trim()), $options: 'i' };
    }

    const pageNum = Math.max(1, parseInt(page, 10));
    const size = Math.min(100, Math.max(1, parseInt(pageSize, 10)));
    const skip = (pageNum - 1) * size;

    const sortField = ALLOWED_SORT.includes(sort) ? sort : 'createdAt';
    const sortOrder = ALLOWED_ORDER.includes(order) ? order : 'desc';
    const sortObj = { [sortField]: sortOrder === 'asc' ? 1 : -1 };

    const [list, total] = await Promise.all([
      Task.find(filter).sort(sortObj).skip(skip).limit(size),
      Task.countDocuments(filter),
    ]);

    res.json({
      code: 0,
      message: '获取任务列表成功',
      data: { list, total, page: pageNum, pageSize: size, totalPages: Math.ceil(total / size) },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/tasks/stats  任务统计
exports.stats = async (req, res, next) => {
  try {
    const userId = req.userId;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [total, done, pending, overdue] = await Promise.all([
      Task.countDocuments({ user: userId }),
      Task.countDocuments({ user: userId, status: 'done' }),
      Task.countDocuments({ user: userId, status: 'pending' }),
      Task.countDocuments({
        user: userId,
        status: 'pending',
        dueDate: { $ne: null, $lt: today },
      }),
    ]);

    res.json({ code: 0, message: '获取统计成功', data: { total, done, pending, overdue } });
  } catch (error) {
    next(error);
  }
};

// GET /api/tasks/:id  获取单个任务
exports.getOne = async (req, res, next) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });

    if (!task) {
      return res.status(404).json({ code: 1, message: '任务不存在', data: null });
    }

    res.json({ code: 0, message: '获取任务成功', data: task });
  } catch (error) {
    if (isInvalidId(error)) {
      return res.status(400).json({ code: 1, message: '无效的任务 ID', data: null });
    }
    next(error);
  }
};

// PUT /api/tasks/:id  更新任务
exports.update = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        code: 1,
        message: errors.array().map((e) => e.msg).join('；'),
        data: null,
      });
    }

    const task = await Task.findOne({ _id: req.params.id, user: req.userId });

    if (!task) {
      return res.status(404).json({ code: 1, message: '任务不存在', data: null });
    }

    const { title, description, dueDate, priority, status } = req.body;
    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (dueDate !== undefined) task.dueDate = dueDate || null;
    if (priority !== undefined) task.priority = priority;
    if (status !== undefined) task.status = status;

    await task.save();

    res.json({ code: 0, message: '任务更新成功', data: task });
  } catch (error) {
    if (isInvalidId(error)) {
      return res.status(400).json({ code: 1, message: '无效的任务 ID', data: null });
    }
    next(error);
  }
};

// DELETE /api/tasks/:id  删除任务
exports.remove = async (req, res, next) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });

    if (!task) {
      return res.status(404).json({ code: 1, message: '任务不存在', data: null });
    }

    res.json({ code: 0, message: '任务已删除', data: null });
  } catch (error) {
    if (isInvalidId(error)) {
      return res.status(400).json({ code: 1, message: '无效的任务 ID', data: null });
    }
    next(error);
  }
};

// PATCH /api/tasks/batch  批量操作
exports.batch = async (req, res, next) => {
  try {
    const { ids, action } = req.body;

    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({ code: 1, message: '请选择至少一个任务', data: null });
    }

    if (!['done', 'delete'].includes(action)) {
      return res.status(400).json({ code: 1, message: '无效的操作类型', data: null });
    }

    if (action === 'done') {
      await Task.updateMany({ _id: { $in: ids }, user: req.userId }, { status: 'done' });
      return res.json({ code: 0, message: `已批量完成 ${ids.length} 个任务`, data: null });
    }

    if (action === 'delete') {
      await Task.deleteMany({ _id: { $in: ids }, user: req.userId });
      return res.json({ code: 0, message: `已批量删除 ${ids.length} 个任务`, data: null });
    }
  } catch (error) {
    next(error);
  }
};
