import React, { useState, useEffect } from 'react';
import Uploader from './components/Uploader';
import FileList from './components/FileList';
import PDFViewerNew from './components/PDFViewerNew';
import Inspector from './components/Inspector';
import { useToast, ToastContainer } from './components/Toast';
import { listFiles, processFile, getResults } from './api';

export default function App() {
  const [files, setFiles] = useState([]);
  const [selectedFile, setSelectedFile] = useState(null);
  const [resultsData, setResultsData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [selectedPage, setSelectedPage] = useState(null);
  const [selectedElementId, setSelectedElementId] = useState(null);
  const [showInspector, setShowInspector] = useState(true);
  const { toasts, showToast, removeToast } = useToast();

  // Load files on mount
  useEffect(() => {
    loadFiles();
    const interval = setInterval(loadFiles, 2000);
    return () => clearInterval(interval);
  }, []);

  // Load results when file is selected
  useEffect(() => {
    if (selectedFile) {
      loadResults(selectedFile);
      setSelectedPage(null);
      setSelectedElementId(null);
    } else {
      setResultsData(null);
      setNumPages(0);
      setSelectedPage(null);
      setSelectedElementId(null);
    }
  }, [selectedFile]);

  const loadFiles = async () => {
    try {
      const data = await listFiles();
      setFiles(data.files);
      setError(null);
    } catch (err) {
      showToast('Failed to load files', 'error');
    }
  };

  const loadResults = async (filename) => {
    try {
      const data = await getResults(filename);
      setResultsData(data.data);
      setError(null);
    } catch (err) {
      setResultsData(null);
      // Results don't exist yet - that's OK
    }
  };

  const handleFilesUploaded = async (result) => {
    if (result.uploaded.length > 0) {
      showToast(`Uploaded ${result.uploaded.length} file(s)`, 'success');
      await loadFiles();
      if (result.uploaded.length === 1) {
        setSelectedFile(result.uploaded[0].filename);
      }
    }
    if (result.errors.length > 0) {
      showToast('Upload errors: ' + result.errors.join(', '), 'error');
    }
  };

  const handleProcess = async (filename, mode = 'fast', hybridMode = 'auto', batchPages = 3) => {
    setProcessing(true);
    setError(null);
    showToast(`Processing ${filename}... (batch: ${batchPages} pages)`, 'info');
    try {
      await processFile(filename, mode, hybridMode, batchPages);
      showToast('Processing completed successfully!', 'success');
      await loadFiles();
      await loadResults(filename);
    } catch (err) {
      showToast('Processing failed: ' + err.message, 'error');
    } finally {
      setProcessing(false);
    }
  };

  const handleDelete = async (filename) => {
    await loadFiles();
    if (selectedFile === filename) {
      setSelectedFile(null);
      setResultsData(null);
    }
  };

  return (
    <div className="flex flex-col h-screen bg-gray-50">
      {/* Toast Container */}
      <ToastContainer toasts={toasts} removeToast={removeToast} />
      
      {/* Header */}
      <header className="bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-md">
        <div className="max-w-full mx-auto px-6 py-5">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">OpenDataLoader PDF Demo</h1>
              <p className="text-blue-100 text-sm mt-1.5">Extract structured data from PDFs with intelligent bounding boxes</p>
            </div>
            <div className="text-right text-sm text-blue-100 space-y-1">
              <div><span className="font-semibold text-lg text-white">{files.length}</span> file{files.length !== 1 ? 's' : ''}</div>
              <div><span className="font-semibold text-lg text-white">{files.filter(f => f.has_results).length}</span> processed</div>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar */}
        <div className="w-96 bg-white border-r border-gray-200 flex flex-col overflow-hidden shadow-sm">
          {/* Upload Section */}
          <div className="border-b border-gray-200 p-5">
            <h2 className="text-lg font-bold text-gray-900 mb-1">Upload Documents</h2>
            <p className="text-sm text-gray-600 mb-4">Add PDF files to process</p>
            <Uploader onFilesUploaded={handleFilesUploaded} isLoading={loading} onToast={showToast} />
          </div>

          {/* Files List Section */}
          <div className="flex-1 overflow-auto flex flex-col">
            <div className="p-5 border-b border-gray-200 bg-gray-50">
              <h2 className="text-sm font-bold text-gray-900">Your Files</h2>
              {files.length === 0 && (
                <p className="text-xs text-gray-500 mt-1">No files yet. Start by uploading a PDF above.</p>
              )}
            </div>
            <div className="flex-1 overflow-auto p-5">
              <FileList
                files={files}
                selectedFile={selectedFile}
                onSelectFile={setSelectedFile}
                onDelete={handleDelete}
                onProcess={handleProcess}
                processing={processing}
                onToast={showToast}
              />
            </div>
          </div>

          {/* Help Section */}
          <div className="border-t border-gray-200 p-4 bg-gradient-to-br from-blue-50 to-indigo-50">
            <h3 className="text-xs font-bold text-gray-900 mb-2">Quick Start</h3>
            <ol className="space-y-1.5 text-xs text-gray-700">
              <li><span className="font-semibold">1.</span> Upload your PDF files</li>
              <li><span className="font-semibold">2.</span> Click "Process" and choose mode</li>
              <li><span className="font-semibold">3.</span> View results with bounding boxes</li>
              <li><span className="font-semibold">4.</span> Inspect elements on the right</li>
            </ol>
          </div>
        </div>

        {/* Center - PDF Viewer */}
        <div className="flex-1 bg-gray-100 overflow-hidden flex flex-col">
          {!selectedFile ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <svg className="w-16 h-16 text-gray-300 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                <h2 className="text-xl font-semibold text-gray-600">Select a file to view</h2>
                <p className="text-gray-500 text-sm mt-2">Upload and process a PDF to get started</p>
              </div>
            </div>
          ) : (
            <PDFViewerNew
              selectedFile={selectedFile}
              data={resultsData}
              numPages={numPages}
              onNumPagesChange={setNumPages}
              selectedElementId={selectedElementId}
              onSelectElement={setSelectedElementId}
              showInspector={showInspector}
              onToggleInspector={() => setShowInspector(!showInspector)}
            />
          )}
        </div>

        {/* Right sidebar - Inspector */}
        {showInspector && resultsData && (
          <div className="w-96 bg-white border-l border-gray-200 flex flex-col overflow-hidden shadow-sm">
            <Inspector
              data={resultsData}
              selectedElementId={selectedElementId}
              onSelectElement={setSelectedElementId}
              selectedPage={selectedPage}
              onPageChange={setSelectedPage}
            />
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 px-6 py-3 text-xs text-gray-600">
        <div className="flex items-center justify-between">
          <p>
            Powered by{' '}
            <a href="https://github.com" className="text-blue-600 hover:text-blue-700 font-medium">
              OpenDataLoader PDF
            </a>
            {' '}• Built with FastAPI + React + Tailwind CSS
          </p>
          <div className="text-xs text-gray-500">
            {processing && <span className="inline-flex items-center gap-1"><svg className="w-3 h-3 animate-spin" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0A8 8 0 1010 2a1 1 0 00-2 0v1a6 6 0 106 6 1 1 0 002 0 8 8 0 00-8-8A1 1 0 004.293 4.293z" clipRule="evenodd" /></svg> Processing...</span>}
          </div>
        </div>
      </footer>
    </div>
  );
}
