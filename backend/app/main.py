from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes import auth, billing, counters, display, events

app = FastAPI(title="Supermarket Queue System")

# lets the React dev server (Vite, port 5173) call this API
app.add_middleware(CORSMiddleware, allow_origins=["http://localhost:5173"],
                   allow_methods=["*"], allow_headers=["*"])

for module in (auth, events, billing, counters, display):
    app.include_router(module.router, prefix="/api/v1")
