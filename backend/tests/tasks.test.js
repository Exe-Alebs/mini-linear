require('./setup');
const request = require('supertest');
const app = require('../src/index');

let token;
let projectId;

const testUser = { email: 'tasks@example.com', password: 'password123', name: 'Task Tester' };
const otherUser = { email: 'other@example.com', password: 'password123', name: 'Other User' };

beforeEach(async () => {
  const res = await request(app).post('/auth/register').send(testUser);
  token = res.body.token;

  const projectRes = await request(app)
    .post('/projects')
    .set('Authorization', `Bearer ${token}`)
    .send({ name: 'Test Project' });
  projectId = projectRes.body.id;
});

describe('POST /projects/:projectId/tasks', () => {
  it('should create a task', async () => {
    const res = await request(app)
      .post(`/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'My Task', description: 'A test task' });

    expect(res.status).toBe(201);
    expect(res.body.title).toBe('My Task');
    expect(res.body.description).toBe('A test task');
    expect(res.body.status).toBe('TODO');
    expect(res.body.createdBy.email).toBe(testUser.email);
  });

  it('should reject task without title', async () => {
    const res = await request(app)
      .post(`/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'No title' });

    expect(res.status).toBe(400);
  });

  it('should reject unauthenticated request', async () => {
    const res = await request(app)
      .post(`/projects/${projectId}/tasks`)
      .send({ title: 'No auth' });

    expect(res.status).toBe(401);
  });
});

describe('GET /projects/:projectId/tasks', () => {
  beforeEach(async () => {
    // Create several tasks
    for (let i = 1; i <= 3; i++) {
      await request(app)
        .post(`/projects/${projectId}/tasks`)
        .set('Authorization', `Bearer ${token}`)
        .send({ title: `Task ${i}` });
    }
    // Create one with a different status
    const task = await request(app)
      .post(`/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Done task' });
    await request(app)
      .patch(`/projects/${task.body.id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'DONE' });
  });

  it('should list all tasks with pagination', async () => {
    const res = await request(app)
      .get(`/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(4);
    expect(res.body.pagination).toMatchObject({
      page: 1,
      limit: 20,
      total: 4,
      totalPages: 1
    });
  });

  it('should respect page and limit params', async () => {
    const res = await request(app)
      .get(`/projects/${projectId}/tasks?page=1&limit=2`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.pagination).toMatchObject({
      page: 1,
      limit: 2,
      total: 4,
      totalPages: 2
    });
  });

  it('should filter by status', async () => {
    const res = await request(app)
      .get(`/projects/${projectId}/tasks?status=DONE`)
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Done task');
  });
});

describe('PATCH /projects/:taskId', () => {
  let taskId;

  beforeEach(async () => {
    const res = await request(app)
      .post(`/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Original Title' });
    taskId = res.body.id;
  });

  it('should update task status', async () => {
    const res = await request(app)
      .patch(`/projects/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'IN_PROGRESS' });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe('IN_PROGRESS');
  });

  it('should update task title', async () => {
    const res = await request(app)
      .patch(`/projects/${taskId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated Title' });

    expect(res.status).toBe(200);
    expect(res.body.title).toBe('Updated Title');
  });

  it('should return 404 for non-existent task', async () => {
    const res = await request(app)
      .patch('/projects/00000000-0000-0000-0000-000000000000')
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'DONE' });

    expect(res.status).toBe(404);
  });
});

describe('Access control', () => {
  it('should deny access to non-member', async () => {
    const otherRes = await request(app).post('/auth/register').send(otherUser);
    const otherToken = otherRes.body.token;

    const res = await request(app)
      .get(`/projects/${projectId}/tasks`)
      .set('Authorization', `Bearer ${otherToken}`);

    expect(res.status).toBe(403);
  });
});
