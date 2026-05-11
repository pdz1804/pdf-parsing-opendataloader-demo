# OpenDataLoader PDF Demo - Startup Script (Windows)

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  OpenDataLoader PDF - Full Stack Demo" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

$backendPid = $null
$frontendPid = $null

# Function to cleanup on exit
function Cleanup {
    Write-Host ""
    Write-Host "Shutting down..." -ForegroundColor Yellow

    if ($backendPid) {
        Write-Host "Stopping backend (PID: $backendPid)..."
        try { Stop-Process -Id $backendPid -Force -ErrorAction SilentlyContinue } catch { }
    }

    if ($frontendPid) {
        Write-Host "Stopping frontend (PID: $frontendPid)..."
        try { Stop-Process -Id $frontendPid -Force -ErrorAction SilentlyContinue } catch { }
    }

    Write-Host "Done!" -ForegroundColor Green
    exit
}

# Trap Ctrl+C
trap { Cleanup }
$null = Register-EngineEvent -SourceIdentifier PowerShell.Exiting -Action { Cleanup }

# Start Backend
Write-Host "Starting Backend (FastAPI on port 8000)..." -ForegroundColor Blue
Set-Location backend

# Check if venv exists, create if not
if (-not (Test-Path "venv")) {
    Write-Host "Creating virtual environment..." -ForegroundColor Yellow
    python -m venv venv
    Write-Host "Virtual environment created" -ForegroundColor Green
}

# Start backend in new process with venv activated
$backendProcess = Start-Process -FilePath powershell -ArgumentList "-NoExit", "-Command", "& { .\venv\Scripts\activate; python -m uvicorn main:app --reload --port 8000 }" -PassThru -NoNewWindow
$backendPid = $backendProcess.Id
Write-Host "Backend started (PID: $backendPid)" -ForegroundColor Green
Set-Location ..

# Wait a moment for backend to start
Start-Sleep -Seconds 2

# Start Frontend
Write-Host "Starting Frontend (Vite on port 5173)..." -ForegroundColor Blue
Set-Location frontend
$frontendProcess = Start-Process -FilePath npm -ArgumentList "run dev" -PassThru -NoNewWindow
$frontendPid = $frontendProcess.Id
Write-Host "Frontend started (PID: $frontendPid)" -ForegroundColor Green
Set-Location ..

Write-Host ""
Write-Host "========================================" -ForegroundColor Green
Write-Host "  Servers running!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""
Write-Host "  Backend API:     http://localhost:8000" -ForegroundColor Cyan
Write-Host "  API Docs:        http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host "  Frontend:        http://localhost:5173" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Press Ctrl+C to stop all servers" -ForegroundColor Yellow
Write-Host ""

# Keep script running
while ($true) {
    # Check if processes are still running
    if (-not (Get-Process -Id $backendPid -ErrorAction SilentlyContinue)) {
        Write-Host "Backend process died!" -ForegroundColor Red
        Cleanup
    }
    if (-not (Get-Process -Id $frontendPid -ErrorAction SilentlyContinue)) {
        Write-Host "Frontend process died!" -ForegroundColor Red
        Cleanup
    }
    Start-Sleep -Seconds 1
}
