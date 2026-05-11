import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min?url';

// Set up the worker
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

const TYPE_COLORS = {
  heading:      { bg: 'rgba(59,130,246,0.15)',  border: '#3b82f6', label: 'Heading' },
  paragraph:    { bg: 'rgba(34,197,94,0.10)',   border: '#22c55e', label: 'Paragraph' },
  caption:      { bg: 'rgba(168,85,247,0.15)',  border: '#a855f7', label: 'Caption' },
  table:        { bg: 'rgba(249,115,22,0.12)',  border: '#f97316', label: 'Table' },
  'table row':  { bg: 'rgba(249,115,22,0.05)',  border: '#fdba74', label: 'Row' },
  'table cell': { bg: 'rgba(249,115,22,0.05)',  border: '#fed7aa', label: 'Cell' },
  list:         { bg: 'rgba(20,184,166,0.12)',  border: '#14b8a6', label: 'List' },
  'list item':  { bg: 'rgba(20,184,166,0.06)',  border: '#5eead4', label: 'Item' },
  picture:      { bg: 'rgba(244,63,94,0.12)',   border: '#f43f5e', label: 'Image' },
  formula:      { bg: 'rgba(234,179,8,0.15)',   border: '#eab308', label: 'Formula' },
};

function collectElements(kids, pageNum, depth = 0) {
  let result = [];
  for (const el of kids) {
    const type = el['type'] || 'unknown';
    const bbox = el['bounding box'];
    const page = el['page number'];

    if (bbox && page === pageNum) {
      result.push({
        ...el,
        type,
        bbox,
        depth,
        label: el['content'] || el['type'] || 'unlabeled'
      });
    }

    // Recursively collect nested elements
    if (el['kids']) result.push(...collectElements(el['kids'], pageNum, depth + 1));
    if (el['rows']) {
      const cells = el['rows'].flatMap(r => r['cells'] || []);
      result.push(...collectElements(cells, pageNum, depth + 1));
    }
    if (el['list items']) result.push(...collectElements(el['list items'], pageNum, depth + 1));
  }
  return result;
}

function PDFPagesViewer({
  numPages,
  pdfUrl,
  data,
  selectedElementId,
  onSelectElement,
  zoom,
  onPageChange,
  selectedPage,
  pageRefs,
}) {
  return (
    <div className="flex-1 overflow-auto p-6 bg-gray-100">
      <div className="space-y-6 max-w-4xl mx-auto">
        {Array.from({ length: numPages }, (_, i) => {
          const pageNum = i + 1;
          return (
            <div
              key={pageNum}
              ref={(el) => {
                if (el) pageRefs.current[pageNum] = el;
              }}
              className={`flex flex-col items-center p-4 bg-white rounded-lg shadow transition-all ${
                selectedPage === pageNum ? 'ring-2 ring-blue-500 ring-offset-2 shadow-lg' : ''
              }`}
            >
              <div className="text-sm font-medium text-gray-600 mb-3 w-full text-center">
                Page {pageNum} of {numPages}
              </div>
              <div className="w-full overflow-x-auto flex justify-center">
                <PDFPage
                  pdfUrl={pdfUrl}
                  pageNum={pageNum}
                  totalPages={numPages}
                  data={data}
                  selectedElementId={selectedElementId}
                  onSelectElement={onSelectElement}
                  zoom={zoom}
                  onPageChange={onPageChange}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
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

  const handleClick = () => {
    onSelect(element['id']);
    onPageChange(element['page number']);
  };

  return (
    <div
      onClick={handleClick}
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
      className="group hover:z-20"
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

function PDFPage({ pdfUrl, pageNum, totalPages, data, selectedElementId, onSelectElement, zoom, onPageChange }) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);
  const [scale, setScale] = useState(1);
  const [pdfHeight, setPdfHeight] = useState(792);

  useEffect(() => {
    const renderPage = async () => {
      try {
        const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 2 * zoom });

        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const context = canvas.getContext('2d');
        await page.render({ canvasContext: context, viewport }).promise;

        const origViewport = page.getViewport({ scale: 1 });
        const calculatedScale = canvas.width / origViewport.width;
        setScale(calculatedScale);
        setPdfHeight(origViewport.height);
      } catch (error) {
        console.error('Error rendering page:', error);
      }
    };

    renderPage();
  }, [pdfUrl, pageNum, zoom]);

  const elements = data ? collectElements(data['kids'] || [], pageNum) : [];

  return (
    <div className="relative inline-block border border-gray-300 bg-white shadow-md rounded overflow-hidden">
      <canvas ref={canvasRef} className="block" />
      {elements.map((el, idx) => (
        <BoundingBox
          key={el['id'] ? `${el['id']}` : `${el.type}-${pageNum}-${idx}`}
          element={el}
          scale={scale}
          pdfHeight={pdfHeight}
          selectedElementId={selectedElementId}
          onSelect={onSelectElement}
          onPageChange={onPageChange}
        />
      ))}
    </div>
  );
}

export default function PDFViewer({
  selectedFile,
  data,
  numPages: externalNumPages,
  onNumPagesChange,
  selectedPage,
  onPageChange,
  selectedElementId,
  onSelectElement,
}) {
  const [numPages, setNumPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [debouncedZoom, setDebouncedZoom] = useState(1);
  const pageRefs = useRef({});
  const zoomTimeoutRef = useRef(null);

  // Debounce zoom changes (300ms delay)
  useEffect(() => {
    if (zoomTimeoutRef.current) {
      clearTimeout(zoomTimeoutRef.current);
    }
    zoomTimeoutRef.current = setTimeout(() => {
      setDebouncedZoom(zoom);
    }, 100);

    return () => {
      if (zoomTimeoutRef.current) {
        clearTimeout(zoomTimeoutRef.current);
      }
    };
  }, [zoom]);

  useEffect(() => {
    const loadPDF = async () => {
      if (!selectedFile) {
        setNumPages(0);
        onNumPagesChange(0);
        return;
      }
      try {
        const pdfUrl = `/uploads/${encodeURIComponent(selectedFile)}`;
        console.log('Loading PDF from:', pdfUrl);
        const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
        console.log('PDF loaded successfully, pages:', pdf.numPages);
        setNumPages(pdf.numPages);
        onNumPagesChange(pdf.numPages);
      } catch (error) {
        console.error('Failed to load PDF:', error);
        setNumPages(0);
        onNumPagesChange(0);
      }
    };

    loadPDF();
  }, [selectedFile, onNumPagesChange]);

  useEffect(() => {
    if (selectedPage && pageRefs.current[selectedPage]) {
      pageRefs.current[selectedPage].scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
    }
  }, [selectedPage]);

  if (!selectedFile) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        <p>Select a file to view</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        <p>Process the file to see results</p>
      </div>
    );
  }

  const pdfUrl = `/uploads/${encodeURIComponent(selectedFile)}`;

  return (
    <div className="flex flex-col h-full bg-gray-100">
      {/* Sticky header with controls */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-200 px-6 py-3 flex items-center justify-between shadow-sm backdrop-blur-sm bg-white/95">
        <div className="flex items-center gap-4">
          <div className="text-sm font-medium text-gray-700">
            {selectedPage ? `Page ${selectedPage} of ${numPages}` : `${numPages} pages`}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setZoom(Math.max(0.5, zoom - 0.25))}
            disabled={zoom <= 0.5}
            className="p-2 hover:bg-gray-100 disabled:opacity-50 rounded transition"
            title="Zoom out"
          >
            <span className="text-sm">−</span>
          </button>
          <div className="text-sm text-gray-600 min-w-12 text-center">
            {Math.round(zoom * 100)}%
          </div>
          <button
            onClick={() => setZoom(Math.min(3, zoom + 0.25))}
            disabled={zoom >= 3}
            className="p-2 hover:bg-gray-100 disabled:opacity-50 rounded transition"
            title="Zoom in"
          >
            <span className="text-sm">+</span>
          </button>
          <div className="w-px h-6 bg-gray-200 mx-1" />
          <button
            onClick={() => setZoom(1)}
            className="px-3 py-1 text-xs hover:bg-gray-100 rounded transition"
          >
            Reset
          </button>
        </div>
      </div>

      {/* PDF pages viewer */}
      <PDFPagesViewer
        numPages={numPages}
        pdfUrl={pdfUrl}
        data={data}
        selectedElementId={selectedElementId}
        onSelectElement={onSelectElement}
        zoom={debouncedZoom}
        onPageChange={onPageChange}
        selectedPage={selectedPage}
        pageRefs={pageRefs}
      />
    </div>
  );
}
