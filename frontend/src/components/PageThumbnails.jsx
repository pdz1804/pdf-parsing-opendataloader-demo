import React, { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.min?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;

function getElementCountForPage(data, pageNum) {
  if (!data?.kids) return 0;

  function countElements(elements) {
    let count = 0;
    if (!Array.isArray(elements)) return 0;

    for (const el of elements) {
      if (el['page number'] === pageNum) count++;
      if (el['kids']) count += countElements(el['kids']);
      if (el['rows']) {
        el['rows'].forEach(row => {
          if (row['cells']) {
            row['cells'].forEach(cell => {
              if (cell['page number'] === pageNum) count++;
              if (cell['kids']) count += countElements(cell['kids']);
            });
          }
        });
      }
      if (el['list items']) count += countElements(el['list items']);
    }
    return count;
  }

  return countElements(data.kids);
}

function PageThumbnail({ pdfUrl, pageNum, isSelected, onSelect, elementCount }) {
  const canvasRef = useRef(null);
  const [imageData, setImageData] = useState(null);

  useEffect(() => {
    const renderThumbnail = async () => {
      try {
        const pdf = await pdfjsLib.getDocument(pdfUrl).promise;
        const page = await pdf.getPage(pageNum);
        const viewport = page.getViewport({ scale: 0.15 });

        const canvas = canvasRef.current;
        if (!canvas) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        const context = canvas.getContext('2d');
        await page.render({ canvasContext: context, viewport }).promise;
      } catch (error) {
        console.error('Failed to render thumbnail:', error);
      }
    };

    renderThumbnail();
  }, [pdfUrl, pageNum]);

  return (
    <button
      onClick={onSelect}
      className={`flex flex-col items-center gap-1 p-2 rounded transition-all ${
        isSelected
          ? 'ring-2 ring-blue-500 ring-offset-2 bg-blue-50'
          : 'hover:bg-gray-100 border border-gray-200'
      }`}
    >
      <canvas
        ref={canvasRef}
        className="border border-gray-300 rounded"
        style={{ maxWidth: '100%', height: 'auto' }}
      />
      <div className="text-xs font-medium text-gray-700">{pageNum}</div>
      {elementCount > 0 && (
        <div className="text-xs bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded">
          {elementCount}
        </div>
      )}
    </button>
  );
}

export default function PageThumbnails({
  pdfUrl,
  numPages,
  selectedPage,
  data,
  onSelectPage,
}) {
  if (!pdfUrl || numPages === 0) {
    return null;
  }

  return (
    <div className="border-t border-gray-200 p-3 bg-white">
      <p className="text-xs font-semibold text-gray-700 mb-3">Pages</p>
      <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
        {Array.from({ length: numPages }, (_, i) => {
          const pageNum = i + 1;
          return (
            <PageThumbnail
              key={pageNum}
              pdfUrl={pdfUrl}
              pageNum={pageNum}
              isSelected={selectedPage === pageNum}
              onSelect={() => onSelectPage(pageNum)}
              elementCount={getElementCountForPage(data, pageNum)}
            />
          );
        })}
      </div>
    </div>
  );
}
