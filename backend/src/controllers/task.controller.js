const { validationResult } = require("express-validator");
const Task = require("../models/Task.model");

// GET /api/tasks
const getTasks = async (req, res, next) => {
  try {
    const { status, priority, category, search } = req.query;

    const query = { userId: req.user._id };

    if (status) {
      query.status = status;
    }
    if (priority) {
      query.priority = priority;
    }
    if (category) {
      query.category = category;
    }
    if (search) {
      query.title = { $regex: search, $options: "i" };
    }

    const tasks = await Task.find(query).sort({ createdAt: -1 });
    return res.status(200).json({ tasks });
  } catch (err) {
    return next(err);
  }
};

// POST /api/tasks
const createTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { title, description, category, priority, status, dueDate } = req.body;

    const task = await Task.create({
      title,
      description,
      category,
      priority,
      status,
      dueDate: dueDate ? new Date(dueDate) : undefined,
      userId: req.user._id,
    });

    return res.status(201).json({ task });
  } catch (err) {
    return next(err);
  }
};

// Helper to ensure user owns task
const findUserTask = async (id, userId) => {
  const task = await Task.findOne({ _id: id, userId });
  return task;
};

// GET /api/tasks/:id
const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await findUserTask(id, req.user._id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
};

// PUT /api/tasks/:id
const updateTask = async (req, res, next) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { id } = req.params;

    const task = await findUserTask(id, req.user._id);
    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    const { title, description, category, priority, status, dueDate } = req.body;

    if (title !== undefined) task.title = title;
    if (description !== undefined) task.description = description;
    if (category !== undefined) task.category = category;
    if (priority !== undefined) task.priority = priority;
    if (status !== undefined) task.status = status;
    if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : undefined;

    await task.save();

    return res.status(200).json({ task });
  } catch (err) {
    return next(err);
  }
};

// DELETE /api/tasks/:id
const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;
    const task = await findUserTask(id, req.user._id);

    if (!task) {
      return res.status(404).json({ message: "Task not found" });
    }

    await task.deleteOne();

    return res.status(204).send();
  } catch (err) {
    return next(err);
  }
};

// GET /api/tasks/stats
const getTaskStats = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const [statusAgg, priorityAgg, totalAgg] = await Promise.all([
      Task.aggregate([
        { $match: { userId } },
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { userId } },
        { $group: { _id: "$priority", count: { $sum: 1 } } },
      ]),
      Task.aggregate([
        { $match: { userId } },
        { $count: "total" },
      ]),
    ]);

    const status = statusAgg.reduce(
      (acc, item) => ({ ...acc, [item._id]: item.count }),
      {}
    );
    const priority = priorityAgg.reduce(
      (acc, item) => ({ ...acc, [item._id]: item.count }),
      {}
    );
    const total = totalAgg[0]?.total || 0;

    return res.status(200).json({ total, status, priority });
  } catch (err) {
    return next(err);
  }
};

module.exports = {
  getTasks,
  createTask,
  getTaskById,
  updateTask,
  deleteTask,
  getTaskStats,
};


