# 🎓 StudyMate AI

A study assistant for students, in active development. The current version combines a task manager with a Pomodoro timer; the AI features are on the roadmap. The interface is in Turkish.

![Status](https://img.shields.io/badge/status-in--development-yellow)
![Python](https://img.shields.io/badge/python-3.11+-blue)
![React](https://img.shields.io/badge/react-19-61dafb)

## Features

- **Tasks:** add, edit, complete and delete tasks, each with a low, medium or high priority
- **Filters and progress:** view all, active or completed tasks, with live counts and a completion percentage
- **Pomodoro timer:** adjustable work, short-break and long-break durations, full-screen mode, sound and browser notifications
- **Persistent storage:** tasks are saved in a local SQLite database

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, Axios |
| Backend | Python, FastAPI, SQLAlchemy |
| Database | SQLite |

## Getting started

You need Python 3.11+ and Node.js 22.12+.

```bash
git clone https://github.com/rifo5/studymate-ai.git
cd studymate-ai
```

**Backend**

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # macOS/Linux: source venv/bin/activate
pip install fastapi uvicorn sqlalchemy
uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000`, with interactive docs at `/docs`.

**Frontend** (in a second terminal, from the project root)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## API

| Method | Endpoint | Description |
|---|---|---|
| GET | `/gorevler` | List all tasks |
| POST | `/gorev-ekle` | Create a task |
| PUT | `/gorev-guncelle/{id}` | Update a task |
| PATCH | `/gorev-tamamla/{id}` | Toggle completion |
| DELETE | `/gorev-sil/{id}` | Delete a task |
| GET | `/health` | Health check |

## Roadmap

- [x] Task management
- [x] Pomodoro timer
- [ ] AI-powered document summaries
- [ ] Chat with study materials
- [ ] AI-generated flashcards
- [ ] Study statistics and a personalized planner

## Author

**Rıfat Talha Keşkek** · [@rifo5](https://github.com/rifo5)
