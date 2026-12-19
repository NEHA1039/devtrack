const Project = require('../models/Project');
const ApiError = require('../utils/ApiError');

exports.getProjectForMember = async (id, user) => {
  const project = await Project.findById(id);
  if (!project) throw new ApiError(404, 'Project not found');

  const isMember = project.members.some((m) => m.equals(user._id));
  if (!isMember) throw new ApiError(403, 'You are not a member of this project');

  return project;
};

exports.isOwner = (project, user) => project.owner.equals(user._id);