// Experiment 5: GET, POST, PUT, DELETE routes with plain Node.js (no Express)
const http = require('http');

const PORT = process.env.PORT || 3000;

let nextId = 3;
let users = [
  { id: 1, name: 'Himanshu' },
  { id: 2, name: 'Priya' },
];

function send(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

// The request body arrives in chunks, so collect them before parsing
async function readBody(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return JSON.parse(body);
}

const server = http.createServer(async (req, res) => {
  const match = req.url.match(/^\/users(?:\/(\d+))?$/);
  if (!match) return send(res, 404, { message: 'Route not found' });

  const id = match[1] ? Number(match[1]) : null;
  const user = users.find((u) => u.id === id);
  if (id !== null && !user) return send(res, 404, { message: 'User not found' });

  try {
    if (req.method === 'GET') return send(res, 200, user || users);

    if (req.method === 'POST' && id === null) {
      const { name } = await readBody(req);
      if (!name) return send(res, 400, { message: 'name is required' });
      const created = { id: nextId++, name };
      users.push(created);
      return send(res, 201, created);
    }

    if (req.method === 'PUT' && user) {
      const { name } = await readBody(req);
      if (!name) return send(res, 400, { message: 'name is required' });
      user.name = name;
      return send(res, 200, user);
    }

    if (req.method === 'DELETE' && user) {
      users = users.filter((u) => u.id !== id);
      return send(res, 200, { message: 'User deleted' });
    }

    return send(res, 405, { message: 'Method not allowed' });
  } catch {
    return send(res, 400, { message: 'Invalid JSON body' });
  }
});

server.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}/users`));
