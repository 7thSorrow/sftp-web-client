const express = require('express');
const { Client } = require('ssh2');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const upload = multer({ dest: 'uploads/' });

app.use(express.json());
app.use(express.static('public'));

const connections = new Map();

app.post('/api/connect', (req, res) => {
  const { host, port, username, password } = req.body;
  const connId = Date.now().toString();
  
  const conn = new Client();
  
  conn.on('ready', () => {
    connections.set(connId, conn);
    res.json({ success: true, connectionId: connId });
  }).on('error', (err) => {
    res.status(500).json({ success: false, error: err.message });
  }).connect({
    host,
    port: port || 22,
    username,
    password
  });
});

app.post('/api/list', (req, res) => {
  const { connectionId, path: remotePath } = req.body;
  const conn = connections.get(connectionId);
  
  if (!conn) {
    return res.status(400).json({ error: 'Not connected' });
  }
  
  conn.sftp((err, sftp) => {
    if (err) return res.status(500).json({ error: err.message });
    
    sftp.readdir(remotePath || '.', (err, list) => {
      if (err) return res.status(500).json({ error: err.message });
      
      const files = list.map(item => ({
        name: item.filename,
        size: item.attrs.size,
        isDirectory: item.attrs.isDirectory(),
        modified: item.attrs.mtime * 1000
      }));
      
      res.json({ files });
    });
  });
});

app.post('/api/download', (req, res) => {
  const { connectionId, path: remotePath } = req.body;
  const conn = connections.get(connectionId);
  
  if (!conn) {
    return res.status(400).json({ error: 'Not connected' });
  }
  
  conn.sftp((err, sftp) => {
    if (err) return res.status(500).json({ error: err.message });
    
    const readStream = sftp.createReadStream(remotePath);
    const filename = path.basename(remotePath);
    
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    readStream.pipe(res);
    
    readStream.on('error', (err) => {
      res.status(500).json({ error: err.message });
    });
  });
});

app.post('/api/upload', upload.single('file'), (req, res) => {
  const { connectionId, path: remotePath } = req.body;
  const conn = connections.get(connectionId);
  
  if (!conn || !req.file) {
    return res.status(400).json({ error: 'Invalid request' });
  }
  
  conn.sftp((err, sftp) => {
    if (err) return res.status(500).json({ error: err.message });
    
    const localPath = req.file.path;
    const remoteFile = path.join(remotePath, req.file.originalname);
    
    sftp.fastPut(localPath, remoteFile, (err) => {
      fs.unlinkSync(localPath);
      
      if (err) return res.status(500).json({ error: err.message });
      res.json({ success: true });
    });
  });
});

app.post('/api/disconnect', (req, res) => {
  const { connectionId } = req.body;
  const conn = connections.get(connectionId);
  
  if (conn) {
    conn.end();
    connections.delete(connectionId);
  }
  
  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`SFTP Web Client running on port ${PORT}`);
});
