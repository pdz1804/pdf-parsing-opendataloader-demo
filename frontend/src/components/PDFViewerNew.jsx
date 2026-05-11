import React, { useState, useEffect, useRef } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const TYPE_COLORS = {
  heading: { bg: 'rgba(59,130,246,0.15)', border: '#3b82f6', label: 'Heading' },
  paragraph: { bg: 'rgba(34,197,94,0.10)', border: '#22c55e', label: 'Paragraph' },
  caption: { bg: 'rgba(168,85,247,0.15)', border: '#a855f7', label: 'Caption' },
  table: { bg: 'rgba(249,115,22,0.12)', border: '#f97316', label: 'Table' },
  list: { bg: 'rgba(20,184,166,0.12)', border: '#14b8a6', label: 'List' },
  image: { bg: 'rgba(244,63,94,0.12)', border: '#f43f5e', label: 'Image' },
  picture: { bg: 'rgba(244,63,94,0.12)', border: '#f43f5e', label: 'Image' },
};

function collectElements(kids, pageNum, depth = 0) {
  let result = [];
  for (const el of kids) {
    const elPageNum = el['page number'];
    
    // Only process elements that match this page number
    if (elPageNum === pageNum) {
      result.push(el);
      
      // Also check nested kids that might be on the same page
      if (el['kids']) {
        result.push(...collectElements(el['kids'], pageNum, depth + 1));
      }
      
      // Check list items
      if (el['list items']) {
        result.push(...collectElements(el['list items'], pageNum, depth + 1));
      }
    }
    // If element is on a different page, skip it entirely (don't recurse into its children)
  }
  return result;
}

function BoundingBox({ element, scale, pdfHeight, selectedElementId, onSelect, onPageChange }) {
  const bboxData = element['bounding box'];
  if (!bboxData || !Array.isArray(bboxData) || bboxData.length < 4) return null;

  const [left, bottom, right, top] = bboxData;
  const cssLeft = left * scale;
  const cssTop = (pdfHeight - top) * scale;
  const cssWidth = (right - left) * scale;
  const cssHeight = (top - bottom) * scale;

  const isSelected = selectedElementId === element['id'];
  const typeColor = TYPE_COLORS[element.type] || TYPE_COLORS.paragraph;

  return (
    <div
      onClick={() => {
        onSelect(element['id']);
        onPageChange(element['page number']);
      }}
      style={{
        position: 'absolute',
        left: `${cssLeft}px`,
        top: `${cssTop}px`,
        width: `${cssWidth}px`,
        height: `${cssHeight}px`,
        backgroundColor: typeColor.bg,
        border: `2px ${isSelected ? 'solid' : 'dashed'} ${typeColor.border}`,
        cursor: 'pointer',
        transition: 'all 0.2s',
        zIndex: isSelected ? 10 : 1,
      }}
      title={element.label}
    >
      {isSelected && (
        <div className="text-xs px-1.5 py-0.5 bg-blue-600 text-white rounded absolute -top-6 left-0 whitespace-nowrap font-medium">
          {element.type}
        </div>
      )}
    </div>
  );
}

function TableOfContents({ data, onPageJump }) {
  const [expanded, setExpanded] = useState({});

  function renderTOC(kids, depth = 0) {
    if (!kids || kids.length === 0) return null;

    return kids.map((item, idx) => {
      const hasChildren = item['kids'] && item['kids'].length > 0;
      const itemId = `${depth}-${idx}`;
      const isExpanded = expanded[itemId];
      const pageNum = item['page number'] || 1;
      const content = item['content'] || `${item['type'] || 'Item'} ${idx + 1}`;

      return (
        <div key={itemId}>
          <div
            className="flex items-start gap-1 py-1 px-2 hover:bg-gray-700 rounded cursor-pointer text-xs text-gray-300 hover:text-gray-100 transition"
            onClick={() => {
              onPageJump(pageNum);
              if (hasChildren) {
                setExpanded({ ...expanded, [itemId]: !isExpanded });
              }
            }}
          >
            {hasChildren && (
              <span
                className="text-gray-500 select-none"
                onClick={(e) => {
                  e.stopPropagation();
                  setExpanded({ ...expanded, [itemId]: !isExpanded });
                }}
              >
                {isExpanded ? '▼' : '▶'}
              </span>
            )}
            {!hasChildren && <span className="text-gray-500 w-4">•</span>}
            <span className="text-gray-300 flex-1 truncate">{content}</span>
            <span className="text-xs text-gray-500">{pageNum}</span>
          </div>
          {hasChildren && isExpanded && (
            <div className="ml-3 border-l border-gray-700">
              {renderTOC(item['kids'], depth + 1)}
            </div>
          )}
        </div>
      );
    });
  }

  return (
    <div className="h-full overflow-auto bg-gray-800">
      <div className="p-4">
        <h3 className="font-semibold text-gray-100 mb-3 text-sm">Document Contents</h3>
        <div className="space-y-0 text-xs">{renderTOC(data?.['kids'] || [])}</div>
      </div>
    </div>
  );
}

function ContinuousPageViewer({ pdfUrl, data, zoom, selectedElementId, onSelectElement, onCurrentPageChange }) {
  const containerRef = useRef(null);
  const pdfDocRef = useRef(null);
  const [pages, setPages] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadPDF = async () => {
      try {
        const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
        pdfDocRef.current = pdf;
        
        const pageCount = pdf.numPages;
        const loadedPages = [];
        
        // Render all pages
        for (let pageNum = 1; pageNum <= pageCount; pageNum++) {
          const page = await pdf.getPage(pageNum);
          loadedPages.push({ pageNum, page });
        }
        
        setPages(loadedPages);
        setIsLoading(false);
      } catch (error) {
        console.error('Error loading PDF:', error);
        setIsLoading(false);
      }
    };

    loadPDF();
  }, [pdfUrl]);

  const handleScroll = () => {
    if (!containerRef.current) return;
    
    const container = containerRef.current;
    const scrollTop = container.scrollTop;
    const containerHeight = container.clientHeight;
    
    // Find which page is currently visible
    const pageElements = container.querySelectorAll('[data-page-num]');
    let visiblePage = 1;
    
    pageElements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      
      if (rect.top < containerRect.top + containerHeight / 2 && rect.bottom > containerRect.top + containerHeight / 2) {
        visiblePage = parseInt(el.getAttribute('data-page-num'));
      }
    });
    
    setCurrentPage(visiblePage);
    onCurrentPageChange(visiblePage);
  };

  return (
    <div 
      ref={containerRef}
      onScroll={handleScroll}
      className="flex-1 overflow-auto bg-gray-900 p-6 flex flex-col items-center gap-8"
    >
      {isLoading ? (
        <div className="flex items-center justify-center h-full text-gray-300">
          <div className="text-center">
            <svg className="w-12 h-12 animate-spin mx-auto mb-3 text-blue-500" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0A8 8 0 1010 2a1 1 0 00-2 0v1a6 6 0 106 6 1 1 0 002 0 8 8 0 00-8-8A1 1 0 004.293 4.293z" clipRule="evenodd" />
            </svg>
            <p>Loading PDF pages...</p>
          </div>
        </div>
      ) : (
        pages.map((pageData) => (
          <PageRenderer
            key={pageData.pageNum}
            pageNum={pageData.pageNum}
            page={pageData.page}
            data={data}
            zoom={zoom}
            selectedElementId={selectedElementId}
            onSelectElement={onSelectElement}
          />
        ))
      )}
    </div>
  );
}

function PageRenderer({ pageNum, page, data, zoom, selectedElementId, onSelectElement }) {
  const containerRef = useRef(null);
  const canvasRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [pdfHeight, setPdfHeight] = useState(792);
  const [canvasWidth, setCanvasWidth] = useState(0);

  useEffect(() => {
    const renderPage = async () => {
      try {
        const viewport = page.getViewport({ scale: 1 });
        const maxWidth = Math.min(800, containerRef.current?.clientWidth || 800);
        const scaleToFit = maxWidth / viewport.width;
        const finalScale = scaleToFit * zoom;
        
        const scaledViewport = page.getViewport({ scale: finalScale });

        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = scaledViewport.width;
        canvas.height = scaledViewport.height;

        const context = canvas.getContext('2d');
        await page.render({ canvasContext: context, viewport: scaledViewport }).promise;

        setScale(finalScale);
        setCanvasWidth(scaledViewport.width);
        setPdfHeight(viewport.height);
      } catch (error) {
        console.error(`Error rendering page ${pageNum}:`, error);
      }
    };

    renderPage();
  }, [page, zoom, pageNum]);

  const elements = data ? collectElements(data['kids'] || [], pageNum) : [];

  return (
    <div
      ref={containerRef}
      data-page-num={pageNum}
      className="relative bg-white shadow-2xl flex-shrink-0"
      style={{ marginBottom: '24px' }}
    >
      <canvas ref={canvasRef} className="block" style={{ display: 'block', maxWidth: '100%', height: 'auto' }} />
      {elements.map((el, idx) => (
        <BoundingBox
          key={el['id'] ? `${el['id']}` : `${el.type}-${pageNum}-${idx}`}
          element={el}
          scale={scale}
          pdfHeight={pdfHeight}
          selectedElementId={selectedElementId}
          onSelect={onSelectElement}
          onPageChange={() => {}}
        />
      ))}
    </div>
  );
}

export default function PDFViewerNew({
  selectedFile,
  data,
  numPages,
  onNumPagesChange,
  selectedElementId,
  onSelectElement,
  showInspector,
  onToggleInspector,
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [debouncedZoom, setDebouncedZoom] = useState(1);
  const [showTOC, setShowTOC] = useState(false);
  const zoomTimeoutRef = useRef(null);

  useEffect(() => {
    if (zoomTimeoutRef.current) clearTimeout(zoomTimeoutRef.current);
    zoomTimeoutRef.current = setTimeout(() => {
      setDebouncedZoom(zoom);
    }, 150);
  }, [zoom]);

  useEffect(() => {
    const loadPDF = async () => {
      if (!selectedFile) {
        onNumPagesChange(0);
        return;
      }
      try {
        const pdfUrl = `/uploads/${encodeURIComponent(selectedFile)}`;
        const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
        onNumPagesChange(pdf.numPages);
        setCurrentPage(1);
      } catch (error) {
        console.error('Failed to load PDF:', error);
        onNumPagesChange(0);
      }
    };

    loadPDF();
  }, [selectedFile, onNumPagesChange]);

  if (!selectedFile) {
    return <div className="flex items-center justify-center h-full text-gray-500">Select a file to view</div>;
  }

  if (!data) {
    return <div className="flex items-center justify-center h-full text-gray-500">Process the file to see results</div>;
  }

  const pdfUrl = `/uploads/${encodeURIComponent(selectedFile)}`;

  return (
    <div className="flex flex-col h-full bg-gray-900">
      {/* Header with controls */}
      <div className="bg-gray-800 border-b border-gray-700 px-5 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-4">
          {/* Page Counter */}
          <span className="text-sm font-medium text-gray-300">
            Page <span className="text-white font-bold">{currentPage}</span> of <span className="text-white font-bold">{numPages}</span>
          </span>
        </div>

        {/* Zoom and Toggle Controls */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 bg-gray-700 rounded-md px-2 py-1.5">
            <button
              onClick={() => setZoom(Math.max(0.5, zoom - 0.1))}
              disabled={zoom <= 0.5}
              className="p-1 hover:bg-gray-600 disabled:opacity-30 rounded transition text-gray-200 hover:text-white"
              title="Zoom out"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M3 10a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1z" clipRule="evenodd" /></svg>
            </button>
            <span className="text-xs text-gray-300 font-medium min-w-10 text-center">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom(Math.min(3, zoom + 0.1))}
              disabled={zoom >= 3}
              className="p-1 hover:bg-gray-600 disabled:opacity-30 rounded transition text-gray-200 hover:text-white"
              title="Zoom in"
            >
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M10 5a1 1 0 011 1v3h3a1 1 0 110 2h-3v3a1 1 0 11-2 0v-3H6a1 1 0 110-2h3V6a1 1 0 011-1z" clipRule="evenodd" /></svg>
            </button>
          </div>

          <div className="w-px h-5 bg-gray-600" />

          <button
            onClick={() => setShowTOC(!showTOC)}
            className={`px-2.5 py-1.5 text-xs font-medium rounded transition ${
              showTOC ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
            title="Toggle Contents panel"
          >
            ☰ Contents
          </button>
          <button
            onClick={onToggleInspector}
            className={`px-2.5 py-1.5 text-xs font-medium rounded transition ${
              showInspector ? 'bg-blue-600 text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
            }`}
            title="Toggle Results panel"
          >
            ◉ Results
          </button>
        </div>
      </div>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden bg-gray-900">
        {/* TOC Sidebar */}
        {showTOC && (
          <div className="w-64 border-r border-gray-700 bg-gray-800 overflow-auto">
            <TableOfContents data={data} onPageJump={() => {}} />
          </div>
        )}

        {/* PDF Viewer - Continuous Scroll */}
        <ContinuousPageViewer
          pdfUrl={pdfUrl}
          data={data}
          zoom={debouncedZoom}
          selectedElementId={selectedElementId}
          onSelectElement={onSelectElement}
          onCurrentPageChange={setCurrentPage}
        />
      </div>
    </div>
  );
}
