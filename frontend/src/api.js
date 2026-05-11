const API_BASE = '/api';

export async function uploadFiles(files) {
  const formData = new FormData();
  files.forEach(file => formData.append('files', file));

  const response = await fetch(`${API_BASE}/upload`, {
    method: 'POST',
    body: formData,
  });

  if (!response.ok) throw new Error('Upload failed');
  return response.json();
}

export async function listFiles() {
  const response = await fetch(`${API_BASE}/files`);
  if (!response.ok) throw new Error('Failed to list files');
  return response.json();
}

export async function deleteFile(filename) {
  const response = await fetch(`${API_BASE}/files/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
  });
  if (!response.ok) throw new Error('Delete failed');
  return response.json();
}

export async function processFile(filename, mode = 'fast', hybridMode = 'auto', batchPages = 3) {
  const params = new URLSearchParams({
    mode,
    hybrid_mode: hybridMode,
    batch_pages: batchPages
  });
  const response = await fetch(`${API_BASE}/process/${encodeURIComponent(filename)}?${params}`, {
    method: 'POST',
  });
  if (!response.ok) throw new Error('Processing failed');
  return response.json();
}

export async function getResults(filename) {
  const response = await fetch(`${API_BASE}/results/${encodeURIComponent(filename)}`);
  if (!response.ok) throw new Error('Failed to get results');
  return response.json();
}

export async function getFileUrl(filename) {
  return `/uploads/${encodeURIComponent(filename)}`;
}
