import React, { useState } from 'react';

const PROCESSING_MODES = {
  fast: {
    name: 'Fast (Default)',
    description: 'Standard digital PDFs - Fastest processing',
    icon: '⚡',
  },
  hybrid: {
    name: 'Hybrid Mode',
    description: 'Complex tables, nested structures - Better accuracy',
    icon: '🔧',
  },
  ocr: {
    name: 'Hybrid + OCR',
    description: 'Scanned/image-based PDFs - Includes text recognition',
    icon: '🔍',
  },
};

const HYBRID_MODES = {
  auto: 'Auto (Dynamic Triage)',
  full: 'Full (All Pages to Backend)',
};

export default function ProcessingModeSelector({ onModeSelected, isLoading }) {
  const [selectedMode, setSelectedMode] = useState('fast');
  const [hybridMode, setHybridMode] = useState('auto');

  const handleProcess = () => {
    onModeSelected(selectedMode, hybridMode);
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-6">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Select Processing Mode</h2>
          <p className="text-gray-600 mb-6">Choose how opendataloader-pdf should process your PDF</p>

          {/* Mode Selection */}
          <div className="space-y-3 mb-6">
            {Object.entries(PROCESSING_MODES).map(([key, mode]) => (
              <button
                key={key}
                onClick={() => setSelectedMode(key)}
                className={`w-full p-4 rounded-lg border-2 transition-all text-left ${
                  selectedMode === key
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 bg-gray-50 hover:border-gray-300'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="text-2xl mt-1">{mode.icon}</span>
                  <div>
                    <h3 className="font-semibold text-gray-900">{mode.name}</h3>
                    <p className="text-sm text-gray-600">{mode.description}</p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Hybrid Mode Selector */}
          {selectedMode !== 'fast' && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Hybrid Processing Depth
              </label>
              <div className="space-y-2">
                {Object.entries(HYBRID_MODES).map(([key, label]) => (
                  <button
                    key={key}
                    onClick={() => setHybridMode(key)}
                    className={`w-full text-left p-3 rounded transition-all ${
                      hybridMode === key
                        ? 'bg-blue-100 border border-blue-300'
                        : 'bg-white border border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="hybrid_mode"
                      value={key}
                      checked={hybridMode === key}
                      onChange={() => setHybridMode(key)}
                      className="mr-2"
                    />
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Info Box */}
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-900">
              <strong>Tip:</strong> Use <strong>Fast</strong> for quick testing. Use <strong>Hybrid</strong> for better table/structure extraction. Use <strong>Hybrid + OCR</strong> for scanned PDFs.
            </p>
          </div>

          {/* Buttons */}
          <div className="flex gap-3">
            <button
              onClick={handleProcess}
              disabled={isLoading}
              className="flex-1 bg-blue-500 text-white py-3 rounded-lg font-medium hover:bg-blue-600 disabled:bg-gray-400 transition-all"
            >
              {isLoading ? 'Processing...' : 'Start Processing'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
