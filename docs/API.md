# API Reference

All API endpoints are available at `http://localhost:8000`

Interactive documentation (Swagger UI) available at `http://localhost:8000/docs`

## File Management

### Upload Files

**Endpoint:** `POST /api/upload`

Upload one or more PDF files to the system.

**Request:**
```bash
curl -F "files=@document.pdf" http://localhost:8000/api/upload
```

**Response:**
```json
{
  "uploaded": [
    {
      "filename": "document.pdf",
      "size": 1024000,
      "status": "idle"
    }
  ],
  "errors": [],
  "count": 1
}
```

---

### List Files

**Endpoint:** `GET /api/files`

Get list of all uploaded PDF files and their processing status.

**Request:**
```bash
curl http://localhost:8000/api/files
```

**Response:**
```json
{
  "files": [
    {
      "filename": "document.pdf",
      "size": 1024000,
      "uploaded_at": "2025-05-11T23:00:00",
      "status": "idle",
      "has_results": false
    }
  ],
  "count": 1
}
```

---

### Delete File

**Endpoint:** `DELETE /api/files/{filename}`

Delete an uploaded PDF and its results.

**Request:**
```bash
curl -X DELETE http://localhost:8000/api/files/document.pdf
```

**Response:**
```json
{
  "status": "deleted",
  "filename": "document.pdf"
}
```

---

## Processing

### Process PDF

**Endpoint:** `POST /api/process/{filename}`

Process a PDF and extract structured data.

**Parameters:**
- `mode` (optional): `fast` | `hybrid` | `ocr` (default: `fast`)
- `hybrid_mode` (optional): `auto` | `full` (default: `auto`)
- `batch_pages` (optional): Pages per batch (default: 10)

**Request:**
```bash
curl -X POST "http://localhost:8000/api/process/document.pdf?mode=hybrid&batch_pages=10"
```

**Response:**
```json
{
  "status": "completed",
  "filename": "document.pdf",
  "mode": "hybrid",
  "batch_pages": 10,
  "processed_at": "2025-05-11T23:15:00",
  "data": {
    "file name": "document.pdf",
    "number of pages": 5,
    "author": "John Doe",
    "title": "Sample Document",
    "kids": [...]
  }
}
```

**Processing Modes:**

| Mode | Use Case |
|------|----------|
| `fast` | Quick extraction, basic documents |
| `hybrid` | Complex tables, nested structures |
| `ocr` | Scanned PDFs, images with text |

---

### Get Results

**Endpoint:** `GET /api/results/{filename}`

Retrieve the full extraction results for a processed file.

**Request:**
```bash
curl http://localhost:8000/api/results/document.pdf
```

**Response:**
```json
{
  "status": "success",
  "filename": "document.pdf",
  "data": {
    "file name": "document.pdf",
    "number of pages": 5,
    "author": null,
    "title": null,
    "kids": [
      {
        "type": "Paragraph",
        "text": "Sample text...",
        "page number": 1,
        "bounding box": [0, 0, 100, 50]
      }
    ]
  }
}
```

---

### Get Processing Status

**Endpoint:** `GET /api/status/{filename}`

Check the processing status of a file.

**Request:**
```bash
curl http://localhost:8000/api/status/document.pdf
```

**Response:**
```json
{
  "filename": "document.pdf",
  "status": "done"
}
```

**Status Values:**
- `idle` - Not yet processed
- `processing` - Currently being processed
- `done` - Successfully completed
- `error` - Processing failed

---

## Utilities

### Serve PDF

**Endpoint:** `GET /uploads/{filename}`

Download or view the uploaded PDF file.

**Request:**
```bash
curl http://localhost:8000/uploads/document.pdf --output document.pdf
```

---

### Health Check

**Endpoint:** `GET /health`

Check if the API is running.

**Request:**
```bash
curl http://localhost:8000/health
```

**Response:**
```json
{
  "status": "ok",
  "timestamp": "2025-05-11T23:20:00"
}
```

---

### Root Endpoint

**Endpoint:** `GET /`

Get API information.

**Request:**
```bash
curl http://localhost:8000/
```

**Response:**
```json
{
  "message": "OpenDataLoader PDF Demo API",
  "version": "1.0",
  "docs": "/docs",
  "health": "/health"
}
```

---

## Response Format

### Success Response

```json
{
  "status": "success",
  "data": {
    "file name": "string",
    "number of pages": 0,
    "author": "string or null",
    "title": "string or null",
    "creation date": "string or null",
    "modification date": "string or null",
    "kids": [
      {
        "type": "string",
        "text": "string",
        "page number": 0,
        "bounding box": [x, y, width, height]
      }
    ]
  }
}
```

### Error Response

```json
{
  "detail": "Error message describing what went wrong"
}
```

---

## Extraction Output

### Element Types

Elements extracted from PDFs can be:

| Type | Description |
|------|-------------|
| `Heading` | Title and section headings |
| `Paragraph` | Body text and paragraphs |
| `Table` | Data tables with rows and cells |
| `List` | Bullet and numbered lists |
| `Image` | Figures and pictures |
| `Caption` | Figure captions and image text |
| `Formula` | Mathematical equations |

### Bounding Box Format

All elements include bounding box coordinates:

```json
{
  "bounding box": [x, y, width, height]
}
```

Where:
- `x` - Left position (0-based)
- `y` - Top position (0-based)
- `width` - Element width in pixels
- `height` - Element height in pixels

---

## Rate Limiting

Currently no rate limiting is enforced. For production use, consider adding rate limiting middleware.

---

## CORS

The API allows cross-origin requests from:
- `http://localhost:5173`
- `http://127.0.0.1:5173`

For production, update these origins in `backend/main.py`.
