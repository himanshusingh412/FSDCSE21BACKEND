import assert from 'node:assert/strict';
import { after, before, beforeEach, test } from 'node:test';
import mongoose from 'mongoose';
import { io as connect } from 'socket.io-client';
import { createApp } from '../src/app.js';
import { Capsule, Opening, prepareDatabase, User } from '../src/models.js';

const MONGO_URI = process.env.TEST_MONGO_URI || 'mongodb://127.0.0.1:27017/then_and_there_test';
const SPOT = { lat: 28.6129, lng: 77.2295 };
// One degree of latitude is about 111,195 m
const metresNorth = (m) => ({ lat: SPOT.lat + m / 111195, lng: SPOT.lng });
const YESTERDAY = new Date(Date.now() - 86_400_000).toISOString();
const TOMORROW = new Date(Date.now() + 86_400_000).toISOString();
const sample = { ...SPOT, title: 'First day', message: 'the secret text', placeName: 'India Gate', unlockAt: YESTERDAY };

let server;
let origin;
let asha;
let ravi;
let meera;

async function api(path, { method = 'GET', body, as } = {}) {
  const res = await fetch(`${origin}/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(as && { Authorization: `Bearer ${as.token}` }) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}

const join = async (name) => {
  const { token, user } = (await api('/guest', { method: 'POST' })).data;
  await api('/me', { method: 'PUT', as: { token }, body: { name } });
  return { token, user };
};
const drop = (as, changes) => api('/capsules', { method: 'POST', as, body: { ...sample, ...changes } });
const open = (as, id, at = SPOT) => api(`/capsules/${id}/open`, { method: 'POST', as, body: at });

before(async () => {
  await mongoose.connect(MONGO_URI);
  await prepareDatabase();
  await Promise.all([User.deleteMany({}), Capsule.deleteMany({}), Opening.deleteMany({})]);
  server = createApp({ jwtSecret: 'test-secret' });
  await new Promise((resolve) => server.listen(0, resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  [asha, ravi, meera] = await Promise.all(['asha', 'ravi', 'meera'].map(join));
});

beforeEach(() => Promise.all([Capsule.deleteMany({}), Opening.deleteMany({})]));

after(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  server.close();
});

test('keeps the message secret until the capsule is opened', async () => {
  const { status, data } = await drop(asha);
  assert.equal(status, 201);
  assert.equal(data.message, sample.message); // the creator can read their own

  const list = await api('/capsules', { as: ravi });
  const one = await api(`/capsules/${data.id}`, { as: ravi });
  assert.equal(list.data.length, 1);
  assert.ok(!JSON.stringify([list.data, one.data]).includes('secret text'));

  const opened = await open(ravi, data.id);
  assert.equal(opened.status, 200);
  assert.equal(opened.data.message, sample.message);
  assert.equal((await api(`/capsules/${data.id}`, { as: ravi })).data.message, sample.message);
  assert.equal((await api(`/capsules/${data.id}`, { as: meera })).data.message, undefined);
});

test('opens only within 50 metres', async () => {
  const { id } = (await drop(asha)).data;
  const far = await open(ravi, id, metresNorth(55));
  assert.equal(far.status, 403);
  assert.deepEqual([far.data.tooFar, far.data.tooEarly], [true, false]);
  assert.equal((await open(ravi, id, {})).status, 400);
  assert.equal((await open(ravi, id, metresNorth(45))).status, 200);
});

test('opens only after its date, even at the right spot', async () => {
  const { id } = (await drop(asha, { unlockAt: TOMORROW })).data;
  const early = await open(ravi, id);
  assert.equal(early.status, 403);
  assert.deepEqual([early.data.tooFar, early.data.tooEarly], [false, true]);
  assert.ok(!JSON.stringify(early.data).includes('secret text'));

  await Capsule.updateOne({ _id: id }, { unlockAt: YESTERDAY });
  assert.equal((await open(ravi, id)).status, 200);
});

test('sorts by distance and reports it', async () => {
  await drop(asha, { ...metresNorth(3000), title: 'Far' });
  await drop(asha, { ...metresNorth(100), title: 'Near' });
  const { data } = await api(`/capsules?lat=${SPOT.lat}&lng=${SPOT.lng}`, { as: ravi });
  assert.deepEqual(data.map((c) => c.title), ['Near', 'Far']);
  assert.ok(Math.abs(data[0].distance - 100) < 1);
});

test('rejects capsules with invalid details', async () => {
  const invalid = [
    { lat: 91 }, { lng: null }, { title: ' ' }, { message: '' }, { message: 'x'.repeat(2001) },
    { unlockAt: 'someday' }, { unlockAt: undefined },
  ];
  for (const changes of invalid) {
    assert.equal((await drop(asha, changes)).status, 400, JSON.stringify(changes).slice(0, 60));
  }
  assert.equal(await Capsule.countDocuments(), 0);
});

test('fills the vault with dropped, received and opened capsules', async () => {
  const { id } = (await drop(asha)).data;
  const secret = (await drop(asha, { title: 'For Ravi', isPrivate: true })).data;
  await api(`/capsules/${secret.id}`, { as: ravi });
  await open(ravi, id);
  await open(ravi, id); // opening again changes nothing

  const mine = (await api('/vault', { as: asha })).data;
  assert.equal(mine.dropped.length, 2);
  assert.equal(mine.dropped.find((c) => c.id === id).openCount, 1);
  const his = (await api('/vault', { as: ravi })).data;
  assert.deepEqual(his.opened.map((c) => c.id), [id]);
  assert.deepEqual(his.received.map((c) => c.title), ['For Ravi']);
});

test('lets only the creator delete a capsule', async () => {
  const { id } = (await drop(asha)).data;
  await open(ravi, id);
  assert.equal((await api(`/capsules/${id}`, { method: 'DELETE', as: ravi })).status, 404);
  assert.equal((await api(`/capsules/${id}`, { method: 'DELETE', as: asha })).status, 200);
  assert.equal(await Opening.countDocuments(), 0);
  assert.equal((await api('/capsules/not-an-id', { as: asha })).status, 404);
});

test('sends live updates only to people who may see the capsule', async () => {
  const listen = (person) =>
    new Promise((resolve, reject) => {
      const socket = connect(origin, { auth: { token: person?.token }, reconnection: false });
      const seen = [];
      socket.onAny((event, data) => seen.push(`${event} ${data.title}`));
      socket.on('connect', () => resolve({ socket, seen }));
      socket.on('connect_error', reject);
    });
  await assert.rejects(listen(null), /no longer exists/);

  const [a, r, m] = await Promise.all([asha, ravi, meera].map(listen));
  const { id } = (await drop(asha, { title: 'Public' })).data;
  const secret = (await drop(asha, { title: 'Private', isPrivate: true })).data;
  await api(`/capsules/${secret.id}`, { as: ravi });
  await api(`/capsules/${secret.id}`, { method: 'PUT', as: asha, body: { ...sample, title: 'Private' } });
  await open(ravi, id);

  // The last event goes to Asha, so everything earlier has been sent by then
  for (let i = 0; i < 50 && a.seen.length < 4; i++) await new Promise((resolve) => setTimeout(resolve, 20));
  await new Promise((resolve) => setTimeout(resolve, 50));
  assert.deepEqual(a.seen, ['capsule:new Public', 'capsule:new Private', 'capsule:changed undefined', 'capsule:opened Public']);
  assert.deepEqual(r.seen, ['capsule:new Public', 'capsule:changed undefined']);
  assert.deepEqual(m.seen, ['capsule:new Public']);
  for (const { socket } of [a, r, m]) socket.close();
});

test('lets the creator edit a capsule until someone opens it', async () => {
  const { id } = (await drop(asha)).data;
  const edit = (as, changes) => api(`/capsules/${id}`, { method: 'PUT', as, body: { ...sample, ...changes } });
  assert.equal((await edit(ravi, { title: 'Mine now' })).status, 404);
  assert.equal((await edit(asha, { title: '' })).status, 400);
  const changed = await edit(asha, { title: 'New title', message: 'new text' });
  assert.deepEqual([changed.status, changed.data.title, changed.data.message], [200, 'New title', 'new text']);

  await open(ravi, id);
  assert.equal((await edit(asha, { title: 'Too late' })).status, 409);
});

test('shows only the creator who opened a capsule', async () => {
  const { id } = (await drop(asha)).data;
  await open(ravi, id);
  const { data } = await api(`/capsules/${id}/openings`, { as: asha });
  assert.deepEqual(data.map((o) => o.name), ['ravi']);
  assert.equal((await api(`/capsules/${id}/openings`, { as: ravi })).status, 404);
});

test('sends security headers that still allow map tiles', async () => {
  const { headers } = await fetch(`${origin}/api/health`);
  assert.match(headers.get('content-security-policy'), /img-src 'self' data: https:\/\/tile\.openstreetmap\.org/);
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('x-powered-by'), null);
});

test('sends mistyped addresses to the map, but not API routes', async () => {
  const page = await fetch(`${origin}/valut`, { redirect: 'manual' });
  assert.deepEqual([page.status, page.headers.get('location')], [302, '/']);
  assert.equal((await api('/nothing-here', { as: asha })).status, 404);
});

test('gives each browser its own guest without a login', async () => {
  const { status, data } = await api('/guest', { method: 'POST' });
  assert.deepEqual([status, data.user.name], [201, 'Guest']);
  const rename = (name) => api('/me', { method: 'PUT', as: data, body: { name } });
  assert.equal((await rename('Kabir')).data.name, 'Kabir');
  assert.equal((await rename(' ')).status, 400);
  assert.equal((await rename({ $ne: null })).status, 400);
  assert.equal((await api('/capsules')).status, 401);
  assert.equal((await api('/capsules', { as: { token: 'made-up' } })).status, 401);
});

test('keeps a private capsule off the map until its link is opened', async () => {
  const { id } = (await drop(asha, { isPrivate: true })).data;
  const count = async (as) => (await api('/capsules', { as })).data.length;
  assert.deepEqual([await count(asha), await count(ravi), await count(meera)], [1, 0, 0]);

  const viaLink = await api(`/capsules/${id}`, { as: ravi });
  assert.equal(viaLink.status, 200);
  assert.equal(viaLink.data.message, undefined);
  assert.deepEqual([await count(asha), await count(ravi), await count(meera)], [1, 1, 0]);
  assert.equal((await open(ravi, id, metresNorth(55))).status, 403);
  assert.equal((await open(ravi, id)).status, 200);
});

test('deletes a guest with everything they dropped', async () => {
  const person = await join('zoya');
  await drop(person);
  const { id } = (await drop(asha)).data;
  await open(person, id);
  const watcher = connect(origin, { auth: { token: ravi.token } });
  await new Promise((resolve) => watcher.on('connect', resolve));
  const update = new Promise((resolve) => watcher.on('capsule:removed', resolve));
  assert.equal((await api('/me', { method: 'DELETE', as: person })).status, 200);
  assert.deepEqual(await update, {});
  watcher.close();

  assert.equal((await api('/capsules', { as: person })).status, 401);
  assert.equal(await Capsule.countDocuments(), 1);
  assert.equal(await Opening.countDocuments(), 0);
});

test('upgrades data saved when the app had accounts', async () => {
  await User.collection.updateMany({}, [{ $set: { email: { $toString: '$_id' } } }]);
  await User.collection.createIndex({ email: 1 }, { unique: true });
  const old = { title: 'Old', location: { type: 'Point', coordinates: [SPOT.lng, SPOT.lat] }, unlockAt: new Date(), creator: new mongoose.Types.ObjectId() };
  await Capsule.collection.insertMany([{ ...old, recipientEmail: null }, { ...old, title: 'Old private', recipientEmail: 'x@example.com' }]);
  await prepareDatabase();
  assert.deepEqual((await api('/capsules', { as: ravi })).data.map((c) => c.title), ['Old']);
  assert.equal((await api('/guest', { method: 'POST' })).status, 201);
});
