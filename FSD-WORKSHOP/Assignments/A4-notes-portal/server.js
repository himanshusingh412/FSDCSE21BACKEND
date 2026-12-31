// Assignment 4: serves the list of notes and the PDF downloads
const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const PORT = process.env.PORT || 5006;
const FILES_DIR = path.join(__dirname, 'files');
const app = express();

app.get('/files', async (req, res) => {
  const files = await fs.readdir(FILES_DIR);
  res.json(files.filter((file) => file.endsWith('.pdf')).sort());
});

app.get('/files/:file', (req, res) => {
  // basename() stops requests such as ../server.js from leaving the folder
  const fileName = path.basename(req.params.file);
  res.download(fileName, fileName, { root: FILES_DIR }, (err) => {
    if (err && !res.headersSent) res.status(404).send('File not found');
  });
});

app.listen(PORT, (err) => {
  if (err) {
    console.error(`Could not start on port ${PORT}: ${err.message}`);
    process.exit(1);
  }
  console.log(`Notes server running at http://localhost:${PORT}`);
});
