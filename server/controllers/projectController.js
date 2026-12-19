const Project = require('../models/Project');
const Task = require('../models/Task');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { getProjectForMember, isOwner } = require('../services/projectService');

exports.createProject = asyncHandler(async (req, res) => {
  const { name, description } = req.body;
  const project = await Project.create({
    name,
    description,
    owner: req.user._id,
    members: [req.user._id],
  });
  res.status(201).json({ project });
});

exports.getProjects = asyncHandler(async (req, res) => {
  const projects = await Project.find({ members: req.user._id })
    .populate('owner', 'name email')
    .sort('-createdAt');
  res.json({ count: projects.length, projects });
});

exports.getProject = asyncHandler(async (req, res) => {
  const project = await getProjectForMember(req.params.id, req.user);
  await project.populate([
    { path: 'owner', select: 'name email' },
    { path: 'members', select: 'name email role' },
  ]);
  res.json({ project });
});

exports.updateProject = asyncHandler(async (req, res) => {
  const project = await getProjectForMember(req.params.id, req.user);
  if (!isOwner(project, req.user)) {
    throw new ApiError(403, 'Only the project owner can edit it');
  }

  const { name, description } = req.body;
  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  await project.save();

  res.json({ project });
});

exports.deleteProject = asyncHandler(async (req, res) => {
  const project = await getProjectForMember(req.params.id, req.user);
  if (!isOwner(project, req.user)) {
    throw new ApiError(403, 'Only the project owner can delete it');
  }

  await Task.deleteMany({ project: project._id }); // no orphan tasks
  await project.deleteOne();

  res.json({ message: 'Project and its tasks deleted' });
});

exports.addMember = asyncHandler(async (req, res) => {
  const project = await getProjectForMember(req.params.id, req.user);
  if (!isOwner(project, req.user)) {
    throw new ApiError(403, 'Only the project owner can add members');
  }

  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (!user) throw new ApiError(404, 'No user with that email');

  if (project.members.some((m) => m.equals(user._id))) {
    throw new ApiError(409, 'User is already a member');
  }

  project.members.push(user._id);
  await project.save();

  res.json({ message: `${user.name} added to project` });
});