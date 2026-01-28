require('./setup');
const request = require('supertest');
const app = require('../src/index');

const testUser = { email: 'test@example.com', password: 'password123', name: 'Test User' };

describe('POST /auth/register', () => {
  it('should register a new user', async () => {
    const res = await request(app).post('/auth/register').send(testUser);

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ email: testUser.email, name: testUser.name });
    expect(res.body.user.id).toBeDefined();
    expect(res.body.token).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('should reject duplicate email', async () => {
    await request(app).post('/auth/register').send(testUser);
    const res = await request(app).post('/auth/register').send(testUser);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Email already registered');
  });

  it('should reject missing fields', async () => {
    const res = await request(app).post('/auth/register').send({ email: 'a@b.com' });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Validation failed');
  });

  it('should reject short password', async () => {
    const res = await request(app).post('/auth/register').send({
      email: 'a@b.com', password: '123', name: 'Test'
    });

    expect(res.status).toBe(400);
  });
});

describe('POST /auth/login', () => {
  beforeEach(async () => {
    await request(app).post('/auth/register').send(testUser);
  });

  it('should login with correct credentials', async () => {
    const res = await request(app).post('/auth/login').send({
      email: testUser.email, password: testUser.password
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(testUser.email);
    expect(res.body.token).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it('should reject wrong password', async () => {
    const res = await request(app).post('/auth/login').send({
      email: testUser.email, password: 'wrongpassword'
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Invalid credentials');
  });

  it('should reject non-existent email', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'nobody@example.com', password: 'password123'
    });

    expect(res.status).toBe(401);
  });
});

describe('POST /auth/refresh', () => {
  let refreshToken;

  beforeEach(async () => {
    const res = await request(app).post('/auth/register').send(testUser);
    refreshToken = res.body.refreshToken;
  });

  it('should issue new tokens with valid refresh token', async () => {
    const res = await request(app).post('/auth/refresh').send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
    // Rotated — new refresh token should differ from old
    expect(res.body.refreshToken).not.toBe(refreshToken);
  });

  it('should reject an invalid refresh token', async () => {
    const res = await request(app).post('/auth/refresh').send({ refreshToken: 'invalid-token' });

    expect(res.status).toBe(401);
  });

  it('should reject a used (rotated) refresh token', async () => {
    // Use it once — rotates
    await request(app).post('/auth/refresh').send({ refreshToken });
    // Try to use the old one again
    const res = await request(app).post('/auth/refresh').send({ refreshToken });

    expect(res.status).toBe(401);
  });
});

describe('POST /auth/logout', () => {
  let refreshToken;

  beforeEach(async () => {
    const res = await request(app).post('/auth/register').send(testUser);
    refreshToken = res.body.refreshToken;
  });

  it('should logout successfully', async () => {
    const res = await request(app).post('/auth/logout').send({ refreshToken });

    expect(res.status).toBe(200);
    expect(res.body.message).toBe('Logged out successfully');
  });

  it('should invalidate refresh token after logout', async () => {
    await request(app).post('/auth/logout').send({ refreshToken });
    const res = await request(app).post('/auth/refresh').send({ refreshToken });

    expect(res.status).toBe(401);
  });
});
