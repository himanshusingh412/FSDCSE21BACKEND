import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { createApp } from '../src/app.js';
import { Student } from '../src/student.model.js';

const MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/sms_test';
const config = { jwtSecret: 'test-secret', adminUsername: 'admin', adminPassword: 'test-password' };
const sample = { rollNo: 'cse101', name: 'Aarav', email: 'aarav@example.com', branch: 'CSE', semester: 3, cgpa: 8.5 };

let server;
let base;
let token;

async function api(path, { method = 'GET', body, auth = true } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(auth && { Authorization: `Bearer ${token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

before(async () => {
  await mongoose.connect(MONGO_URI);
  await Student.init();
  await new Promise((resolve) => {
    server = createApp(config).listen(0, resolve);
  });
  base = `http://127.0.0.1:${server.address().port}/api`;
  const res = await api('/login', { method: 'POST', auth: false, body: { username: 'admin', password: 'test-password' } });
  token = res.data.token;
});

beforeEach(() => Student.deleteMany({}));

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('rejects a wrong password and a missing token', async () => {
  const login = await api('/login', { method: 'POST', auth: false, body: { username: 'admin', password: 'nope' } });
  assert.equal(login.status, 401);
  assert.equal((await api('/students', { auth: false })).status, 401);
});

test('creates, reads, updates and deletes a student', async () => {
  const created = await api('/students', { method: 'POST', body: sample });
  assert.equal(created.status, 201);
  assert.equal(created.data.rollNo, 'CSE101');

  const url = `/students/${created.data._id}`;
  const updated = await api(url, { method: 'PUT', body: { ...sample, cgpa: null, semester: 4 } });
  assert.equal(updated.data.semester, 4);
  assert.equal(updated.data.cgpa, null);

  assert.equal((await api(url, { method: 'DELETE' })).status, 200);
  assert.equal((await api(url)).status, 404);
});

test('rejects invalid data and duplicate roll numbers', async () => {
  assert.equal((await api('/students', { method: 'POST', body: { ...sample, semester: 9 } })).status, 400);
  assert.equal((await api('/students', { method: 'POST', body: sample })).status, 201);
  assert.equal((await api('/students', { method: 'POST', body: sample })).status, 409);
  assert.equal((await api('/students/not-an-id')).status, 400);
});

test('searches, filters and paginates', async () => {
  const many = Array.from({ length: 12 }, (_, i) => ({
    ...sample, rollNo: `R${100 + i}`, name: `Student ${i}`, branch: i < 3 ? 'IT' : 'CSE',
  }));
  await Student.create(many);

  const second = (await api('/students?page=2')).data;
  assert.equal(second.total, 12);
  assert.equal(second.students.length, 2);
  assert.equal((await api('/students?branch=IT')).data.total, 3);
  assert.equal((await api('/students?search=r105')).data.total, 1);
  // Regex characters are treated as plain text
  assert.equal((await api('/students?search=.*')).data.total, 0);
});

test('reports count and average CGPA per branch', async () => {
  await Student.create([sample, { ...sample, rollNo: 'cse102', cgpa: 7.5 }]);
  assert.deepEqual((await api('/students/stats')).data, [{ branch: 'CSE', count: 2, averageCgpa: 8 }]);
});
