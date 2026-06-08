const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const { app, db } = require('./server');

let server;
let baseUrl;

function requestJson(pathname, options = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(pathname, baseUrl);
    const req = http.request(url, {
      method: options.method || 'GET',
      headers: { 'Content-Type': 'application/json' }
    }, (res) => {
      let body = '';

      res.setEncoding('utf8');
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          resolve({
            status: res.statusCode,
            data: body ? JSON.parse(body) : null
          });
        } catch (error) {
          reject(error);
        }
      });
    });

    req.on('error', reject);

    if (options.body) {
      req.write(JSON.stringify(options.body));
    }

    req.end();
  });
}

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, resolve);
  });

  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

test.after(async () => {
  await new Promise((resolve, reject) => {
    server.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });

  await new Promise((resolve, reject) => {
    db.close((error) => {
      if (error) {
        reject(error);
      } else {
        resolve();
      }
    });
  });
});

test('filters empty rooms by nearest canteen', async () => {
  const response = await requestJson('/api/rooms?block=All&canteen=Fusion%20Cafe');

  assert.equal(response.status, 200);
  assert.deepEqual(response.data.map((room) => room.name).sort(), ['A-301', 'AI-303']);
  assert.ok(response.data.every((room) => room.status === 'empty'));
  assert.ok(response.data.every((room) => room.nearestCanteen === 'Fusion Cafe'));
});

test('combines block and nearest canteen filters', async () => {
  const response = await requestJson('/api/rooms?block=AI%20Block&canteen=Fusion%20Cafe');

  assert.equal(response.status, 200);
  assert.deepEqual(response.data.map((room) => room.name), ['AI-303']);
});

test('allows only one concurrent claim for a room', async () => {
  const roomsResponse = await requestJson('/api/rooms?block=All&canteen=All');
  const room = roomsResponse.data.find((candidate) => candidate.status === 'empty');

  const responses = await Promise.all(
    Array.from({ length: 10 }, () => requestJson(`/api/claim/${room.id}`, { method: 'POST' }))
  );

  assert.equal(responses.filter((response) => response.status === 200).length, 1);
  assert.equal(responses.filter((response) => response.status === 409).length, 9);
});
