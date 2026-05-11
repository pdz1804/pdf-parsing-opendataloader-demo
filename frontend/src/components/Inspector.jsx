import React, { useState } from 'react';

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

function collectAllElements(kids) {
  let result = [];
  for (const el of kids) {
    result.push(el);
    if (el['kids']) result.push(...collectAllElements(el['kids']));
    if (el['rows']) {
      el['rows'].forEach(row => {
        if (row['cells']) {
          row['cells'].forEach(cell => {
            result.push(cell);
            if (cell['kids']) result.push(...collectAllElements(cell['kids']));
          });
        }
      });
    }
    if (el['list items']) result.push(...collectAllElements(el['list items']));
  }
  return result;
}

function JsonTree({ data, expanded = false }) {
  const [isExpanded, setIsExpanded] = useState(expanded);

  if (data === null || data === undefined) return <span className="text-gray-400">null</span>;

  if (typeof data !== 'object') {
    if (typeof data === 'string') return <span className="text-green-600">"{data}"</span>;
    if (typeof data === 'number') return <span className="text-blue-600">{data}</span>;
    return <span className="text-purple-600">{String(data)}</span>;
  }

  if (Array.isArray(data)) {
    if (data.length === 0) return <span className="text-gray-500">[]</span>;
    return (
      <div>
        <button onClick={() => setIsExpanded(!isExpanded)} className="text-blue-600 hover:underline text-xs">
          [{isExpanded ? '▼' : '▶'}] {data.length} items
        </button>
        {isExpanded && (
          <div className="ml-4 border-l border-gray-300 pl-2">
            {data.map((item, i) => (
              <div key={i} className="text-xs font-mono">
                <span className="text-gray-500">[{i}]:</span> <JsonTree data={item} />
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  const keys = Object.keys(data);
  if (keys.length === 0) return <span className="text-gray-500">{'{}'}</span>;

  return (
    <div>
      <button onClick={() => setIsExpanded(!isExpanded)} className="text-blue-600 hover:underline text-xs">
        {'{'}
        {isExpanded ? '▼' : '▶'}
        {'}'} {keys.length} keys
      </button>
      {isExpanded && (
        <div className="ml-4 border-l border-gray-300 pl-2">
          {keys.map((key) => (
            <div key={key} className="text-xs font-mono">
              <span className="text-purple-600">"{key}":</span> <JsonTree data={data[key]} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ElementItem({ element, pageNum, isSelected, onSelect, onPageChange }) {
  const type = element['type'] || 'unknown';
  const content = element['content']?.substring(0, 60) || '(no content)';
  const color = TYPE_COLORS[type] || TYPE_COLORS.paragraph;

  const handleClick = () => {
    onSelect(element['id']);
    onPageChange(element['page number']);
  };

  return (
    <div
      onClick={handleClick}
      className={`text-xs p-3 border-l-4 rounded mb-2 cursor-pointer transition-all ${
        isSelected
          ? 'border-l-blue-500 bg-blue-50 border border-blue-200'
          : 'border-l-gray-300 bg-white border border-gray-200 hover:bg-gray-50'
      }`}
    >
      <div className="flex items-center gap-2">
        <div className="w-3 h-3 rounded" style={{ backgroundColor: color.border }} />
        <span className="font-medium text-gray-700">{type}</span>
        {isSelected && <span className="text-xs bg-blue-500 text-white px-1.5 py-0.5 rounded">Selected</span>}
      </div>
      <p className="text-gray-700 text-xs mt-2 break-words">{content}</p>
      {element['bounding box'] && (
        <p className="text-gray-500 text-xs mt-2">
          Page {element['page number']} • Box: [{element['bounding box'].map(x => x.toFixed(1)).join(', ')}]
        </p>
      )}
    </div>
  );
}

export default function Inspector({
  data,
  selectedElementId,
  onSelectElement,
  selectedPage,
  onPageChange,
}) {
  const [activeTab, setActiveTab] = useState('legend');
  const [expandedJson, setExpandedJson] = useState(false);
  const [showAllPages, setShowAllPages] = useState(false);
  const [filterType, setFilterType] = useState(null);

  if (!data) {
    return (
      <div className="flex items-center justify-center h-full text-gray-500">
        <p>Process a file to see results</p>
      </div>
    );
  }

  const allElements = collectAllElements(data['kids'] || []);
  const typeCounts = {};
  allElements.forEach(el => {
    const type = el['type'] || 'unknown';
    typeCounts[type] = (typeCounts[type] || 0) + 1;
  });

  const pageNum = data['number of pages'] || 1;
  const elementsByPage = {};
  for (let p = 1; p <= pageNum; p++) {
    let pageElements = allElements.filter(el => el['page number'] === p);
    if (filterType) {
      pageElements = pageElements.filter(el => el['type'] === filterType);
    }
    elementsByPage[p] = pageElements;
  }

  const selectedElement = allElements.find(el => el['id'] === selectedElementId);

  return (
    <div className="flex flex-col h-full bg-white border-l border-gray-200">
      {/* Header */}
      <div className="border-b border-gray-200 p-4">
        <h2 className="font-semibold text-gray-900">Results</h2>
        <p className="text-xs text-gray-500 mt-1">{allElements.length} elements extracted</p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200">
        <button
          onClick={() => setActiveTab('legend')}
          className={`flex-1 px-4 py-2 text-sm font-medium border-b-2 transition ${
            activeTab === 'legend'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Legend
        </button>
        <button
          onClick={() => setActiveTab('elements')}
          className={`flex-1 px-4 py-2 text-sm font-medium border-b-2 transition ${
            activeTab === 'elements'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          Elements
        </button>
        <button
          onClick={() => setActiveTab('json')}
          className={`flex-1 px-4 py-2 text-sm font-medium border-b-2 transition ${
            activeTab === 'json'
              ? 'border-blue-500 text-blue-600'
              : 'border-transparent text-gray-600 hover:text-gray-900'
          }`}
        >
          JSON
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-4">
        {activeTab === 'legend' && (
          <div className="space-y-3">
            <p className="text-sm font-medium text-gray-700">Element Types</p>
            <div className="space-y-2">
              {Object.entries(typeCounts).map(([type, count]) => {
                const color = TYPE_COLORS[type] || TYPE_COLORS.paragraph;
                const isFiltered = filterType === type;
                return (
                  <button
                    key={type}
                    onClick={() => setFilterType(isFiltered ? null : type)}
                    className={`w-full flex items-center gap-3 p-2 rounded transition-all ${
                      isFiltered
                        ? 'bg-blue-100 border border-blue-300'
                        : 'hover:bg-gray-50 border border-transparent'
                    }`}
                  >
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: color.border }}
                    />
                    <div className="flex-1 text-left">
                      <p className="text-xs font-medium text-gray-700">{type}</p>
                      <p className="text-xs text-gray-500">{count} found</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'elements' && (
          <div className="space-y-3">
            <div className="flex items-center gap-2 sticky top-0 bg-white py-2 z-10">
              <label className="text-xs text-gray-600 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={showAllPages}
                  onChange={(e) => setShowAllPages(e.target.checked)}
                  className="w-4 h-4"
                />
                All pages
              </label>
              {filterType && (
                <button
                  onClick={() => setFilterType(null)}
                  className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded hover:bg-blue-200"
                >
                  Clear filter: {filterType}
                </button>
              )}
            </div>

            {selectedElement && selectedElementId && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg mb-3">
                <p className="text-xs font-semibold text-blue-900 mb-2">Selected Element</p>
                <div className="text-xs text-blue-800 space-y-1">
                  <p><strong>Type:</strong> {selectedElement['type']}</p>
                  <p><strong>Page:</strong> {selectedElement['page number']}</p>
                  <p className="break-words"><strong>Content:</strong> {selectedElement['content'] || '(no content)'}</p>
                  {selectedElement['bounding box'] && (
                    <p className="break-words"><strong>Box:</strong> [{selectedElement['bounding box'].map(x => x.toFixed(1)).join(', ')}]</p>
                  )}
                </div>
              </div>
            )}

            <div className="space-y-4">
              {Object.entries(elementsByPage).map(([pageNum, elements]) => {
                const shouldShow = showAllPages || selectedPage === null || parseInt(pageNum) === selectedPage;
                return (
                  shouldShow &&
                  elements.length > 0 && (
                    <div key={pageNum}>
                      <p className="text-xs font-semibold text-gray-700 mb-2 sticky top-0 bg-white py-1 border-b border-gray-200">
                        Page {pageNum} ({elements.length} elements)
                      </p>
                      <div className="space-y-2">
                        {elements.map((el, idx) => (
                          <ElementItem
                            key={idx}
                            element={el}
                            pageNum={pageNum}
                            isSelected={selectedElementId === el['id']}
                            onSelect={onSelectElement}
                            onPageChange={onPageChange}
                          />
                        ))}
                      </div>
                    </div>
                  )
                );
              })}
            </div>
          </div>
        )}

        {activeTab === 'json' && (
          <div className="font-mono text-xs bg-gray-50 p-2 rounded">
            <div className="mb-2 sticky top-0 bg-white py-2 -mx-2 px-2">
              <button
                onClick={() => setExpandedJson(!expandedJson)}
                className="text-blue-600 hover:underline"
              >
                {expandedJson ? '▼ Collapse All' : '▶ Expand All'}
              </button>
            </div>
            <JsonTree data={data} expanded={expandedJson} />
          </div>
        )}
      </div>
    </div>
  );
}
