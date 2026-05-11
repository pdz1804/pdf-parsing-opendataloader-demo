#!/usr/bin/env pwsh
<#
.SYNOPSIS
    Start the optimized opendataloader-pdf hybrid server for 4GB GPU VRAM
.DESCRIPTION
    Configures PyTorch memory settings and starts the hybrid server with GPU optimization
#>

Write-Host "╔════════════════════════════════════════════════════╗" -ForegroundColor Cyan
Write-Host "║  GPU-Optimized Hybrid Server (4GB VRAM)            ║" -ForegroundColor Cyan
Write-Host "╚════════════════════════════════════════════════════╝" -ForegroundColor Cyan
Write-Host ""

# Set GPU Memory Optimization Environment Variables
Write-Host "Setting PyTorch GPU memory optimization..." -ForegroundColor Yellow
$env:PYTORCH_CUDA_ALLOC_CONF = "expandable_segments:True"
$env:CUDA_LAUNCH_BLOCKING = "1"

Write-Host "✓ PYTORCH_CUDA_ALLOC_CONF = expandable_segments:True" -ForegroundColor Green
Write-Host "✓ CUDA_LAUNCH_BLOCKING = 1" -ForegroundColor Green
Write-Host ""

# Verify GPU is available
Write-Host "Checking GPU availability..." -ForegroundColor Yellow
try {
    $nvidia = nvidia-smi --query-gpu=name,memory.total --format=csv,noheader 2>$null
    if ($nvidia) {
        Write-Host "✓ GPU found: $nvidia" -ForegroundColor Green
    }
} catch {
    Write-Host "⚠ GPU detection failed - check NVIDIA drivers" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Starting hybrid server on port 5002..." -ForegroundColor Yellow
Write-Host ""
Write-Host "┌────────────────────────────────────────────────────┐" -ForegroundColor Cyan
Write-Host "│ Server will be available at: http://localhost:5002 │" -ForegroundColor Cyan
Write-Host "│ GPU memory limit: 4.00 GB                          │" -ForegroundColor Cyan
Write-Host "│ Recommended page batch size: 10 pages              │" -ForegroundColor Cyan
Write-Host "└────────────────────────────────────────────────────┘" -ForegroundColor Cyan
Write-Host ""

Write-Host "💡 Monitor GPU in another terminal with:" -ForegroundColor Cyan
Write-Host "   nvidia-smi   (one-time check)" -ForegroundColor Gray
Write-Host "   while(1) { nvidia-smi | Select-Object -First 20; sleep 1; clear }" -ForegroundColor Gray
Write-Host ""

# Start the hybrid server
Write-Host "Starting server..." -ForegroundColor Yellow
Write-Host ""

opendataloader-pdf-hybrid --port 5002 --device cuda

Write-Host ""
Write-Host "Server stopped." -ForegroundColor Yellow
