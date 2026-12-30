// Experiment 3: basic HTTP server with status code and headers
const http = require('http');

const PORT = process.env.PORT || 3000;

const server = http.createServer((req, res) => {
  res.writeHead(200, {
    'Content-Type': 'text/plain',
    'X-Workshop': 'FSD-1',
  });
  res.end('Hello World');
});

server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`));
