const { z } = require('zod');

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  name: z.string().min(1, 'Name is required')
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required')
});

const createProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required')
});

const addMemberSchema = z.object({
  email: z.string().email('Invalid email address')
});

const createTaskSchema = z.object({
  title: z.string().min(1, 'Task title is required'),
  description: z.string().optional(),
  assignedToId: z.string().uuid().optional()
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required')
});

const updateTaskSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().optional(),
  status: z.enum(['TODO', 'IN_PROGRESS', 'DONE']).optional(),
  assignedToId: z.string().uuid().nullable().optional()
});

const validate = (schema) => (req, res, next) => {
  try {
    schema.parse(req.body);
    next();
  } catch (error) {
    const issues = error.issues || error.errors || [];
    const errors = issues.map(err => ({
      field: err.path.join('.'),
      message: err.message
    }));
    res.status(400).json({ error: 'Validation failed', errors });
  }
};

module.exports = {
  validate,
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  createProjectSchema,
  addMemberSchema,
  createTaskSchema,
  updateTaskSchema
};
