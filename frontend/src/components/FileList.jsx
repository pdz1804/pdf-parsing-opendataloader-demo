import React, { useState } from 'react';
import { deleteFile } from '../api';

const formatSize = (bytes) => {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
};

export default function FileList({ files, selectedFile, onSelectFile, onDelete, onProcess, processing, onToast }) {
  const [modeDialogFile, setModeDialogFile] = useState(null);

  const handleDelete = async (filename) => {
    if (!window.confirm('Delete this file and its results?')) return;
    try {
      await deleteFile(filename);
      onDelete(filename);
      onToast?.(`Deleted ${filename}`, 'success');
    } catch (error) {
      onToast?.(error.message, 'error');
    }
  };

  if (files.length === 0) {
    return (
      <div className="text-center py-12">
        <svg className="w-12 h-12 mx-auto text-gray-300 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
        </svg>
        <p className="text-sm font-medium text-gray-500">No files uploaded yet</p>
        <p className="text-xs text-gray-400 mt-1">Upload PDFs to get started</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-2.5">
        {files.map((file) => (
          <div
            key={file.filename}
            onClick={() => onSelectFile(file.filename)}
            className={`
              group p-4 rounded-lg cursor-pointer transition-all border-2 duration-200
              ${selectedFile === file.filename
                ? 'border-blue-500 bg-gradient-to-br from-blue-50 to-indigo-50 shadow-md'
                : 'border-gray-200 bg-white hover:border-blue-400 hover:shadow-md hover:border-2'
              }
            `}
          >
            <div className="flex items-start justify-between gap-3">
              {/* File Icon & Info */}
              <div className="flex items-start gap-3 flex-1 min-w-0">
                <div className="mt-0.5 flex-shrink-0">
                  <div className={`w-11 h-11 rounded-lg flex items-center justify-center font-bold text-white text-lg ${
                    file.has_results ? 'bg-gradient-to-br from-green-400 to-green-600' : 'bg-gradient-to-br from-blue-400 to-blue-600'
                  }`}>
                    <svg className={`w-6 h-6 ${file.has_results ? 'text-green-100' : 'text-blue-100'}`} fill="currentColor" viewBox="0 0 20 20">
                      <path d="M4 3a2 2 0 012-2h6a1 1 0 01.707.293l6 6a1 1 0 01.293.707v10a2 2 0 01-2 2H6a2 2 0 01-2-2V3z" />
                    </svg>
                  </div>
                </div>
                
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-bold text-gray-900 truncate group-hover:text-blue-700 transition">
                    {file.filename}
                  </h3>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span className="text-xs text-gray-500 font-medium">{formatSize(file.size)}</span>
                    <span className="text-xs text-gray-300">·</span>
                    <span className="text-xs text-gray-500">
                      {new Date(file.uploaded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  
                  {/* Status Badge */}
                  <div className="mt-2 flex items-center gap-2">
                    {file.status === 'processing' ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                        <svg className="w-3 h-3 animate-spin" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0A8 8 0 1010 2a1 1 0 00-2 0v1a6 6 0 106 6 1 1 0 002 0 8 8 0 00-8-8A1 1 0 004.293 4.293z" clipRule="evenodd" />
                        </svg>
                        Processing
                      </span>
                    ) : file.has_results ? (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">
                        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                        Processed
                      </span>
                    ) : (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-600">
                        Ready
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setModeDialogFile(file.filename);
                  }}
                  disabled={processing || file.status === 'processing' || file.has_results}
                  title={file.has_results ? 'Already processed' : 'Click to process'}
                  className={`
                    px-3 py-2 rounded-lg text-xs font-semibold transition-all
                    ${file.has_results || file.status === 'processing' || processing
                      ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-95 shadow-sm hover:shadow'
                    }
                  `}
                >
                  {file.has_results ? '✓ Done' : 'Process'}
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(file.filename);
                  }}
                  disabled={processing}
                  title="Delete file"
                  className={`
                    p-2 rounded-lg transition-all
                    ${processing
                      ? 'text-gray-300 cursor-not-allowed'
                      : 'text-gray-600 hover:text-red-600 hover:bg-red-50 active:scale-95'
                    }
                  `}
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Processing Mode Dialog */}
      {modeDialogFile && (
        <ProcessingModeDialog
          filename={modeDialogFile}
          onConfirm={(mode, hybridMode, batchPages) => {
            setModeDialogFile(null);
            onProcess(modeDialogFile, mode, hybridMode, batchPages);
          }}
          onCancel={() => setModeDialogFile(null)}
          isLoading={processing}
        />
      )}
    </>
  );
}

function ProcessingModeDialog({ filename, onConfirm, onCancel, isLoading }) {
  const [mode, setMode] = useState('fast');
  const [hybridMode, setHybridMode] = useState('auto');
  const [batchPages, setBatchPages] = useState(3);

  const modeOptions = [
    { key: 'fast', name: 'Fast (Default)', desc: 'Standard digital PDFs', icon: '⚡' },
    { key: 'hybrid', name: 'Hybrid Mode', desc: 'Complex tables & layouts', icon: '🔧' },
    { key: 'ocr', name: 'Hybrid + OCR', desc: 'Scanned/image PDFs', icon: '🔍' },
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in-0">
      <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full animate-in slide-in-from-bottom-4">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700">
          <h2 className="text-xl font-bold text-white">Processing Options</h2>
          <p className="text-blue-100 text-sm mt-1">Configure settings for: <strong>{filename}</strong></p>
        </div>

        <div className="p-6 space-y-6">
          {/* Mode Selection */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3">1. Select Processing Mode</h3>
            <div className="space-y-2">
              {modeOptions.map((m) => (
                <label
                  key={m.key}
                  className={`
                    flex items-start p-4 rounded-lg border-2 cursor-pointer transition-all
                    ${mode === m.key
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 bg-white hover:border-blue-300 hover:bg-blue-50/50'
                    }
                  `}
                >
                  <input
                    type="radio"
                    name="mode"
                    value={m.key}
                    checked={mode === m.key}
                    onChange={(e) => setMode(e.target.value)}
                    className="mt-1 mr-3"
                  />
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-lg">{m.icon}</span>
                      <p className="font-semibold text-gray-900">{m.name}</p>
                    </div>
                    <p className="text-sm text-gray-600 mt-0.5">{m.desc}</p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {/* Advanced Options */}
          {mode !== 'fast' && (
            <>
              <div className="p-4 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-lg border border-blue-200">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">2. Hybrid Depth</h3>
                <select
                  value={hybridMode}
                  onChange={(e) => setHybridMode(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="auto">Auto (Dynamic Triage - Recommended)</option>
                  <option value="full">Full (All Pages to Backend)</option>
                </select>
              </div>

              <div className="p-4 bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg border border-amber-200">
                <h3 className="text-sm font-semibold text-gray-900 mb-3">3. GPU Memory Optimization</h3>
                <p className="text-xs text-gray-600 mb-3">Process pages in batches to prevent GPU memory errors (RTX A1000: 4GB)</p>
                <select
                  value={batchPages}
                  onChange={(e) => setBatchPages(Number(e.target.value))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm font-medium text-gray-900 focus:outline-none focus:ring-2 focus:ring-amber-500"
                >
                  <option value="1">1 page (Slowest, Safest - 4GB VRAM)</option>
                  <option value="3">3 pages (Balanced) - RECOMMENDED</option>
                  <option value="5">5 pages (Faster, Moderate risk)</option>
                  <option value="10">10 pages (Risky on 4GB VRAM)</option>
                </select>
                <div className="mt-2 p-2 bg-white rounded border border-amber-200">
                  <p className="text-xs text-gray-600">
                    <strong>Tip:</strong> Start with 3 pages. Increase if processing succeeds without errors.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 rounded-b-2xl flex items-center justify-end gap-3">
          <button
            onClick={onCancel}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(mode, hybridMode, batchPages)}
            disabled={isLoading}
            className={`
              px-6 py-2 text-sm font-semibold text-white rounded-lg transition-all flex items-center gap-2
              ${isLoading
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700 active:scale-95 shadow-sm hover:shadow'
              }
            `}
          >
            {isLoading ? (
              <>
                <svg className="w-4 h-4 animate-spin" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0A8 8 0 1010 2a1 1 0 00-2 0v1a6 6 0 106 6 1 1 0 002 0 8 8 0 00-8-8A1 1 0 004.293 4.293z" clipRule="evenodd" />
                </svg>
                Processing...
              </>
            ) : (
              <>
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                Start Processing
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
