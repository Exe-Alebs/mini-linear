const express = require('express');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { validate, createTaskSchema, updateTaskSchema } = require('../middleware/validation');
const auth = require('../middleware/auth');
const prisma = require('../db');

const router = express.Router();

const checkProjectAccess = async (projectId, userId) => {
  const isMember = await prisma.projectMember.findFirst({
    where: { projectId, userId }
  });
  if (!isMember) {
    throw new AppError('Access denied', 403);
  }
};

/**
 * @openapi
 * /projects/{projectId}/tasks:
 *   post:
 *     tags: [Tasks]
 *     summary: Create a task in a project
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [title]
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               assignedToId: { type: string, format: uuid }
 *     responses:
 *       201:
 *         description: Task created
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Task'
 *       403:
 *         description: Access denied
 */
router.post('/:projectId/tasks', auth, validate(createTaskSchema), asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { title, description, assignedToId } = req.body;

  await checkProjectAccess(projectId, req.user.id);

  if (assignedToId) {
    const assigneeIsMember = await prisma.projectMember.findFirst({
      where: { projectId, userId: assignedToId }
    });
    if (!assigneeIsMember) {
      throw new AppError('Assignee is not a project member', 400);
    }
  }

  const task = await prisma.task.create({
    data: {
      title,
      description,
      projectId,
      createdById: req.user.id,
      assignedToId
    },
    include: {
      createdBy: {
        select: { id: true, email: true, name: true }
      },
      assignedTo: {
        select: { id: true, email: true, name: true }
      }
    }
  });

  res.status(201).json(task);
}));

/**
 * @openapi
 * /projects/{projectId}/tasks:
 *   get:
 *     tags: [Tasks]
 *     summary: List tasks in a project (paginated)
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: projectId
 *         required: true
 *         schema: { type: string, format: uuid }
 *       - in: query
 *         name: status
 *         schema: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *       - in: query
 *         name: sort
 *         schema: { type: string, enum: [asc, desc], default: desc }
 *       - in: query
 *         name: page
 *         schema: { type: integer, default: 1 }
 *       - in: query
 *         name: limit
 *         schema: { type: integer, default: 20, maximum: 100 }
 *     responses:
 *       200:
 *         description: Paginated task list
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Task'
 *                 pagination:
 *                   $ref: '#/components/schemas/Pagination'
 *       403:
 *         description: Access denied
 */
router.get('/:projectId/tasks', auth, asyncHandler(async (req, res) => {
  const { projectId } = req.params;
  const { status, sort = 'desc' } = req.query;
  const page = Math.max(1, parseInt(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));

  await checkProjectAccess(projectId, req.user.id);

  const where = { projectId };
  if (status) {
    where.status = status;
  }

  const [tasks, total] = await Promise.all([
    prisma.task.findMany({
      where,
      include: {
        createdBy: {
          select: { id: true, email: true, name: true }
        },
        assignedTo: {
          select: { id: true, email: true, name: true }
        }
      },
      orderBy: {
        createdAt: sort === 'asc' ? 'asc' : 'desc'
      },
      skip: (page - 1) * limit,
      take: limit
    }),
    prisma.task.count({ where })
  ]);

  res.json({
    data: tasks,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit)
    }
  });
}));

/**
 * @openapi
 * /projects/{taskId}:
 *   patch:
 *     tags: [Tasks]
 *     summary: Update a task
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: taskId
 *         required: true
 *         schema: { type: string, format: uuid }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               title: { type: string }
 *               description: { type: string }
 *               status: { type: string, enum: [TODO, IN_PROGRESS, DONE] }
 *               assignedToId: { type: string, format: uuid, nullable: true }
 *     responses:
 *       200:
 *         description: Task updated
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Task'
 *       403:
 *         description: Access denied
 *       404:
 *         description: Task not found
 */
router.patch('/:taskId', auth, validate(updateTaskSchema), asyncHandler(async (req, res) => {
  const { taskId } = req.params;
  const updates = req.body;

  const task = await prisma.task.findUnique({
    where: { id: taskId },
    select: { projectId: true }
  });

  if (!task) {
    throw new AppError('Task not found', 404);
  }

  await checkProjectAccess(task.projectId, req.user.id);

  if (updates.assignedToId !== undefined) {
    if (updates.assignedToId) {
      const assigneeIsMember = await prisma.projectMember.findFirst({
        where: { projectId: task.projectId, userId: updates.assignedToId }
      });
      if (!assigneeIsMember) {
        throw new AppError('Assignee is not a project member', 400);
      }
    }
  }

  const updatedTask = await prisma.task.update({
    where: { id: taskId },
    data: updates,
    include: {
      createdBy: {
        select: { id: true, email: true, name: true }
      },
      assignedTo: {
        select: { id: true, email: true, name: true }
      }
    }
  });

  res.json(updatedTask);
}));

module.exports = router;
