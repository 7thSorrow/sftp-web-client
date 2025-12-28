let connectionId = null;
let currentPath = '/';

const connectForm = document.getElementById('connectForm');
const connectionPanel = document.getElementById('connectionForm');
const fileExplorer = document.getElementById('fileExplorer');
const errorDiv = document.getElementById('error');
const fileList = document.getElementById('fileList');
const currentPathSpan = document.getElementById('currentPath');
const disconnectBtn = document.getElementById('disconnectBtn');
const goUpBtn = document.getElementById('goUpBtn');
const uploadBtn = document.getElementById('uploadBtn');
const fileInput = document.getElementById('fileInput');

connectForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const host = document.getElementById('host').value;
  const port = document.getElementById('port').value;
  const username = document.getElementById('username').value;
  const password = document.getElementById('password').value;
  
  errorDiv.textContent = '';
  
  try {
    const response = await fetch('/api/connect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ host, port, username, password })
    });
    
    const data = await response.json();
    
    if (data.success) {
      connectionId = data.connectionId;
      connectionPanel.classList.add('hidden');
      fileExplorer.classList.remove('hidden');
      loadDirectory('/');
    } else {
      errorDiv.textContent = data.error || 'Connection failed';
    }
  } catch (err) {
    errorDiv.textContent = 'Connection error: ' + err.message;
  }
});

disconnectBtn.addEventListener('click', async () => {
  if (connectionId) {
    await fetch('/api/disconnect', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ connectionId })
    });
  }
  
  connectionId = null;
  currentPath = '/';
  fileExplorer.classList.add('hidden');
  connectionPanel.classList.remove('hidden');
  connectForm.reset();
});

goUpBtn.addEventListener('click', () => {
  const parts = currentPath.split('/').filter(p => p);
  parts.pop();
  const newPath = '/' + parts.join('/');
  loadDirectory(newPath || '/');
});

uploadBtn.addEventListener('click', async () => {
  const files = fileInput.files;
  if (!files.length) {
    alert('Please select files to upload');
    return;
  }
  
  for (let file of files) {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('connectionId', connectionId);
    formData.append('path', currentPath);
    
    try {
      const response = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      
      const data = await response.json();
      if (!data.success) {
        alert('Upload failed: ' + data.error);
      }
    } catch (err) {
      alert('Upload error: ' + err.message);
    }
  }
  
  fileInput.value = '';
  loadDirectory(currentPath);
});

async function loadDirectory(path) {
  currentPath = path;
  currentPathSpan.textContent = path;
  fileList.innerHTML = '<div class="loading">Loading...</div>';
  
  try {
    const response = await fetch('/api/list', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ connectionId, path })
    });
    
    const data = await response.json();
    
    if (data.files) {
      displayFiles(data.files);
    } else {
      fileList.innerHTML = '<div class="error">Error loading directory</div>';
    }
  } catch (err) {
    fileList.innerHTML = '<div class="error">Error: ' + err.message + '</div>';
  }
}

function displayFiles(files) {
  if (files.length === 0) {
    fileList.innerHTML = '<div class="loading">Empty directory</div>';
    return;
  }
  
  files.sort((a, b) => {
    if (a.isDirectory && !b.isDirectory) return -1;
    if (!a.isDirectory && b.isDirectory) return 1;
    return a.name.localeCompare(b.name);
  });
  
  fileList.innerHTML = '';
  
  files.forEach(file => {
    const fileItem = document.createElement('div');
    fileItem.className = 'file-item' + (file.isDirectory ? ' directory' : '');
    
    const icon = file.isDirectory ? '📁' : '📄';
    const size = file.isDirectory ? '' : formatSize(file.size);
    
    fileItem.innerHTML = `
      <div class="file-info">
        <span class="file-icon">${icon}</span>
        <span class="file-name">${file.name}</span>
        <span class="file-size">${size}</span>
      </div>
      ${!file.isDirectory ? '<div class="file-actions"><button class="download-btn">Download</button></div>' : ''}
    `;
    
    if (file.isDirectory) {
      fileItem.addEventListener('click', () => {
        const newPath = currentPath.endsWith('/') 
          ? currentPath + file.name 
          : currentPath + '/' + file.name;
        loadDirectory(newPath);
      });
    } else {
      const downloadBtn = fileItem.querySelector('.download-btn');
      downloadBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        downloadFile(file.name);
      });
    }
    
    fileList.appendChild(fileItem);
  });
}

async function downloadFile(filename) {
  const filePath = currentPath.endsWith('/') 
    ? currentPath + filename 
    : currentPath + '/' + filename;
  
  try {
    const response = await fetch('/api/download', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ connectionId, path: filePath })
    });
    
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (err) {
    alert('Download error: ' + err.message);
  }
}

function formatSize(bytes) {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}
