import React, { useRef, useState } from 'react';
import { uploadFiles } from '../api';

export default function Uploader({ onFilesUploaded, isLoading, onToast }) {
  const fileInputRef = useRef(null);
  const [dragActive, setDragActive] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [selectedFiles, setSelectedFiles] = useState([]);

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const files = Array.from(e.dataTransfer.files).filter(f => f.type === 'application/pdf');
    if (files.length === 0) {
      onToast?.('Please drop PDF files only', 'warning');
      return;
    }

    await processFiles(files);
  };

  const handleChange = async (e) => {
    const files = Array.from(e.target.files);
    await processFiles(files);
  };

  const processFiles = async (files) => {
    setSelectedFiles(files.map(f => ({ name: f.name, size: f.size })));
    setUploadProgress(10);

    try {
      const result = await uploadFiles(files);
      setUploadProgress(100);
      setTimeout(() => setUploadProgress(0), 500);
      setSelectedFiles([]);
      onFilesUploaded(result);
      onToast?.(`Successfully uploaded ${files.length} file(s)`, 'success');
    } catch (error) {
      setUploadProgress(0);
      setSelectedFiles([]);
      onToast?.(error.message, 'error');
    }
  };

  return (
    <div className="space-y-3">
      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        className={`
          relative rounded-lg border-2 border-dashed transition-all duration-300 p-6
          ${dragActive 
            ? 'border-blue-500 bg-blue-50 shadow-lg scale-105' 
            : 'border-blue-300 bg-gradient-to-br from-blue-50 via-white to-indigo-50 hover:border-blue-400 hover:shadow-md hover:scale-101'
          }
          ${isLoading ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}
        `}
        onClick={() => !isLoading && fileInputRef.current?.click()}
      >
        <div className="px-6 py-8">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".pdf"
            onChange={handleChange}
            className="hidden"
            disabled={isLoading}
          />

          <div className="flex flex-col items-center justify-center">
            <div className={`w-12 h-12 rounded-full flex items-center justify-center mb-3 transition-all ${dragActive ? 'bg-blue-200' : 'bg-blue-100'}`}>
              <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3v-6" />
              </svg>
            </div>

            <h3 className="text-base font-semibold text-gray-900 mb-1">
              {isLoading ? 'Uploading files...' : dragActive ? 'Drop PDFs to upload' : 'Upload PDF Documents'}
            </h3>
            <p className="text-sm text-gray-600 text-center">
              Drag and drop your PDF files here, or click to browse
            </p>
            <p className="text-xs text-gray-500 mt-2">Supports single or batch PDF uploads</p>
          </div>
        </div>

        {/* Upload progress bar */}
        {uploadProgress > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-gray-200 rounded-b-xl overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-blue-600 transition-all duration-300"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Selected files preview */}
      {selectedFiles.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <h4 className="text-sm font-semibold text-blue-900 mb-2">Selected Files</h4>
          <div className="space-y-2">
            {selectedFiles.map((file, idx) => (
              <div key={idx} className="flex items-center justify-between py-2">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <svg className="w-4 h-4 text-blue-600 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path d="M4 3a2 2 0 012-2h6a1 1 0 01.707.293l6 6a1 1 0 01.293.707v10a2 2 0 01-2 2H6a2 2 0 01-2-2V3z" />
                  </svg>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-blue-900 truncate">{file.name}</p>
                    <p className="text-xs text-blue-700">{formatFileSize(file.size)}</p>
                  </div>
                </div>
                {isLoading && <div className="animate-spin">⟳</div>}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
