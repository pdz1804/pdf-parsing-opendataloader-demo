#!/bin/bash

# OpenDataLoader PDF Demo - Startup Script (Linux/macOS)

echo ""
echo "========================================"
echo "  OpenDataLoader PDF - Full Stack Demo"
echo "========================================"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "Shutting down..."

    if [ ! -z "$backend_pid" ]; then
        echo "Stopping backend (PID: $backend_pid)..."
        kill $backend_pid 2>/dev/null
    fi

    if [ ! -z "$frontend_pid" ]; then
        echo "Stopping frontend (PID: $frontend_pid)..."
        kill $frontend_pid 2>/dev/null
    fi

    echo "Done!"
    exit 0
}

trap cleanup EXIT INT TERM

# Start Backend
echo "Starting Backend (FastAPI on port 8000)..."
cd backend

# Check if venv exists, create if not
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
    echo "Virtual environment created"
fi

# Activate venv and start backend
source venv/bin/activate
python -m uvicorn main:app --reload --port 8000 &
backend_pid=$!
echo "Backend started (PID: $backend_pid)"
cd ..

# Wait for backend to start
sleep 2

# Start Frontend
echo "Starting Frontend (Vite on port 5173)..."
cd frontend
npm run dev &
frontend_pid=$!
echo "Frontend started (PID: $frontend_pid)"
cd ..

echo ""
echo "========================================"
echo "  Servers running!"
echo "========================================"
echo ""
echo "  Backend API:     http://localhost:8000"
echo "  API Docs:        http://localhost:8000/docs"
echo "  Frontend:        http://localhost:5173"
echo ""
echo "  Press Ctrl+C to stop all servers"
echo ""

# Wait for processes
wait
