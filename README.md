# Mini Linear - Project and Task Management Application

A full-stack project and task management application built for the Metcore Digital Technology Senior Full-Stack Engineer Technical Assessment.

## 📋 Overview

Mini Linear is a collaborative project management tool that allows teams to create projects, manage tasks, and track progress. Built with a modern tech stack focusing on security, scalability, and maintainability.

## Tech Stack

### Backend

- **Runtime**: Node.js
- **Framework**: Express.js
- **Database**: PostgreSQL
- **ORM**: Prisma
- **Authentication**: JWT with refresh tokens
- **Validation**: Zod
- **Testing**: Jest + Supertest
- **Documentation**: Swagger/OpenAPI

### Frontend

- **Framework**: React 19
- **Routing**: React Router v7
- **Build Tool**: Vite
- **State Management**: React Context API
- **HTTP Client**: Native Fetch API

## Quick Start

### Prerequisites

- Node.js 18+ and npm
- PostgreSQL 15+ (or use Docker)
- Git

### Option 1: Using Docker (Recommended)

1. **Clone the repository**

```bash
git clone <repository-url>
cd mini-linear
```

2. **Start PostgreSQL with Docker Compose**

```bash
docker-compose up -d
```

3. **Setup Backend**

```bash
cd backend
npm install
cp .env.example .env
npx prisma generate
npx prisma migrate dev
npm run dev
```

4. **Setup Frontend** (in a new terminal)

```bash
cd frontend
npm install
npm run dev
```

The application will be available at:

- Frontend: http://localhost:5173
- Backend API: http://localhost:3000
- API Documentation: http://localhost:3000/api-docs

### Option 2: Local PostgreSQL

If you have PostgreSQL installed locally, update the `DATABASE_URL` in `backend/.env`:

```env
DATABASE_URL="postgresql://YOUR_USER:YOUR_PASSWORD@localhost:5432/minilinear?schema=public"
```

Then follow steps 3-4 from Option 1.

## Environment Variables

### Backend (`backend/.env`)

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/minilinear?schema=public"
JWT_SECRET="your-secret-key-change-in-production"
PORT=3000
```

### Frontend

The frontend uses `http://localhost:3000` as the API URL by default. To change this, update `API_URL` in `frontend/src/services/api.js`.

## Project Structure

```
mini-linear/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma          # Database schema
│   │   └── migrations/            # Database migrations
│   ├── src/
│   │   ├── middleware/
│   │   │   ├── auth.js            # JWT authentication middleware
│   │   │   ├── validation.js      # Zod validation schemas
│   │   │   ├── errorHandler.js    # Centralized error handling
│   │   │   └── rateLimit.js       # Rate limiting for auth endpoints
│   │   ├── routes/
│   │   │   ├── auth.js            # Authentication endpoints
│   │   │   ├── projects.js        # Project management endpoints
│   │   │   └── tasks.js           # Task management endpoints
│   │   ├── db.js                  # Prisma client instance
│   │   ├── index.js               # Express app setup
│   │   └── swagger.js             # OpenAPI/Swagger configuration
│   ├── tests/
│   │   ├── auth.test.js           # Authentication tests
│   │   ├── tasks.test.js          # Task tests
│   │   └── setup.js               # Test configuration
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── contexts/
│   │   │   └── AuthContext.jsx    # Authentication state management
│   │   ├── pages/
│   │   │   ├── Login.jsx          # Login page
│   │   │   ├── Register.jsx       # Registration page
│   │   │   ├── Projects.jsx       # Projects list page
│   │   │   └── ProjectDetail.jsx  # Project tasks view
│   │   ├── services/
│   │   │   └── api.js             # API service with auto-refresh
│   │   ├── App.jsx                # Main app component
│   │   └── main.jsx               # App entry point
│   └── package.json
└── docker-compose.yml             # PostgreSQL container
```

## API Endpoints

### Authentication

- `POST /auth/register` - Register a new user
- `POST /auth/login` - Login with email and password
- `POST /auth/refresh` - Refresh access token
- `POST /auth/logout` - Revoke refresh token

### Projects

- `POST /projects` - Create a new project
- `GET /projects` - List user's projects
- `POST /projects/:projectId/members` - Add member to project

### Tasks

- `POST /projects/:projectId/tasks` - Create a task
- `GET /projects/:projectId/tasks` - List tasks (with filters)
- `PATCH /projects/:taskId` - Update task status/details

## Implemented Features

### Core Requirements (All Implemented)

- User registration with email and password
- User login with JWT authentication
- Secure password hashing with bcrypt
- Create and list projects
- Add members to projects by email
- Create tasks within projects
- Assign tasks to project members
- Update task status (TODO, IN_PROGRESS, DONE)
- Filter tasks by status
- Sort tasks by creation date

### Backend Excellence

- Proper HTTP status codes throughout
- Centralized error handling with custom AppError class
- Input validation using Zod with detailed error messages
- Authorization checks - project member verification
- Refresh token implementation with token rotation
- Rate limiting on authentication endpoints
- Pagination for task lists
- OpenAPI/Swagger documentation
- Automated tests for auth and tasks
- Database indexes for performance
- Proper relations with cascade deletes

### Frontend Features

- Protected routes with authentication guard
- Loading and error states
- Secure token storage in localStorage
- Automatic token refresh on 401 errors
- Deduplication of concurrent refresh requests
- Clean, responsive UI
- Modal dialogs for creating projects/tasks/members

## Testing

Run the test suite:

```bash
cd backend
npm test
```

Tests cover:

- User registration and validation
- Login authentication
- Refresh token flow and rotation
- Task creation and filtering
- Authorization checks

## Security Features

1. **Password Security**: Bcrypt hashing with salt rounds
2. **JWT Tokens**: Short-lived access tokens (15 minutes)
3. **Refresh Tokens**: Secure rotation on each use, 7-day expiry
4. **Rate Limiting**: Protection against brute-force attacks (10 requests per 15 min)
5. **Authorization**: Project member verification before access
6. **Input Validation**: Zod schemas prevent invalid data
7. **SQL Injection Protection**: Prisma ORM parameterized queries
8. **Error Handling**: No sensitive data leaked in error messages

## Database Schema

### Key Tables

- **users** - User accounts with hashed passwords
- **projects** - Project information
- **project_members** - Junction table with unique constraint
- **tasks** - Tasks with status enum and assignments
- **refresh_tokens** - Refresh token storage with expiry

### Indexes

- `tasks(projectId, status)` - Fast filtered queries
- `tasks(projectId, createdAt)` - Efficient sorting
- `project_members(projectId, userId)` - Quick member lookups
- `users(email)` - Fast authentication

## Key Technical Decisions

### 1. **Refresh Token Rotation**

Implemented refresh token rotation for enhanced security. Each refresh invalidates the old token, preventing token reuse attacks.

### 2. **In-Memory Token Storage (Frontend)**

Using localStorage for simplicity in this assessment. In production, consider:

- HttpOnly cookies for XSS protection
- Session storage for single-tab security
- Implement CSRF protection if using cookies

### 3. **Pagination Strategy**

Implemented cursor-based pagination with configurable limits (max 100) to prevent database overload and improve performance.

### 4. **Error Handling Architecture**

Custom `AppError` class with `isOperational` flag distinguishes between expected errors (validation, auth) and unexpected errors (bugs), enabling better error reporting.

### 5. **Validation Layer**

Zod provides type-safe validation with automatic TypeScript inference. Validation middleware returns structured error messages for better UX.

### 6. **Authorization Pattern**

Consistent `checkProjectAccess` helper ensures all task/project operations verify membership before proceeding.

## API Documentation

Full interactive API documentation is available at `http://localhost:3000/api-docs` when the backend is running.

The Swagger UI provides:

- Complete endpoint documentation
- Request/response schemas
- Try-it-out functionality
- Authentication setup

## Available Scripts

### Backend

```bash
npm start          # Start production server
npm run dev        # Start development server
npm test           # Run tests
npm run prisma:generate   # Generate Prisma client
npm run prisma:migrate    # Run migrations
npm run prisma:studio     # Open Prisma Studio
```

### Frontend

```bash
npm run dev        # Start development server
npm run build      # Production build
npm run preview    # Preview production build
npm run lint       # Run ESLint
```

## License

This project was created for the Metcore Digital Technology technical assessment.

## Author

Created as part of the Metcore Digital Technology Senior Full-Stack Engineer Technical Assessment.

---
