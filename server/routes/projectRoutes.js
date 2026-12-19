const express = require('express');
const { body, param } = require('express-validator');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const {
  createProject, getProjects, getProject,
  updateProject, deleteProject, addMember,
} = require('../controllers/projectController');

const router = express.Router();

router.use(protect); // every project route needs login

const idRule = param('id').isMongoId().withMessage('Invalid project ID');
const nameRule = body('name').trim().notEmpty().withMessage('Project name is required')
  .isLength({ max: 100 }).withMessage('Name cannot exceed 100 characters');

router.route('/')
  .get(getProjects)
  .post(authorize('admin'), [nameRule], validate, createProject);

router.route('/:id')
  .get([idRule], validate, getProject)
  .put([idRule, body('name').optional().trim().notEmpty()], validate, updateProject)
  .delete([idRule], validate, deleteProject);

router.post(
  '/:id/members',
  [idRule, body('email').trim().isEmail().withMessage('Valid email is required')],
  validate,
  addMember
);

module.exports = router;