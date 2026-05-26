# TaskManager

A complete, production-ready full-stack Task Management Web Application built with Flask, SQLAlchemy, JWT Authentication, and Bootstrap 5. Designed for internship projects and ready to deploy on any platform.

## Features

### Authentication
- User registration with validation
- User login with username or email
- JWT token-based authentication
- Protected routes and API endpoints
- Logout functionality

### Task Management
- Create tasks with title, description, status, priority, and due date
- View all tasks with filtering and sorting
- View task details in a modal
- Update tasks inline or via modal
- Delete tasks with confirmation
- Mark tasks as completed with one click
- Filter by status (Todo, In Progress, Completed)
- Filter by priority (Low, Medium, High)
- Search tasks by title or description
- Sort by created date, due date, priority, or title

### Dashboard
- Real-time statistics cards (Total, Todo, In Progress, Completed)
- Task cards with status and priority badges
- Responsive grid layout
- Empty state UI
- Loading indicators
- Toast notifications

### UI/UX
- Modern, clean, and professional design
- Fully responsive (mobile, tablet, desktop)
- Dark/Light mode toggle
- Smooth animations and transitions
- Sidebar navigation on desktop, offcanvas on mobile
- Professional internship-ready look

### Real-time Updates
- WebSocket-powered real-time task updates
- Instant sync across sessions

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | HTML5, CSS3, JavaScript, Bootstrap 5, Bootstrap Icons |
| Backend | Python 3.11, Flask |
| Auth | Flask-JWT-Extended |
| ORM | Flask-SQLAlchemy |
| Real-time | Flask-SocketIO |
| Database | SQLite (easily switchable to PostgreSQL) |
| Server | Gunicorn + Eventlet |
| Container | Docker + Docker Compose |

## Project Structure

```
taskmanager/
├── app.py                 # Flask app factory
├── config.py              # Configuration settings
├── wsgi.py                # WSGI entry point
├── requirements.txt       # Python dependencies
├── Dockerfile             # Docker image
├── docker-compose.yml     # Docker orchestration
├── .env                   # Environment variables (default)
├── .env.example           # Environment template
├── .gitignore             # Git ignore rules
├── .dockerignore          # Docker ignore rules
├── README.md              # This file
│
├── models/
│   ├── __init__.py
│   ├── user.py            # User model
│   └── task.py            # Task model
│
├── routes/
│   ├── __init__.py
│   ├── main.py            # Page routes
│   ├── auth.py            # Auth API routes
│   ├── tasks.py           # Task API routes
│   └── profile.py         # Profile API routes
│
├── utils/
│   ├── __init__.py
│   ├── validators.py      # Input validation
│   ├── decorators.py      # Custom decorators
│   └── helpers.py         # Utility functions
│
├── templates/
│   ├── base.html          # Base layout
│   ├── index.html         # Landing page
│   ├── login.html         # Login page
│   ├── register.html      # Register page
│   ├── dashboard.html     # Dashboard
│   ├── profile.html       # Profile page
│   └── 404.html           # 404 page
│
└── static/
    ├── css/               # (styles in base.html)
    ├── js/
    │   ├── main.js        # Core utilities, auth guard, theme
    │   ├── auth.js        # Login & register handlers
    │   └── dashboard.js   # Dashboard, tasks, profile
    └── images/
```

## Quick Start

### Option 1: Docker (Recommended)

```bash
# Clone or extract the project
cd taskmanager

# Build and run
docker-compose up --build -d

# App will be available at http://localhost:5000
```

### Option 2: Local Python

```bash
# Create virtual environment
python -m venv venv

# Activate
# Linux/Mac:
source venv/bin/activate
# Windows:
venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run the app
python app.py

# Or with gunicorn:
gunicorn -k eventlet -w 1 --bind 0.0.0.0:5000 wsgi:app
```

### Option 3: Production Deployment

```bash
# Copy and edit environment variables
cp .env.example .env
# Edit .env with your production secrets

# Run with Docker Compose
docker-compose up --build -d
```

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `SECRET_KEY` | dev-secret-key | Flask secret key |
| `JWT_SECRET_KEY` | jwt-dev-secret-key | JWT signing key |
| `DATABASE_URL` | sqlite:///... | Database connection string |
| `JWT_ACCESS_TOKEN_EXPIRES` | 86400 | Token expiry in seconds |
| `FLASK_ENV` | production | Flask environment |
| `FLASK_DEBUG` | False | Debug mode |
| `PORT` | 5000 | Server port |

### Switching to PostgreSQL

Simply change the `DATABASE_URL` in `.env`:

```
DATABASE_URL=postgresql://user:password@host:5432/taskmanager
```

Install `psycopg2-binary` (already in requirements.txt) and restart.

## API Endpoints

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |

### Tasks
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/tasks` | List all tasks (with filters) |
| GET | `/api/tasks/stats` | Get task statistics |
| GET | `/api/tasks/<id>` | Get single task |
| POST | `/api/tasks` | Create task |
| PUT | `/api/tasks/<id>` | Update task |
| PATCH | `/api/tasks/<id>/complete` | Mark as completed |
| DELETE | `/api/tasks/<id>` | Delete task |

### Profile
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/profile` | Get profile |
| PUT | `/api/profile` | Update profile |

## Pages

| Route | Description |
|-------|-------------|
| `/` | Landing page |
| `/login` | Login page |
| `/register` | Registration page |
| `/dashboard` | Task dashboard (protected) |
| `/profile` | User profile (protected) |

## Deployment Guides

### Render
1. Create a new Web Service
2. Connect your GitHub repo
3. Set environment variables in Render dashboard
4. Build command: `pip install -r requirements.txt`
5. Start command: `gunicorn -k eventlet -w 1 wsgi:app`

### Railway
1. Create a new project
2. Deploy from GitHub repo
3. Add environment variables in Railway dashboard
4. Railway auto-detects Dockerfile

### VPS / Hostinger VPS
```bash
# SSH into your VPS
git clone <your-repo>
cd taskmanager
cp .env.example .env
# Edit .env with production values
docker-compose up --build -d
```

### Docker Server
```bash
docker build -t taskmanager .
docker run -d -p 5000:5000 --env-file .env taskmanager
```

## Security Notes

- Change `SECRET_KEY` and `JWT_SECRET_KEY` in production
- Use HTTPS in production
- JWT tokens expire after 24 hours by default
- Passwords are hashed with Werkzeug
- Input validation on all forms and API endpoints
- SQL injection protected via SQLAlchemy ORM

## License

MIT License - Built for educational and internship purposes.
