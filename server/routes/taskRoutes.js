const express = require('express');
const { body, param, query } = require('express-validator');
const validate = require('../middleware/validate');
const { protect } = require('../middleware/auth');
const {
  createTask, getTasks, getMyTasks, updateTask, deleteTask,
} = require('../controllers/taskController');

const router = express.Router();
router.use(protect);

const statuses = ['todo', 'in-progress', 'done'];
const priorities = ['low', 'medium', 'high'];

router.get('/my', getMyTasks); // must be above '/:id'

router.route('/')
  .get(
    [query('project').isMongoId().withMessage('A valid project ID is required')],
    validate,
    getTasks
  )
  .post(
    [
      body('title').trim().notEmpty().withMessage('Title is required')
        .isLength({ max: 120 }).withMessage('Title cannot exceed 120 characters'),
      body('project').isMongoId().withMessage('A valid project ID is required'),
      body('assignee').optional({ nullable: true }).isMongoId().withMessage('Invalid assignee ID'),
      body('priority').optional().isIn(priorities).withMessage('Priority must be low, medium or high'),
      body('dueDate').optional().isISO8601().withMessage('Due date must be a valid date'),
    ],
    validate,
    createTask
  );

router.route('/:id')
  .put(
    [
      param('id').isMongoId().withMessage('Invalid task ID'),
      body('title').optional().trim().notEmpty().isLength({ max: 120 }),
      body('assignee').optional({ nullable: true }).isMongoId().withMessage('Invalid assignee ID'),
      body('status').optional().isIn(statuses).withMessage('Status must be todo, in-progress or done'),
      body('priority').optional().isIn(priorities).withMessage('Priority must be low, medium or high'),
      body('dueDate').optional({ nullable: true }).isISO8601().withMessage('Due date must be a valid date'),
    ],
    validate,
    updateTask
  )
  .delete([param('id').isMongoId().withMessage('Invalid task ID')], validate, deleteTask);

module.exports = router;