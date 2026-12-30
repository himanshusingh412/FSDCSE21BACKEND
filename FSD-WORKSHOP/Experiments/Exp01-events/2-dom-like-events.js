// Experiment 1.2: DOM-like event handling using EventEmitter
const EventEmitter = require('events');

class Button extends EventEmitter {
  constructor(id) {
    super();
    this.id = id;
  }

  addEventListener(type, handler) {
    this.on(type, handler);
  }

  removeEventListener(type, handler) {
    this.off(type, handler);
  }

  // Like the browser, pass an event object to every handler
  dispatch(type) {
    this.emit(type, { type, target: this });
  }
}

const button = new Button('submit-btn');

const onClick = (event) => console.log(`${event.type} on #${event.target.id}`);
button.addEventListener('click', onClick);
button.addEventListener('mouseover', (event) => {
  console.log(`${event.type} on #${event.target.id}`);
});

button.dispatch('mouseover');
button.dispatch('click');

button.removeEventListener('click', onClick);
button.dispatch('click'); // prints nothing, the handler was removed
console.log('Click listeners left:', button.listenerCount('click'));
