const Task = require('../models/Task');
const Project = require('../models/Project');
const asyncHandler = require('../utils/asyncHandler');

exports.getStats = asyncHandler(async (req, res) => {
  const projects = await Project.find({ members: req.user._id }).select('_id');
  const projectIds = projects.map((p) => p._id);

  const byStatus = await Task.aggregate([
    { $match: { project: { $in: projectIds } } },
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const statusCounts = { todo: 0, 'in-progress': 0, done: 0 };
  byStatus.forEach((s) => {
    statusCounts[s._id] = s.count;
  });

  const overdue = await Task.countDocuments({
    project: { $in: projectIds },
    status: { $ne: 'done' },
    dueDate: { $lt: new Date() },
  });

  
  const myOpenTasks = await Task.countDocuments({
    assignee: req.user._id,
    status: { $ne: 'done' },
  });

  res.json({
    totalProjects: projectIds.length,
    totalTasks: statusCounts.todo + statusCounts['in-progress'] + statusCounts.done,
    statusCounts,
    overdue,
    myOpenTasks,
  });
});