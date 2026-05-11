#!/usr/bin/env python3
"""
OpenDataLoader PDF - FastAPI Backend
Handles PDF uploads, processing, and JSON extraction
"""

import os
import json
import asyncio
from pathlib import Path
from datetime import datetime
from typing import Dict, List

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.responses import JSONResponse, FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.middleware.cors import CORSMiddleware
import opendataloader_pdf
from pypdf import PdfReader, PdfWriter
import tempfile
import shutil

# GPU Memory Optimization for 4GB VRAM
os.environ['PYTORCH_CUDA_ALLOC_CONF'] = 'expandable_segments:True'
os.environ['CUDA_LAUNCH_BLOCKING'] = '1'

# Setup directories
BASE_DIR = Path(__file__).parent
UPLOADS_DIR = BASE_DIR / "uploads"
RESULTS_DIR = BASE_DIR / "results"

UPLOADS_DIR.mkdir(exist_ok=True)
RESULTS_DIR.mkdir(exist_ok=True)

# Processing status (in-memory)
processing_status: Dict[str, str] = {}

# FastAPI app
app = FastAPI(title="OpenDataLoader PDF Demo", version="1.0")

# CORS - Allow frontend on localhost:5173
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve static files (uploads and frontend)
app.mount("/uploads", StaticFiles(directory=UPLOADS_DIR), name="uploads")


@app.get("/health")
async def health():
    """Health check endpoint"""
    return {"status": "ok", "timestamp": datetime.now().isoformat()}


@app.post("/api/upload")
async def upload_files(files: List[UploadFile] = File(...)):
    """
    Upload one or more PDF files.
    Returns list of uploaded filenames.
    """
    uploaded = []
    errors = []

    for file in files:
        try:
            if not file.filename.endswith(".pdf"):
                errors.append(f"{file.filename}: Not a PDF file")
                continue

            filepath = UPLOADS_DIR / file.filename
            contents = await file.read()

            with open(filepath, "wb") as f:
                f.write(contents)

            uploaded.append({
                "filename": file.filename,
                "size": len(contents),
                "status": "idle"
            })
            processing_status[file.filename] = "idle"

        except Exception as e:
            errors.append(f"{file.filename}: {str(e)}")

    return {
        "uploaded": uploaded,
        "errors": errors,
        "count": len(uploaded)
    }


@app.get("/api/files")
async def list_files():
    """List all uploaded PDF files"""
    files = []

    for filepath in sorted(UPLOADS_DIR.glob("*.pdf")):
        stat = filepath.stat()
        status = processing_status.get(filepath.name, "idle")

        # Check if results exist
        results_file = RESULTS_DIR / f"{filepath.stem}.json"
        has_results = results_file.exists()

        files.append({
            "filename": filepath.name,
            "size": stat.st_size,
            "uploaded_at": datetime.fromtimestamp(stat.st_mtime).isoformat(),
            "status": status,
            "has_results": has_results
        })

    return {"files": files, "count": len(files)}


@app.delete("/api/files/{filename}")
async def delete_file(filename: str):
    """
    Delete an uploaded file and its results.

    When a PDF is deleted, this also removes:
    - The uploaded PDF file from /uploads
    - The corresponding results JSON from /results (name.json)
    - The file's processing status
    """
    filepath = UPLOADS_DIR / filename
    results_file = RESULTS_DIR / f"{Path(filename).stem}.json"

    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File not found")

    try:
        # Delete the PDF file
        filepath.unlink()

        # Delete the corresponding results file (e.g., "doc.pdf" → "doc.json")
        if results_file.exists():
            results_file.unlink()

        # Clean up processing status
        if filename in processing_status:
            del processing_status[filename]

        return {"status": "deleted", "filename": filename}

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


def split_pdf_into_batch(pdf_path: str, batch_num: int, batch_size: int) -> str:
    """
    Extract a single batch of pages from a PDF.
    
    Args:
        pdf_path: Path to the source PDF
        batch_num: Batch number (0-indexed)
        batch_size: Pages per batch
    
    Returns:
        Path to temporary batch PDF file
    """
    try:
        reader = PdfReader(pdf_path)
        total_pages = len(reader.pages)
        
        start_idx = batch_num * batch_size
        end_idx = min((batch_num + 1) * batch_size, total_pages)
        
        if start_idx >= total_pages:
            return None
        
        writer = PdfWriter()
        for page_idx in range(start_idx, end_idx):
            writer.add_page(reader.pages[page_idx])
        
        # Create temp file for this batch
        batch_file = tempfile.NamedTemporaryFile(
            suffix=".pdf",
            delete=False,
            dir=str(UPLOADS_DIR)
        )
        batch_file.close()
        
        with open(batch_file.name, "wb") as f:
            writer.write(f)
        
        return batch_file.name
    except Exception as e:
        raise Exception(f"Failed to split PDF: {str(e)}")


def extract_pdf_metadata(pdf_path: str) -> dict:
    """
    Extract metadata from PDF using PyPDF.

    Args:
        pdf_path: Path to the PDF file

    Returns:
        Dict with metadata (author, title, creation_date, modification_date)
    """
    metadata = {
        "author": None,
        "title": None,
        "creation date": None,
        "modification date": None
    }

    try:
        reader = PdfReader(pdf_path)
        if reader.metadata:
            metadata["author"] = reader.metadata.get("/Author")
            metadata["title"] = reader.metadata.get("/Title")
            metadata["creation date"] = reader.metadata.get("/CreationDate")
            metadata["modification date"] = reader.metadata.get("/ModDate")
    except Exception as e:
        print(f"[METADATA] Warning: Failed to extract metadata: {str(e)}")

    return metadata


def merge_batch_results(batch_results: List[dict], total_pages: int, batch_size: int, pdf_metadata: dict = None) -> dict:
    """
    Merge JSON results from multiple PDF batches into a single document.
    Adjusts page numbers to account for batch offsets.

    Args:
        batch_results: List of result dicts from each batch
        total_pages: Total number of pages in the original document
        batch_size: Number of pages per batch (used to calculate offsets)
        pdf_metadata: PDF metadata dict (author, title, dates)

    Returns:
        Merged JSON result with all elements and corrected page numbers
    """
    if not batch_results:
        return {"kids": [], "number of pages": 0}

    if pdf_metadata is None:
        pdf_metadata = {
            "author": None,
            "title": None,
            "creation date": None,
            "modification date": None
        }

    # Start with metadata from first batch, then override with extracted PDF metadata
    merged = {
        "file name": batch_results[0].get("file name", ""),
        "number of pages": total_pages,
        "author": pdf_metadata.get("author") or batch_results[0].get("author"),
        "title": pdf_metadata.get("title") or batch_results[0].get("title"),
        "creation date": pdf_metadata.get("creation date") or batch_results[0].get("creation date"),
        "modification date": pdf_metadata.get("modification date") or batch_results[0].get("modification date"),
        "kids": []
    }
    
    # Combine all elements from each batch, adjusting page numbers
    for batch_idx, batch_result in enumerate(batch_results):
        if isinstance(batch_result, dict) and "kids" in batch_result:
            page_offset = batch_idx * batch_size
            
            print(f"[BATCH] Batch {batch_idx}: page_offset={page_offset}, original pages in this batch:")
            
            # Debug: show original page numbers
            page_nums_before = set()
            for el in batch_result.get("kids", []):
                if "page number" in el:
                    page_nums_before.add(el["page number"])
            print(f"[BATCH]   Page numbers before: {sorted(page_nums_before)}")
            
            # Adjust page numbers for all elements in this batch
            for element in batch_result["kids"]:
                if isinstance(element, dict):
                    # Adjust the page number
                    if "page number" in element:
                        original_page = element["page number"]
                        element["page number"] = original_page + page_offset
                
                # Recursively adjust page numbers in nested elements
                if "kids" in element:
                    adjust_page_numbers(element["kids"], page_offset)
            
            # Debug: show adjusted page numbers
            page_nums_after = set()
            for el in batch_result.get("kids", []):
                if "page number" in el:
                    page_nums_after.add(el["page number"])
            print(f"[BATCH]   Page numbers after: {sorted(page_nums_after)}")
            
            # Append all elements from this batch
            merged["kids"].extend(batch_result["kids"])
    
    return merged


def clean_null_values(obj):
    """
    Recursively clean null values from JSON.
    Removes keys with null values instead of including them.

    Args:
        obj: Dict, list, or primitive value to clean

    Returns:
        Cleaned object with null values removed
    """
    if isinstance(obj, dict):
        return {k: clean_null_values(v) for k, v in obj.items() if v is not None}
    elif isinstance(obj, list):
        return [clean_null_values(item) for item in obj]
    else:
        return obj


def adjust_page_numbers(elements: List[dict], page_offset: int):
    """
    Recursively adjust page numbers in nested elements, including table cells and list items.
    
    Args:
        elements: List of elements to adjust
        page_offset: Number of pages to add to each page number
    """
    for element in elements:
        if isinstance(element, dict):
            # Adjust page number if present
            if "page number" in element:
                element["page number"] = element["page number"] + page_offset
            
            # Recursively process nested kids
            if "kids" in element:
                adjust_page_numbers(element["kids"], page_offset)
            
            # Also adjust page numbers in table rows and cells
            if "rows" in element and isinstance(element["rows"], list):
                for row in element["rows"]:
                    if isinstance(row, dict):
                        if "cells" in row and isinstance(row["cells"], list):
                            for cell in row["cells"]:
                                if isinstance(cell, dict):
                                    # Adjust cell page number
                                    if "page number" in cell:
                                        cell["page number"] = cell["page number"] + page_offset
                                    # Recursively adjust in cell kids
                                    if "kids" in cell:
                                        adjust_page_numbers(cell["kids"], page_offset)
            
            # Also adjust page numbers in list items
            if "list items" in element and isinstance(element["list items"], list):
                adjust_page_numbers(element["list items"], page_offset)


def process_pdf_with_batching(
    filepath: Path,
    mode: str,
    hybrid_mode: str,
    batch_pages: int,
    results_file: Path
) -> dict:
    """
    Process a PDF file with page batching for GPU memory optimization.

    Args:
        filepath: Path to the PDF file
        mode: Processing mode (fast, hybrid, ocr)
        hybrid_mode: Hybrid mode (auto, full)
        batch_pages: Number of pages per batch
        results_file: Path where final results will be saved

    Returns:
        Final merged JSON result
    """
    reader = PdfReader(str(filepath))
    total_pages = len(reader.pages)

    # Extract PDF metadata upfront
    pdf_metadata = extract_pdf_metadata(str(filepath))
    print(f"[METADATA] Extracted: author={pdf_metadata['author']}, title={pdf_metadata['title']}")

    print(f"[BATCH] Processing {total_pages} pages with batch_size={batch_pages}")
    
    # If file is small enough, process in one go
    if total_pages <= batch_pages:
        process_kwargs = {
            "input_path": [str(filepath)],
            "output_dir": str(RESULTS_DIR),
            "format": "json"
        }

        if mode == "hybrid":
            process_kwargs["hybrid"] = "docling-fast"
            process_kwargs["hybrid_mode"] = hybrid_mode
        elif mode == "ocr":
            process_kwargs["hybrid"] = "docling-fast"
            process_kwargs["force_ocr"] = True

        opendataloader_pdf.convert(**process_kwargs)

        if results_file.exists():
            with open(results_file, "r", encoding="utf-8") as f:
                result = json.load(f)
                # Inject extracted metadata
                result["author"] = pdf_metadata.get("author") or result.get("author")
                result["title"] = pdf_metadata.get("title") or result.get("title")
                result["creation date"] = pdf_metadata.get("creation date") or result.get("creation date")
                result["modification date"] = pdf_metadata.get("modification date") or result.get("modification date")
                # Clean null values
                result = clean_null_values(result)
                return result
        return {"kids": []}
    
    # Process in batches
    batch_results = []
    num_batches = (total_pages + batch_pages - 1) // batch_pages
    print(f"[BATCH] Splitting into {num_batches} batches")
    
    for batch_num in range(num_batches):
        print(f"[BATCH] Processing batch {batch_num + 1}/{num_batches}")
        # Split PDF for this batch
        batch_pdf_path = split_pdf_into_batch(str(filepath), batch_num, batch_pages)
        if not batch_pdf_path:
            break
        
        try:
            # Create temp results directory for this batch
            temp_results_dir = tempfile.mkdtemp(dir=str(RESULTS_DIR))
            
            # Process this batch
            process_kwargs = {
                "input_path": [batch_pdf_path],
                "output_dir": temp_results_dir,
                "format": "json"
            }
            
            if mode == "hybrid":
                process_kwargs["hybrid"] = "docling-fast"
                process_kwargs["hybrid_mode"] = hybrid_mode
            elif mode == "ocr":
                process_kwargs["hybrid"] = "docling-fast"
                process_kwargs["force_ocr"] = True
            
            opendataloader_pdf.convert(**process_kwargs)
            
            # Find the result file - search all subdirs for any .json
            batch_result_file = None
            print(f"[BATCH] Searching for results in: {temp_results_dir}")
            
            if Path(temp_results_dir).exists():
                # Recursively search for JSON files
                json_files = list(Path(temp_results_dir).rglob("*.json"))
                print(f"[BATCH] Found {len(json_files)} JSON files")
                
                if json_files:
                    batch_result_file = json_files[0]  # Take the first one
                    print(f"[BATCH] Using: {batch_result_file}")
            
            if batch_result_file and batch_result_file.exists():
                print(f"[BATCH] Loading result from: {batch_result_file}")
                with open(batch_result_file, "r", encoding="utf-8") as f:
                    batch_result = json.load(f)
                    batch_results.append(batch_result)
                    kids_count = len(batch_result.get("kids", []))
                    print(f"[BATCH] Loaded batch {batch_num + 1}: {kids_count} elements")
            else:
                print(f"[BATCH] WARNING: No result file found in {temp_results_dir}")
            
            # Clean up temp results directory
            shutil.rmtree(temp_results_dir, ignore_errors=True)
            
        finally:
            # Clean up batch PDF
            if Path(batch_pdf_path).exists():
                Path(batch_pdf_path).unlink()
    
    print(f"[BATCH] Merging {len(batch_results)} batch results")

    # Merge all batch results (with page number adjustment)
    merged_result = merge_batch_results(batch_results, total_pages, batch_pages, pdf_metadata)
    
    print(f"[BATCH] Merged result has {len(merged_result.get('kids', []))} total elements")

    # Clean up null values from final result
    merged_result = clean_null_values(merged_result)

    # Save merged result to final location
    with open(results_file, "w", encoding="utf-8") as f:
        json.dump(merged_result, f, indent=2)

    print(f"[BATCH] Saved final result to: {results_file}")

    return merged_result


@app.post("/api/process/{filename}")
async def process_file(filename: str, mode: str = "fast", hybrid_mode: str = "auto", batch_pages: int = 10):
    """
    Process a PDF file with GPU memory optimization for 4GB VRAM.

    Modes:
    - fast: Default fast processing
    - hybrid: Complex tables and nested structures
    - ocr: For scanned/image-based PDFs with OCR

    Hybrid modes:
    - auto: Dynamic triage (default)
    - full: Skip triage, all pages to backend

    Parameters:
    - batch_pages: Process N pages at a time (default 10 for 4GB GPU)
      Lower = safer but slower. Set higher if you have more VRAM.

    Returns the full JSON extraction result.
    """
    filepath = UPLOADS_DIR / filename
    results_file = RESULTS_DIR / f"{Path(filename).stem}.json"

    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File not found")

    # Validate hybrid_mode parameter
    valid_hybrid_modes = ["auto", "full"]
    if hybrid_mode not in valid_hybrid_modes:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid hybrid_mode '{hybrid_mode}'. Supported values: {', '.join(valid_hybrid_modes)}"
        )

    try:
        processing_status[filename] = "processing"

        # Process with batching for GPU memory optimization
        result_data = process_pdf_with_batching(
            filepath=filepath,
            mode=mode,
            hybrid_mode=hybrid_mode,
            batch_pages=batch_pages,
            results_file=results_file
        )

        processing_status[filename] = "done"

        return {
            "status": "completed",
            "filename": filename,
            "mode": mode,
            "batch_pages": batch_pages,
            "processed_at": datetime.now().isoformat(),
            "data": result_data
        }

    except Exception as e:
        processing_status[filename] = "error"
        raise HTTPException(
            status_code=500,
            detail=f"Processing failed: {str(e)}"
        )


@app.get("/api/results/{filename}")
async def get_results(filename: str):
    """Get the full JSON extraction results for a file"""
    stem = Path(filename).stem
    results_file = RESULTS_DIR / f"{stem}.json"

    if not results_file.exists():
        raise HTTPException(status_code=404, detail="Results not found. Process the file first.")

    try:
        with open(results_file, "r", encoding="utf-8") as f:
            result_data = json.load(f)

        return {
            "status": "success",
            "filename": filename,
            "data": result_data  # FULL JSON
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/status/{filename}")
async def get_status(filename: str):
    """Get the processing status of a file"""
    return {
        "filename": filename,
        "status": processing_status.get(filename, "unknown")
    }


@app.get("/uploads/{filename}")
async def serve_pdf(filename: str):
    """Serve PDF file for in-browser viewing"""
    filepath = UPLOADS_DIR / filename

    if not filepath.exists():
        raise HTTPException(status_code=404, detail="File not found")

    return FileResponse(
        filepath,
        media_type="application/pdf",
        filename=filename
    )


@app.get("/")
async def root():
    """Root endpoint - redirect to frontend"""
    return {
        "message": "OpenDataLoader PDF Demo API",
        "version": "1.0",
        "docs": "/docs",
        "health": "/health"
    }


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
