# Features & Capabilities

## Core Features

### 1. PDF Upload

- **Drag & Drop** - Drop PDFs directly into the upload zone
- **Browse** - Click to select files from your computer
- **Batch Upload** - Upload multiple PDFs at once
- **Size Support** - Handle PDFs from 1 KB to 1 GB+
- **Real-time Status** - See upload progress and confirmation

### 2. PDF Processing

- **Multiple Modes:**
  - **Fast Mode** - Quick extraction (default)
  - **Hybrid Mode** - Complex tables and nested structures
  - **OCR Mode** - Scanned PDFs and image-based content

- **Batching Support** - Process large PDFs in batches for GPU optimization
- **Page Range** - Process specific page counts
- **Automatic Extraction** - Extract text, tables, images, formulas
- **Metadata Extraction** - Author, title, creation date, modification date

### 3. PDF Viewer

- **Interactive Display** - Zoom and pan support
- **Page Navigation** - Jump between pages
- **Bounding Boxes** - Color-coded element overlays
- **Element Highlighting** - Click elements to see details
- **Live Statistics** - Element count by type

### 4. Results Inspector

- **Full JSON View** - Complete extraction results
- **Formatted Display** - Pretty-printed JSON structure
- **Element List** - Browse all extracted elements
- **Search/Filter** - Find elements by type or content
- **Copy to Clipboard** - Export results easily

### 5. File Management

- **List Files** - See all uploaded PDFs
- **Processing Status** - Track which files are being processed
- **Results Cache** - Store extraction results
- **Delete Files** - Remove PDFs and their results
- **Auto-cleanup** - Temporary batch files cleaned automatically

## Color-Coded Elements

Elements are color-coded for easy identification:

| Element | Color | RGB |
|---------|-------|-----|
| Heading | Blue | #3B82F6 |
| Paragraph | Green | #10B981 |
| Table | Orange | #F59E0B |
| Caption | Purple | #8B5CF6 |
| List | Teal | #14B8A6 |
| Image | Pink | #EC4899 |
| Formula | Yellow | #FBBF24 |

## Extraction Capabilities

### Text Elements

- Full text extraction
- Font information (family, size, weight)
- Text styling (bold, italic, underline)
- Character-level positioning
- Line and paragraph boundaries

### Tables

- Cell content extraction
- Row and column detection
- Merged cell handling
- Header row identification
- Table structure preservation

### Images

- Image detection and location
- Bounding box coordinates
- Image type identification
- Alt text extraction (if available)
- Embedded image extraction

### Lists

- Ordered (numbered) lists
- Unordered (bullet) lists
- Nested list structures
- Item text extraction
- List hierarchy preservation

### Formulas

- Mathematical equation detection
- Formula text representation
- Equation location and size
- Nested formula support

### Metadata

- Document title
- Document author
- Creation date
- Modification date
- Page count
- Document properties

## Performance Features

### GPU Optimization

- **4GB VRAM Support** - Optimized for limited GPU memory
- **Batch Processing** - Process PDFs in page batches
- **Memory Management** - Automatic cleanup between batches
- **Configurable Batching** - Set batch sizes for your hardware

### Processing Speed

- **Fast Mode:** 60+ pages/second
- **Typical Single Page:** < 2 seconds
- **Batch Processing:** Automatic memory optimization
- **Parallel Processing:** Future support for multi-GPU

### Memory Efficiency

- **Backend:** ~200 MB base + per-batch allocation
- **Frontend:** ~150 MB for UI and PDF viewer
- **Results Caching:** Avoid reprocessing files
- **Temporary File Cleanup:** Automatic removal of batch files

## UI Features

### Three-Panel Layout

```
┌─────────────────────────────────────────────────────────┐
│  Upload | File List | Process | Delete                  │
├──────────────┬──────────────────────┬──────────────────┤
│              │                      │                  │
│   LEFT       │      CENTER          │      RIGHT       │
│   (300px)    │    (flexible)        │     (360px)      │
│              │                      │                  │
│ • File List  │ • PDF Pages          │ • Legend         │
│ • Status     │ • Bounding Boxes     │ • Elements       │
│ • Upload     │ • Interactive        │ • Full JSON      │
│ • Controls   │   Selection          │ • Statistics     │
│              │                      │                  │
└──────────────┴──────────────────────┴──────────────────┘
```

### Interactive Components

- **File List** - Sortable, filterable file display
- **Thumbnail Previews** - Quick visual identification
- **Progress Bar** - See processing progress
- **Status Indicators** - Visual status for each file
- **Delete Confirmation** - Prevent accidental deletion

### PDF Viewer

- **Page Navigation** - First, previous, next, last buttons
- **Current Page Display** - Show page number and total
- **Zoom Controls** - Scale up/down for better visibility
- **Fit to Width** - Auto-fit page to window width
- **Rotation** - Rotate pages for better viewing

### Results Panel

- **Tab Navigation** - Switch between view modes
- **Element Type Filter** - Show only specific element types
- **Element Count** - Statistics by type
- **JSON Viewer** - Pretty-printed, searchable JSON
- **Copy Functions** - Export individual elements or full results

## Advanced Features

### Batch Processing

For large PDFs (> 10 pages):
- Automatic splitting into batches
- Processing each batch independently
- Merging results with page offset adjustment
- Transparent to the user

### Hybrid Mode

- Dynamic page analysis
- Falls back to advanced processing as needed
- Balance between speed and accuracy
- Configurable behavior (auto/full)

### Custom Color Scheme

Edit element colors in `frontend/src/components/PDFViewer.jsx`:

```javascript
const TYPE_COLORS = {
  Paragraph: 'rgba(16, 185, 129, 0.3)',    // Green
  Heading: 'rgba(59, 130, 246, 0.3)',      // Blue
  Table: 'rgba(245, 158, 11, 0.3)',        // Orange
  // ... customize as needed
};
```

## Browser Support

- **Chrome** 90+
- **Firefox** 88+
- **Safari** 14+
- **Edge** 90+

## Deployment Ready

- **Production Grade** - Tested and optimized
- **Docker Support** - Container deployment ready
- **Scalable** - Handles multiple concurrent uploads
- **Monitoring** - Health check endpoints
- **Error Handling** - Comprehensive error messages

## Future Enhancements

Potential features for future versions:

- [ ] Real-time collaborative editing
- [ ] Advanced search across all extracted content
- [ ] Export to multiple formats (DOCX, MARKDOWN, CSV)
- [ ] Custom extraction profiles
- [ ] API key authentication
- [ ] Multi-user support with permissions
- [ ] Document versioning
- [ ] Bulk processing with queue management
