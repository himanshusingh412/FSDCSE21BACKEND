import assert from 'node:assert/strict';
import { test } from 'node:test';
import { filterCapsules, formatDistance, lockState, statusText, timeUntil } from '../src/capsule.js';

const NOW = new Date('2027-01-10T12:00:00Z');
const sealed = { title: 'Exam notes', placeName: 'Library', creatorName: 'Asha', distance: 20, unlockAt: '2027-02-01T00:00:00Z' };
const ready = { ...sealed, title: 'Chai', placeName: 'Canteen', unlockAt: '2027-01-01T00:00:00Z' };
const far = { ...ready, title: 'Fort', distance: 51 };

test('is ready only when both the place and date locks are off', () => {
  assert.equal(lockState(ready, NOW).ready, true);
  assert.equal(lockState(sealed, NOW).ready, false);
  assert.equal(lockState(far, NOW).ready, false);
  assert.equal(lockState({ ...ready, distance: 50 }, NOW).ready, true);
  assert.equal(lockState({ ...ready, distance: null }, NOW).ready, false);
  assert.equal(lockState({ ...ready, message: 'read' }, NOW).ready, false);
});

test('says what a person can do next', () => {
  const status = (capsule) => statusText(capsule, lockState(capsule, NOW));
  assert.equal(status(ready), 'Ready to open');
  assert.equal(status(far), 'Go there to open');
  assert.match(status(sealed), /^Sealed until /);
  assert.equal(status({ ...far, distance: null }), 'Needs your location');
  assert.equal(status({ ...far, openedAt: NOW }), 'Opened');
});

test('filters by lock and searches title, place and person', () => {
  const titles = (filter, search = '') => filterCapsules([sealed, ready, far], { filter, search }, NOW).map((c) => c.title);
  assert.deepEqual(titles('All'), ['Exam notes', 'Chai', 'Fort']);
  assert.deepEqual(titles('Ready to open'), ['Chai']);
  assert.deepEqual(titles('Sealed'), ['Exam notes']);
  assert.deepEqual(titles('All', ' CANTEEN '), ['Chai', 'Fort']);
  assert.deepEqual(titles('Sealed', 'chai'), []);
});

test('formats distances and countdowns', () => {
  assert.equal(formatDistance(49.6), '50 m');
  assert.equal(formatDistance(999.7), '1 km');
  assert.equal(formatDistance(4800), '4.8 km');
  assert.match(timeUntil('2027-01-13T12:00:00Z', NOW), /3 days/);
  assert.match(timeUntil('2027-01-10T12:00:30Z', NOW), /30 seconds/);
});
