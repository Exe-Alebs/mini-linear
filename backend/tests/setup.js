const prisma = require('../src/db');

beforeEach(async () => {
  // Delete in order respecting foreign key constraints
  await prisma.refreshToken.deleteMany();
  await prisma.task.deleteMany();
  await prisma.projectMember.deleteMany();
  await prisma.project.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});
