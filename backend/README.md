# Backend (M5, M6, M7) - starter

    cd backend
    python -m venv .venv
    .venv\Scripts\activate          (Mac/Linux: source .venv/bin/activate)
    pip install -r requirements.txt
    python -m pytest
    uvicorn app.main:app --reload   (then open http://127.0.0.1:8000/docs)
    python simulator.py             (in a second terminal)

Not built yet: PostgreSQL, WebSockets, staff login, customer departures,
screen reset, quantity correction, Linear Regression.
State is held in memory and is lost when the server restarts. Run one server process.
