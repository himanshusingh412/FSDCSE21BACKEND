// Experiment 1.1: custom EventEmitter that triggers "greet" and "exit"
const EventEmitter = require('events');

class MyEmitter extends EventEmitter {}

const emitter = new MyEmitter();

emitter.on('greet', (name) => {
  console.log(`Hello ${name}, welcome to FSD Workshop!`);
});

// once() removes the listener after the first call
emitter.once('exit', () => {
  console.log('Exiting the application...');
});

emitter.emit('greet', 'Himanshu');
emitter.emit('greet', 'CSE-21');
emitter.emit('exit');

// emit() returns false when nobody is listening
console.log('Was the second exit handled?', emitter.emit('exit'));
