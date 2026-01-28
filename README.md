# Mini Linear - Project Management Application

Full-stack task management application built for Metcore Digital Technology technical assessment.

## Tech Stack

**Backend:**
- Node.js + Express
- PostgreSQL
- Prisma ORM
- JWT authentication
- Zod validation
- bcrypt password hashing

**Frontend:**
- React
- React Router
- Vite

## Features

- User authentication (register/login)
- JWT-based authorization
- Project creation and management
- Project member management
- Task creation, assignment, and status tracking
- Task filtering by status
- Real-time task updates

## Setup Instructions

### Prerequisites
- Node.js (v16+)
- PostgreSQL (or use Docker Compose)

### Quick Start with Docker

1. Start PostgreSQL:
```bash
docker-compose up -d
```

2. Install backend dependencies:
```bash
cd backend
npm install
```

3. Run database migrations:
```bash
npx prisma migrate dev --name init
npx prisma generate
```

4. Start backend server:
```bash
npm start
```

5. In a new terminal, install frontend dependencies:
```bash
cd frontend
npm install
```

6. Start frontend:
```bash
npm run dev
```

The application will be available at:
- Frontend: http://localhost:5173
- Backend: http://localhost:3000

### Manual PostgreSQL Setup

If not using Docker:

1. Create PostgreSQL database:
```sql
CREATE DATABASE minilinear;
```

2. Update `backend/.env` with your database credentials:
```
DATABASE_URL="postgresql://username:password@localhost:5432/minilinear?schema=public"
```

3. Follow steps 2-6 from Quick Start section

## Environment Variables

Create `backend/.env`:
```
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/minilinear?schema=public"
JWT_SECRET="your-secret-key-change-in-production"
JWT_EXPIRES_IN="7d"
PORT=3000
```

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - Login user

### Projects
- `GET /projects` - List user's projects
- `POST /projects` - Create new project
- `POST /projects/:projectId/members` - Add member to project

### Tasks
- `GET /projects/:projectId/tasks` - List project tasks (with optional status filter)
- `POST /projects/:projectId/tasks` - Create task
- `PATCH /projects/:taskId` - Update task

## Key Design Decisions

### Security
- **Password Hashing**: bcrypt with salt rounds for secure password storage
- **JWT Authentication**: Access tokens with configurable expiry (7 days default)
- **Authorization**: Middleware checks project membership before allowing access
- **Input Validation**: Zod schemas validate all request bodies with clear error messages
- **Token Storage**: Frontend uses localStorage (production would use httpOnly cookies with CSRF protection)

### Data Model
- **Normalized Schema**: Separate users, projects, project_members, and tasks tables
- **Cascade Deletes**: Removing a project/user automatically cleans up related data
- **Composite Indexes**: projectId + status for efficient task filtering
- **UUID Primary Keys**: Better for distributed systems and prevents enumeration attacks

### Architecture
- **Centralized Error Handling**: Single middleware catches all errors and returns consistent format
- **Async Handler Wrapper**: Eliminates repetitive try-catch blocks
- **Repository Pattern**: Database access abstracted through Prisma client
- **Validation Layer**: Zod schemas separate validation logic from route handlers

### API Design
- **RESTful Routes**: Standard HTTP methods and status codes
- **Query Parameters**: Filtering and sorting via URL params (e.g., ?status=TODO&sort=desc)
- **Nested Resources**: Tasks belong to projects (/projects/:id/tasks)
- **Error Responses**: Consistent JSON format with descriptive messages

## Trade-offs

### Token Storage
Current implementation uses localStorage for simplicity. Production should use:
- httpOnly cookies to prevent XSS attacks
- CSRF tokens to prevent cross-site request forgery
- Refresh token rotation for better security

### Authorization
Basic role check (project membership). Could be enhanced with:
- Granular permissions (owner, admin, member)
- Task-level permissions (only assignee can update)
- Audit logs for compliance

### Performance
Current implementation loads all data. Improvements needed:
- Pagination for task lists (offset or cursor-based)
- GraphQL or data loader to prevent N+1 queries
- Redis caching for frequently accessed data
- Connection pooling for database

### Validation
Zod provides runtime validation. Could add:
- OpenAPI/Swagger documentation
- Request rate limiting
- File upload size limits
- SQL injection protection (Prisma provides this)

## What I Would Build Next

### High Priority
1. **Refresh Tokens**: Implement token refresh flow for better security
2. **Password Reset**: Email-based password recovery
3. **Task Comments**: Discussion threads on tasks
4. **Real-time Updates**: WebSocket notifications for task changes
5. **Pagination**: Handle large datasets efficiently
6. **Testing**: Unit tests for auth, integration tests for API endpoints

### Medium Priority
7. **Task Priority**: High/Medium/Low priority levels
8. **Due Dates**: Deadline tracking and reminders
9. **File Attachments**: Upload files to tasks
10. **Activity Log**: Audit trail of project changes
11. **Search**: Full-text search across tasks
12. **Bulk Operations**: Update multiple tasks at once

### Nice to Have
13. **Task Templates**: Predefined task structures
14. **Keyboard Shortcuts**: Power-user navigation
15. **Dark Mode**: User theme preference
16. **Email Notifications**: Digest of task assignments
17. **Analytics Dashboard**: Project velocity metrics
18. **Export**: CSV/PDF project reports

## Testing the Application

1. Register a new user
2. Create a project
3. Add another user as project member (requires second registered account)
4. Create tasks and assign them
5. Filter tasks by status
6. Update task status

## Project Structure

```
mini-linear/
├── backend/
│   ├── src/
│   │   ├── middleware/
│   │   │   ├── auth.js
│   │   │   ├── errorHandler.js
│   │   │   └── validation.js
│   │   ├── routes/
│   │   │   ├── auth.js
│   │   │   ├── projects.js
│   │   │   └── tasks.js
│   │   ├── db.js
│   │   └── index.js
│   ├── prisma/
│   │   └── schema.prisma
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── contexts/
│   │   │   └── AuthContext.jsx
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── Projects.jsx
│   │   │   └── ProjectDetail.jsx
│   │   ├── services/
│   │   │   └── api.js
│   │   └── App.jsx
│   └── package.json
└── docker-compose.yml
```

## Notes

- The application uses simple inline styles for UI (no CSS framework)
- Error handling is comprehensive with appropriate HTTP status codes
- Authorization checks ensure users can only access projects they belong to
- All endpoints require authentication except register/login
- Task status changes are immediate and reflected in the UI
