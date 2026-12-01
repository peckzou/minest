'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.join(__dirname, '../..');
const source = fs.readFileSync(path.join(root, 'tools/knowledge/hub.js'), 'utf8');
const page = fs.readFileSync(path.join(root, 'iPhoneDuo.html'), 'utf8');
const refs = Array.from(page.matchAll(/className: 'mai-tools', ref: ([^,]+), children:/g), m => m[1]);
assert.equal(refs.length, 2, 'both AI message variants bind their toolbar');

function toolbar() {
  const buttons = [];
  return {
    buttons,
    querySelector: () => buttons[0],
    appendChild: b => buttons.push(b),
  };
}

const existing = toolbar();
const handlers = {};
const posted = [];
const document = {
  addEventListener: (type, cb) => { handlers[type] = cb; },
  querySelectorAll: () => [existing],
  createElement: () => ({ setAttribute(name, value) { this[name] = value; } }),
};
const window = { webkit: { messageHandlers: { minestBridge: { postMessage: msg => posted.push(msg) } } } };
const context = vm.createContext({ document, window, location: { protocol: 'file:' } });
vm.runInContext(source, context);
assert.equal(existing.buttons.length, 1, 'a toolbar rendered before the hub is initialized is enhanced too');

for (const [index, role] of ['user', 'assistant'].entries()) {
  const mount = vm.runInContext(refs[index], context);
  const tools = toolbar();
  mount(tools);
  mount(null);
  mount(tools);
  assert.equal(tools.buttons.length, 1, 'remounting a toolbar does not duplicate the capture button');
  const [button] = tools.buttons;
  assert.equal(button['aria-label'], '记为决定');
  const message = {
    querySelector: () => ({ innerText: 'message text' }),
    classList: { contains: cls => cls === role },
    previousElementSibling: {
      classList: { contains: cls => cls === 'mai-msg' || cls === 'user' },
      querySelector: () => ({ innerText: 'question text' }),
    },
  };
  button.closest = selector => selector === '.kh-cap' ? button : message;
  handlers.click({ target: button, preventDefault() {}, stopPropagation() {} });
  const request = posted.pop();
  assert.equal(request.action, 'openPage');
  const payload = JSON.parse(decodeURIComponent(request.url.split('#capture=')[1]));
  assert.equal(payload.text, 'message text');
  assert.equal(payload.context, role === 'assistant' ? 'question text' : '');
  assert.equal(payload.role, role);
}
console.log('capture-toolbar: ok');
