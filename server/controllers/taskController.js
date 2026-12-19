const Task = require('../models/Task');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getProjectForMember, isOwner } = require('../services/projectService');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const assertAssigneeIsMember = (project, assigneeId) => {
  if (assigneeId && !project.members.some((m) => m.equals(assigneeId))) {
    throw new ApiError(400, 'Assignee must be a member of the project');
  }
};

exports.createTask = asyncHandler(async (req, res) => {
  const { title, description, project: projectId, assignee, priority, dueDate } = req.body;

  const project = await getProjectForMember(projectId, req.user);
  if (!isOwner(project, req.user)) {
    throw new ApiError(403, 'Only the project owner can create tasks');
  }
  assertAssigneeIsMember(project, assignee);

  const task = await Task.create({
    title, description, project: project._id,
    assignee: assignee || null, priority, dueDate,
    createdBy: req.user._id,
  });
  res.status(201).json({ task });
});

exports.getTasks = asyncHandler(async (req, res) => {
  const { project: projectId, status, priority, assignee, search } = req.query;
  await getProjectForMember(projectId, req.user);

  const filter = { project: projectId };
  if (status) filter.status = status;
  if (priority) filter.priority = priority;
  if (assignee) filter.assignee = assignee;
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

  const tasks = await Task.find(filter)
    .populate('assignee', 'name email')
    .sort('-createdAt');
  res.json({ count: tasks.length, tasks });
});

exports.getMyTasks = asyncHandler(async (req, res) => {
  const tasks = await Task.find({ assignee: req.user._id })
    .populate('project', 'name')
    .sort('dueDate');
  res.json({ count: tasks.length, tasks });
});

exports.updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const project = await getProjectForMember(task.project, req.user);

  if (isOwner(project, req.user)) {
    const allowed = ['title', 'description', 'assignee', 'status', 'priority', 'dueDate'];
    if (req.body.assignee) assertAssigneeIsMember(project, req.body.assignee);
    allowed.forEach((f) => {
      if (req.body[f] !== undefined) task[f] = req.body[f];
    });
  } else if (task.assignee && task.assignee.equals(req.user._id)) {
    if (req.body.status === undefined) {
      throw new ApiError(400, 'Assignees can only update the status');
    }
    task.status = req.body.status;
  } else {
    throw new ApiError(403, 'You cannot edit this task');
  }

  await task.save();
  res.json({ task });
});

exports.deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');

  const project = await getProjectForMember(task.project, req.user);
  if (!isOwner(project, req.user)) {
    throw new ApiError(403, 'Only the project owner can delete tasks');
  }

  await task.deleteOne();
  res.json({ message: 'Task deleted' });
});