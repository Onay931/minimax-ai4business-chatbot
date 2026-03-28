const { describe, it, before, after } = require('node:test');
const assert = require('node:assert');
const http = require('node:http');

// Set a dummy API key so the server doesn't complain during non-API tests
process.env.DEEPSEEK_API_KEY = 'test-key-for-testing';

const app = require('../server');

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, () => {
      const { port } = server.address();
      baseUrl = `http://localhost:${port}`;
      resolve();
    });
  });
});

after(async () => {
  await new Promise((resolve) => server.close(resolve));
});

function request(method, path, body) {
  return new Promise((resolve, reject) => {
    const url = new URL(path, baseUrl);
    const options = {
      method,
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      headers: { 'Content-Type': 'application/json' },
    };

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => {
        try {
          resolve({ status: res.statusCode, body: JSON.parse(data) });
        } catch {
          resolve({ status: res.statusCode, body: data });
        }
      });
    });

    req.on('error', reject);
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

describe('Health check', () => {
  it('GET /api/health returns ok status', async () => {
    const res = await request('GET', '/api/health');
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.body.status, 'ok');
    assert.strictEqual(res.body.apiKeyConfigured, true);
  });
});

describe('GET /', () => {
  it('serves the index.html page', async () => {
    const url = new URL('/', baseUrl);
    const res = await new Promise((resolve, reject) => {
      http.get(url.toString(), (res) => {
        let data = '';
        res.on('data', (chunk) => (data += chunk));
        res.on('end', () => resolve({ status: res.statusCode, body: data }));
      }).on('error', reject);
    });

    assert.strictEqual(res.status, 200);
    assert.ok(res.body.includes('AI4BusinessGPT'));
  });
});

describe('POST /api/chat validation', () => {
  it('rejects request without query field', async () => {
    const res = await request('POST', '/api/chat', {});
    assert.strictEqual(res.status, 400);
    assert.ok(res.body.message.includes('query'));
  });

  it('rejects request with non-string query', async () => {
    const res = await request('POST', '/api/chat', { query: 123 });
    assert.strictEqual(res.status, 400);
  });

  it('rejects query exceeding 2000 characters', async () => {
    const res = await request('POST', '/api/chat', {
      query: 'a'.repeat(2001),
    });
    assert.strictEqual(res.status, 400);
    assert.ok(res.body.message.includes('2000'));
  });
});
