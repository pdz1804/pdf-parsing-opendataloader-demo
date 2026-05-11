# Setup & Installation

## Prerequisites

- **Python 3.8+** - Backend runtime
- **Node.js 14+** - Frontend runtime
- **Java 11+** - Required by opendataloader-pdf
- **Modern Browser** - Chrome, Firefox, Safari, or Edge
- **1 GB RAM** minimum

## Installation (First Time Only)

### 1. Backend Setup

```bash
cd backend
pip install -r requirements.txt
```

### 2. Frontend Setup

```bash
cd ../frontend
npm install
```

### 3. Java Verification

Ensure Java 11+ is installed:

```bash
java -version
```

If not installed, download from [java.com](https://www.java.com)

## Running the Application

### Quick Start (Recommended)

**Windows:**

```powershell
.\start.ps1
```

**Linux/macOS:**

```bash
chmod +x start.sh
./start.sh
```

This starts:
- Backend on `http://localhost:8000`
- Frontend on `http://localhost:5173`
- Hybrid GPU server (if available)

### Manual Startup

**Terminal 1 - Backend:**

```bash
cd backend
python -m uvicorn main:app --reload --port 8000
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

**Terminal 3 - Hybrid Server (optional):**

```bash
# From opendataloader-pdf hybrid server
# Instructions in WINDOWS_GPU_OPTIMIZATION.md
```

### Access the App

Open your browser to: **http://localhost:5173**

API documentation: **http://localhost:8000/docs**

## Troubleshooting Installation

### Port Already in Use

**Windows:**
```powershell
netstat -ano | findstr :8000
taskkill /PID <PID> /F
```

**macOS/Linux:**
```bash
lsof -i :8000
kill -9 <PID>
```

### Dependencies Not Installing

**Backend:**
```bash
pip install --upgrade pip
pip install -r backend/requirements.txt
```

**Frontend:**
```bash
npm install --legacy-peer-deps
npm cache clean --force
```

### Module Import Errors

```bash
# Reinstall venv
python -m venv backend/venv
# Windows
backend\venv\Scripts\activate
# macOS/Linux
source backend/venv/bin/activate

pip install -r requirements.txt
```

### PDF Not Rendering

1. Verify backend is running on port 8000
2. Check browser console (F12) for errors
3. Ensure firewall isn't blocking localhost
4. Try with a different PDF file

### Playwright Screenshot Issue

If screenshot capture fails:

```bash
python -m playwright install chromium
python -m playwright install-deps chromium
```

## Next Steps

- See **API.md** for API reference
- See **FEATURES.md** for feature documentation
- See **TROUBLESHOOTING.md** for more help
