# 🎓 StudyMate AI

A study assistant for students, in active development. It turns lecture PDFs into exam prep with AI, alongside a task manager and a Pomodoro timer. The interface is in Turkish.

![Status](https://img.shields.io/badge/status-in--development-yellow)
![Python](https://img.shields.io/badge/python-3.11+-blue)
![React](https://img.shields.io/badge/react-19-61dafb)

<p align="center">
  <img src="docs/studymate.png" alt="StudyMate AI home screen with Pomodoro timer and task list" width="620">
</p>

## Features

- **PDF analysis:** upload a lecture PDF to get its main topics, five likely exam questions with page references, and a short summary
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
| AI | OpenAI API (`gpt-4o-mini`), pdfplumber |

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
pip install -r requirements.txt
uvicorn main:app --reload
```

The API runs at `http://127.0.0.1:8000`, with interactive docs at `/docs`.

To use PDF analysis, copy `backend/.env.example` to `backend/.env` and add your OpenAI API key. Everything else works without a key.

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
| POST | `/analiz-et` | Analyze a PDF |
| GET | `/health` | Health check |

## Current limits

- Only PDFs with selectable text are supported, up to 20 MB. Scanned documents are not.
- Each IP address can run 10 analyses per day. The counter is kept in memory and resets when the server restarts.
- The text of the uploaded PDF is sent to OpenAI.

## Roadmap

- [x] Task management
- [x] Pomodoro timer
- [x] AI-powered PDF analysis
- [ ] Chat with study materials
- [ ] AI-generated flashcards
- [ ] Study statistics and a personalized planner

## Author

**Rıfat Talha Keşkek** · [@rifo5](https://github.com/rifo5)
