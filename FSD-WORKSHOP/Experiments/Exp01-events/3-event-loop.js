// Experiment 1.3: visualize the event loop
const fs = require('fs');

console.log('1. sync start');

setTimeout(() => console.log('timers phase: setTimeout 0'), 0);
setImmediate(() => console.log('check phase: setImmediate'));

Promise.resolve().then(() => console.log('4. promise microtask'));
process.nextTick(() => console.log('3. process.nextTick'));

// Inside an I/O callback the order is guaranteed: setImmediate, then setTimeout
fs.readFile(__filename, () => {
  setTimeout(() => console.log('inside I/O: setTimeout (second)'), 0);
  setImmediate(() => console.log('inside I/O: setImmediate (first)'));
});

console.log('2. sync end');

// Steps 1 to 4 always print in this order.
// At the top level, setTimeout 0 and setImmediate can swap between runs.
