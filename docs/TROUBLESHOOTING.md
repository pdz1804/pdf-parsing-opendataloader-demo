# Troubleshooting Guide

## Common Issues & Solutions

### Backend Won't Start

**Problem:** `Connection refused` or `Address already in use`

**Solution:**

```powershell
# Windows - Find and kill process on port 8000
netstat -ano | findstr :8000
taskkill /PID <PID> /F

# macOS/Linux
lsof -i :8000
kill -9 <PID>
```

Then restart the backend:
```bash
python -m uvicorn main:app --reload --port 8000
```

---

### Frontend Won't Start

**Problem:** `Port 5173 already in use` or `Module not found`

**Solution:**

```bash
# Kill process on 5173
netstat -ano | findstr :5173
taskkill /PID <PID> /F

# Clear npm cache and reinstall
npm cache clean --force
npm install
npm run dev
```

---

### Dependency Installation Fails

**Problem:** `pip install` or `npm install` fails

**Backend:**
```bash
# Upgrade pip
python -m pip install --upgrade pip

# Reinstall dependencies
pip install -r requirements.txt

# If still fails, use Python 3.9+
python --version
```

**Frontend:**
```bash
# Use legacy peer deps
npm install --legacy-peer-deps

# Clear cache
npm cache clean --force
npm install
```

---

### Java Not Found

**Problem:** `java: command not found` or opendataloader fails

**Solution:**

1. **Check Java version:**
   ```bash
   java -version
   ```

2. **Install Java 11+ if needed:**
   - Download from https://www.java.com
   - Or use package manager:
     ```bash
     # macOS
     brew install openjdk@11
     
     # Linux (Ubuntu/Debian)
     sudo apt-get install openjdk-11-jdk
     
     # Windows
     # Download installer from java.com
     ```

3. **Set JAVA_HOME (if needed):**
   ```bash
   # Windows
   set JAVA_HOME=C:\Program Files\Java\jdk-11.0.x
   
   # macOS/Linux
   export JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-11.0.x.jdk/Contents/Home
   ```

---

### PDF Not Rendering in Viewer

**Problem:** PDF shows blank or doesn't load

**Solutions:**

1. **Check backend is running:**
   - Visit http://localhost:8000/health
   - Should see: `{"status":"ok",...}`

2. **Check browser console (F12):**
   - Look for error messages
   - Check Network tab for failed requests

3. **Verify PDF file:**
   - Try uploading a different PDF
   - Ensure file is valid (not corrupted)

4. **Clear browser cache:**
   ```
   Ctrl+Shift+Delete (or Cmd+Shift+Delete on Mac)
   Clear all data, reload page
   ```

5. **Check CORS headers:**
   - Backend should allow localhost:5173
   - See `backend/main.py` lines 42-48

---

### Processing Fails or Hangs

**Problem:** "Processing error" or file gets stuck processing

**Solutions:**

1. **Check system resources:**
   ```powershell
   # Windows - Check memory/CPU
   tasklist /v
   
   # macOS/Linux
   top -l 1 | head -n 20
   ```

2. **Try smaller batch size:**
   ```
   Process URL: /api/process/file.pdf?batch_pages=5
   ```

3. **Check logs:**
   ```bash
   # Look for error messages in backend terminal
   # Check backend/results/ for temp files
   # Check backend/uploads/ for stuck files
   ```

4. **Reduce page count:**
   - Process files with fewer pages first
   - Large PDFs (100+ pages) may timeout
   - Increase batch size or processing time

5. **Restart processing:**
   - Delete the file
   - Upload again
   - Process with fewer pages

---

### "File Not Found" When Processing

**Problem:** Upload succeeds but process returns 404

**Solution:**

1. **Check file exists:**
   - List files: GET http://localhost:8000/api/files
   - Verify filename in response

2. **Case sensitivity:**
   - Ensure correct filename case
   - Use exact name from /api/files

3. **Clear and retry:**
   ```bash
   # Delete backend/uploads/* and backend/results/*
   # Upload file again
   # Process immediately
   ```

---

### Results Show Null/Empty Values

**Problem:** JSON shows `null` for metadata or fields

**Expected Behavior:**

Some fields may be `null` if not present in PDF:
- `author` - Only if PDF has author metadata
- `title` - Only if PDF has title metadata
- `creation date` - Only if PDF has creation date
- `modification date` - Only if PDF has modification date

These are now removed from output (not shown as null).

---

### High Memory Usage

**Problem:** Process uses lots of RAM or crashes

**Solutions:**

1. **Reduce batch size:**
   ```
   ?batch_pages=5  (instead of 10)
   ```

2. **Close other applications:**
   - Free up system RAM
   - Disable browser extensions

3. **Upgrade hardware:**
   - More RAM needed for large PDFs
   - SSD for faster temp file access

4. **Process smaller files:**
   - Split large PDFs into chunks
   - Process each chunk separately

---

### Port Already in Use (macOS/Linux)

**Problem:** Port 8000 or 5173 already in use

**Solution:**

```bash
# Find process using port
lsof -i :8000
lsof -i :5173

# Kill the process
kill -9 <PID>

# Or use different ports
python -m uvicorn main:app --port 8001
npm run dev -- --port 5174
```

---

### Browser Won't Connect to Backend

**Problem:** `Failed to fetch` or `CORS error`

**Solutions:**

1. **Verify backend is running:**
   ```bash
   curl http://localhost:8000/health
   ```

2. **Check CORS configuration:**
   - Edit `backend/main.py` lines 42-48
   - Verify frontend URL is in `allow_origins`

3. **Firewall settings:**
   - Ensure localhost is allowed
   - Check Windows Firewall settings
   - Allow Python.exe in firewall

4. **Network access:**
   - Use http://127.0.0.1:8000 if localhost fails
   - Don't use VPN/proxy for localhost

---

### Screenshot Feature Not Working

**Problem:** Image capture fails or command not found

**Solution:**

```bash
# Install playwright
python -m playwright install chromium
python -m playwright install-deps chromium

# Run screenshot script
python capture_screenshots.py
```

---

### API Returns 500 Error

**Problem:** `Internal Server Error` response

**Solutions:**

1. **Check backend logs:**
   - Look for error stack trace in terminal
   - Note the error message

2. **Common causes:**
   - Java not installed (opendataloader error)
   - Corrupted PDF file
   - Out of disk space
   - Permission issues

3. **Try processing different PDF:**
   - Rules out file corruption

4. **Check disk space:**
   ```bash
   # Windows
   dir C:\
   
   # macOS/Linux
   df -h
   ```

---

## Getting Help

### Check These Resources

1. **API Documentation:** http://localhost:8000/docs
2. **Backend Logs:** Check terminal running uvicorn
3. **Frontend Console:** Browser F12 → Console tab
4. **Error Messages:** Screenshot the exact error
5. **File Logs:** Check `backend/uploads/` and `backend/results/`

### Debug Mode

**Enable verbose logging:**

```bash
# Backend
export DEBUG=1
python -m uvicorn main:app --reload

# Frontend
# Open DevTools (F12) → Console tab
# Check for any errors
```

### Still Stuck?

1. Note the exact error message
2. Check what step fails (upload, process, view?)
3. Try with a simple test PDF first
4. Review SETUP.md for configuration
5. Verify system meets requirements (Python 3.8+, Java 11+, Node 14+)
