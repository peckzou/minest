'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '../..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');
const source = read('spatial-home/js/core-nav.js');
const termsSource = read('tools/design-baseline/terms.js');
const app = read('spatial-home/js/app.js');
const start = app.indexOf('  function clunSrc(inside)');
const launch = app.slice(start, app.indexOf('  /* 开屏放着的时候', start));
const systemBar = read('tools/system-bar/system-bar.js');
const systemClose = systemBar.match(/  function close\(b\) \{[\s\S]*?\n  \}/)[0];
const systemDockTap = systemBar.slice(systemBar.indexOf('  var dockTap ='), systemBar.indexOf('  function key('));
const systemKey = systemBar.match(/  function key\(cls, label, inner, fn\) \{[\s\S]*?\n  \}\n/)[0];
const systemBack = systemBar.match(/  function back\(b\) \{[\s\S]*?\n  \}/)[0];
const inRoom = systemBar.match(/  function inRoom\(\) \{[\s\S]*?\n  \}/)[0];
const exitHome = app.match(/  function exitHome\(force\)[^\n]+/)[0];
const roomExit = app.match(/  function exitRoom\(\) \{[\s\S]*?\n  if \(\$\('setExit'\)\)[^\n]+/)[0];
const leaveForDiscover = read('tools/discovery/discovery.js').match(/  function leaveForDiscover\(run\) \{[\s\S]*?\n  \}/)?.[0];
const click = target => Object.defineProperty(new Event('click', { cancelable: true }), 'target', { value: target });

class Element extends EventTarget {
  constructor() {
    super();
    this.style = {};
    this.isConnected = true;
    this.attrs = new Map();
  }
  setAttribute(key, value) { this.attrs.set(key, value); }
  removeAttribute(key) { this.attrs.delete(key); }
  focus() { this.focused = true; }
  remove() { this.isConnected = false; }
}

function setup(fixed = true) {
  const window = new EventTarget();
  window.__MINEST_CORE_NAV__ = fixed;
  window.__MINEST_DUO__ = true;
  window.innerWidth = 390;
  window.innerHeight = 844;
  const body = new Element();
  const nav = new Element();
  const frame = new Element();
  const buttons = Object.fromEntries(['today', 'study', 'journal'].map(key => [key, new Element()]));
  for (const [key, button] of Object.entries(buttons)) {
    button.dataset = { core: key };
    button.closest = () => button;
  }
  nav.querySelector = () => buttons.today;
  const topLayer = [];
  for (const el of [nav, frame]) {
    el.showPopover = () => topLayer.push(el);
    el.hidePopover = () => topLayer.splice(topLayer.indexOf(el), 1);
    el.matches = sel => sel === ':popover-open' && topLayer.includes(el);
  }
  frame.contentWindow = {};
  body.prepend = el => { body.firstChild = el; };
  body.appendChild = () => {};
  const routine = new Element();
  const roomExitButton = new Element();
  roomExitButton.click = () => roomExitButton.dispatchEvent(new Event('click'));
  const panel = new Element();
  const discover = new Element();
  discover.isConnected = false;
  let activeDiscover = discover;
  const exit = new Element();
  panel.querySelector = () => exit;
  const calls = [];
  let watcher, now = 1000, todayOpen = false, roomOpen = false;
  vm.runInNewContext(read('tools/system-bar/motion-gesture.js'), { window, performance: { now: () => now } });
  window.MinestRoutine = {
    isOpen: () => todayOpen,
    open: async () => { todayOpen = true; calls.push('today'); }
  };
  window.MinestDuo = { desk: () => calls.push('study') };
  window.MinestSpatialHome = { isOpen: () => roomOpen, api: () => ({ state: () => ({ inFeature: false }) }) };
  window.MinestInspire = { library: tab => calls.push('journal:' + tab) };
  window.MinestDiscover = { isOpen: () => activeDiscover.isConnected };
  const document = Object.assign(new EventTarget(), {
    body, head: { appendChild(el) { this.style = el.textContent; } },
    createElement: tag => ({ nav, iframe: frame })[tag] || new Element(),
    querySelector: selector => selector.startsWith('.mn-routine') && window.MinestRoutine.isOpen() ? routine :
      ['.duo-desk', '.ins'].includes(selector) ? panel : selector === '.dv' && activeDiscover.isConnected ? activeDiscover : null
  });
  const context = vm.createContext({
    window, document, Event, navigator: {}, location: { protocol: 'https:', search: '' },
    Date: { now: () => now },
    performance: { now: () => now },
    $(id) { return id === 'exitBtn' ? roomExitButton : null; },
    exitHome(force) { assert.equal(force, true); roomOpen = false; calls.push('leave room'); },
    press(id) { if (id !== 'sh-exitBtn') return false; roomExitButton.click(); return true; },
    snap() {}, esc() { return true; },
    haptic() {}, pressFx() {},
    gesture: window.MinestMotion.gesture,
    hook(action) { if (action !== 'close') return false; todayOpen = false; calls.push('close'); return true; },
    setTimeout() { return 1; }, clearTimeout() {}, setInterval() { return 1; }, clearInterval() {},
    prefetchRoom() {}, MutationObserver: class {
      constructor(cb) { watcher = cb; }
      observe() {}
      disconnect() {}
    }
  });
  vm.runInContext([termsSource, systemDockTap, source, launch, systemClose, systemBack, inRoom, systemKey, roomExit,
    'clunFirst(function () { window.roomOpened = true; });'].join('\n'), context);
  context.L = { el: panel };
  context.closeLib = () => panel.remove();
  context.openDiscover = () => { discover.isConnected = true; };
  return { nav, frame, buttons, window, calls, panel, routine, exit, discover, styles: document.head.style,
    dockClose: vm.runInContext("key('mn-sk-close', 'Close', '', close)", context),
    dockBack: vm.runInContext("key('mn-sk-back', 'Back', '', back)", context),
    dockToggle: vm.runInContext("key('mn-sk-tools', 'Tools', '', function () {})", context),
    roomExitButton,
    enterRoom() {
      window.dispatchEvent(Object.assign(new Event('message'), { source: frame.contentWindow, data: { clun: 'enter' } }));
      roomOpen = window.roomOpened === true;
      context.ctx = 'room';
    },
    advanceTime(ms) { now += ms; },
    closePanel() { panel.remove(); watcher(); },
    exploreDiscover() { vm.runInContext(leaveForDiscover + '\nleaveForDiscover(openDiscover);', context); watcher(); },
    replaceDiscover() {
      activeDiscover.remove();
      activeDiscover = new Element();
      watcher();
      return activeDiscover;
    },
    flush: () => watcher(),
    exitFullscreen() {
      frame.hidePopover();
      frame.showPopover();
      document.dispatchEvent(new Event('fullscreenchange'));
      return topLayer.at(-1);
    },
    closeFromDock() { vm.runInContext('close({});', context); } };
}

(async () => {
  for (const page of ['index.html', 'iphone.html', 'ipad.html', ...['iphone.html', 'iphone18.0.html', 'ipad.html'].map(file => 'ios/Minest/Minest/' + file)]) {
    const html = read(page);
    const roomPath = html.match(/id="mn-spatial-home" data-src="\/([^"]+)"/)?.[1];
    const room = roomPath ? read(roomPath) : html;
    assert.ok(html.includes('<script id="mn-core-nav-js">\n' + source + '</script>'), page + ': core nav bundle');
    assert.ok(html.includes(systemDockTap + systemKey), page + ': Dock capture precedes the system key handlers');
    assert.ok(html.includes(systemKey), page + ': system dock key handlers');
    const expectedClose = page.endsWith('ipad.html') ? systemClose.replace("    if (hook('close', b)) return;\n", '') : systemClose;
    assert.ok(html.includes(expectedClose), page + ': system dock close');
    assert.ok(room.includes(exitHome), page + ': room exit cleanup');
    assert.ok(room.includes(roomExit), page + ': room close');
    assert.ok(room.includes(launch.slice(launch.indexOf('    function end('))), page + ': opening close handlers');
    assert.ok(html.includes(leaveForDiscover), page + ': Journal–Discover handoff helper');
    assert.ok(html.includes("p.action.type === 'discover') leaveForDiscover(function () { explore(p, c); });"), page + ': Discover prompt handoff');
    assert.ok(html.includes("item.kind === 'discover') { leaveForDiscover(function () { applyGrow(item); });"), page + ': Discover Grow handoff');
    assert.ok(html.includes("if (x.ctx && x.ctx.bid && x.ctx.card) { MinestDiscover.open({ bid: x.ctx.bid, cardId: x.ctx.card, tool: a.target }); }"), page + ': contextual suggestions update Discover without closing it');
  }
  assert.ok(!read('iPhoneDuo.html').includes('<script id="mn-core-nav-js">'));
  {   // as shipped: no fixed bar; × leaves the opening for the board
    const { window, frame, nav, calls, dockClose } = setup(false);
    assert.equal(window.MinestCoreNav.fixed, false);
    assert.notEqual(nav.attrs.get('popover'), 'manual', 'the bar is not put over the opening');
    assert.equal(window.MinestCoreNav.closeOpening(), true);
    assert.equal(frame.isConnected, false, '× leaves the opening');
    await window.MinestCoreNav.showToday();
    assert.equal(window.MinestRoutine.isOpen(), false, 'and does not open Today over the board');
    assert.equal(window.roomOpened, undefined, 'nor the room');
    assert.deepEqual(calls, []);
    assert.equal(window.MinestCoreNav.closeOpening(), false);
  }
  {
    const { window, frame, nav, buttons, calls, discover, styles } = setup();
    frame.dispatchEvent(new Event('minest:leave-opening'));
    discover.isConnected = true;
    nav.dispatchEvent(click(buttons.today));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(window.MinestRoutine.isOpen(), true);
    assert.deepEqual(calls, ['today']);
    assert.equal(discover.isConnected, true, 'opening Today keeps standalone Discover available underneath');
    assert.doesNotMatch(styles, /:has\(\.dv/, 'standalone Discover must not suppress the Today timeline or shortcuts');
  }
  {
    const { nav, buttons, routine, discover, exploreDiscover, replaceDiscover, flush } = setup();
    nav.dispatchEvent(click(buttons.journal));
    await new Promise(resolve => setImmediate(resolve));
    exploreDiscover();
    assert.equal(discover.isConnected, true);
    assert.equal(routine.inert, true, 'do not restore Today during the Journal-to-Discover handoff');
    assert.equal(nav.hidden, true);
    assert.equal(buttons.journal.focused, undefined);
    const nextActivity = replaceDiscover();
    assert.equal(routine.inert, true, 'replacing the Discover overlay does not restore Today while Discover is still open');
    assert.equal(nav.hidden, true);
    nextActivity.remove();
    flush();
    assert.equal(routine.inert, false);
    assert.equal(nav.hidden, false);
    assert.equal(buttons.journal.focused, true, 'Discover close returns focus to Journal on Today');
  }
  {
    const { nav, exitFullscreen } = setup();
    assert.equal(exitFullscreen(), nav, 'when fullscreen ends, the shortcuts go back above Clun');
  }
  {
    const { frame, nav, buttons, panel, styles, closePanel } = setup();
    frame.dispatchEvent(new Event('minest:leave-opening'));
    nav.dispatchEvent(click(buttons.journal));
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(panel.attrs.get('data-core-panel'), '', 'Journal opened by the shortcut uses the task layer');
    const liveArcade = read('tools/web31/minest-live.js');
    const arcadeLayers = Array.from(liveArcade.matchAll(/z-index:(214748\d+)/g), match => Number(match[1]));
    const taskLayer = Number(styles.match(/\.ins\[data-core-panel\]\{z-index:(\d+)/)?.[1]);
    assert.ok(arcadeLayers.length && taskLayer > Math.max(...arcadeLayers), 'the task layer must clear Live Arcade');
    closePanel();
  }
  {
    const { styles } = setup();
    const journalLayer = Number(styles.match(/\.ins\[data-core-panel\]\{z-index:(\d+)/)?.[1]);
    const toastLayer = Number(styles.match(/html:has\(\.ins\[data-core-panel\]\) \.lg-toast-host\{z-index:(\d+)/)?.[1]);
    assert.ok(toastLayer > journalLayer, 'the Journal delete Undo toast stays above the shortcut panel');
  }

  for (const route of ['pointer', 'click', 'iframe']) {
    const { nav, frame, window, calls, closeFromDock } = setup();
    assert.match(nav.innerHTML, /data-core="today".*?lang="zh-CN">今天<.*lang="en">Today<.*data-core="study".*?lang="zh-CN">学习<.*lang="en">Study<.*data-core="journal".*?lang="zh-CN">记录<.*lang="en">Journal</);
    assert.equal(nav.attrs.get('aria-label'), '日常任务 · Daily tasks');
    assert.equal(nav.attrs.get('popover'), 'manual');
    if (route === 'iframe') {
      window.dispatchEvent(Object.assign(new Event('message'), { source: {}, data: { clun: 'close' } }));
      assert.deepEqual(calls, []);
      window.dispatchEvent(Object.assign(new Event('message'), { source: frame.contentWindow, data: { clun: 'close' } }));
    } else if (route === 'click') {
      const dockClose = click({ closest: () => true });
      assert.equal(window.dispatchEvent(dockClose), false, 'the opening owns the Dock ×');
    } else closeFromDock();
    assert.deepEqual(calls, ['today']);
    assert.equal(frame.isConnected, false);
    assert.equal(window.roomOpened, undefined, '× must not enter the room');
  }

  {
    const { dockClose, advanceTime, frame, window, calls } = setup();
    const pointer = { pointerId: 2, button: 0, clientX: 362, clientY: 702 };
    const dispatch = (type, props) => dockClose.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));
    dispatch('pointerdown', pointer);
    dispatch('pointerup', pointer);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(frame.isConnected, false);
    assert.equal(window.MinestRoutine.isOpen(), true);
    advanceTime(1500);
    dispatch('click', { detail: 1, pointerId: pointer.pointerId });
    assert.equal(window.MinestRoutine.isOpen(), true, 'the browser click from the same tap must not close Today even if delayed');
    assert.deepEqual(calls, ['today']);
    dispatch('click', { detail: 0, pointerId: -1 });
    assert.deepEqual(calls, ['today', 'close'], 'a keyboard activation still closes Today');
    dispatch('pointerdown', pointer);
    dispatch('pointercancel', pointer);
    dispatch('click', { detail: 1, pointerId: pointer.pointerId });
    assert.deepEqual(calls, ['today', 'close', 'close'], 'click still works when pointerup did not activate the key');
  }

  {
    const { dockToggle, advanceTime, window } = setup();
    const pointer = { pointerId: 7, pointerType: 'touch', button: 0, clientX: 362, clientY: 702 };
    const dispatch = (type, props) => window.dispatchEvent(Object.assign(new Event(type, { cancelable: true }), props));
    const activate = () => {
      dispatch('pointerdown', pointer);
      for (const type of ['pointerdown', 'pointerup']) dockToggle.dispatchEvent(Object.assign(new Event(type), pointer));
    };
    const compat = (inDock = true, props = {}) =>
      window.dispatchEvent(Object.assign(click({ closest: selector => selector === '.mn-bdock' && inDock }),
        { detail: 1, ...pointer, ...props }));
    let laterCapture = 0;
    window.addEventListener('click', () => { laterCapture++; }, true);
    activate();
    assert.equal(compat(false), true, 'a click outside the Dock is not intercepted');
    assert.equal(compat(true, { pointerId: 8 }), true, 'another pointer is not intercepted');
    assert.equal(compat(true, { pointerType: 'mouse' }), true, 'mouse clicks are not swallowed by a touch');
    assert.equal(compat(true, { detail: 0, pointerId: -1, pointerType: '' }), true, 'keyboard activation is not intercepted');
    assert.equal(compat(), false, 'a compatibility click retargeted anywhere inside the Dock is prevented');
    assert.equal(laterCapture, 4, 'the retargeted click cannot reach later capture handlers or the clicked key');
    assert.equal(compat(), true, 'only the trailing click is swallowed');
    activate();
    advanceTime(401);
    assert.equal(compat(), true, 'the Dock suppression expires');
    activate();
    dispatch('pointerdown', pointer);
    assert.equal(compat(), true, 'a new press reusing the pointer ID is not swallowed');
  }

  for (const route of ['dockClose', 'roomExitButton', 'dockBack']) {
    const { [route]: control, enterRoom, calls, window } = setup();
    enterRoom();
    assert.equal(window.MinestSpatialHome.isOpen(), true);
    window.MinestDuoPages = { current: () => null };
    control.dispatchEvent(new Event('click'));
    assert.equal(window.MinestSpatialHome.isOpen(), false, route + ' exits the room');
    assert.equal(window.MinestRoutine.isOpen(), true, route + ' opens Today');
    assert.deepEqual(calls, ['leave room', 'today']);
  }
  {
    const classes = new Set(), card = { hidden: true };
    const body = { hidden: false, classList: { add: c => classes.add(c), remove: c => classes.delete(c) } };
    let todayOpen = false;
    const elements = { settings: {}, skip: {} };
    const context = vm.createContext({
      window: { MinestCoreNav: { showToday() { todayOpen = true; } } },
      body, card, setEl: elements.settings, $: id => elements[id],
      room: { envId: 'victorian' }, busy: false, skipRun: false, walkTo: null,
      inFeature: null, paused: false, cineScene: null,
      B: { FEATURES: {}, needsHost: () => false, release() {} },
      third: () => false, setHot() {}, snapSave() {}, save() {}, showHint() {},
      async flyLook() {}, async animK() {}, async flyHome() {}
    });
    const cards = app.slice(app.indexOf('  function esc(s)'), app.indexOf('  /* ------------------------------------------------------------ the flow:'));
    const activate = app.match(/  function activate\(o\) \{[\s\S]*?\n  \}/)[0];
    const comeBack = app.match(/  function comeBack\(o\) \{[\s\S]*?\n  \}/)[0];
    vm.runInContext([cards, activate, comeBack, exitHome, roomExit,
      "activate({ id: 'mochi', focus: {}, card: () => ({ title: 'Mochi' }) });"].join('\n'), context);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(card.hidden, false, 'Mochi is waiting for a card choice');
    assert.equal(context.busy, true);
    vm.runInContext('exitRoom();', context);
    assert.equal(todayOpen, true);
    assert.equal(body.hidden, true);
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(context.busy, false, 'room exit must cancel the card and finish the return flow');
    assert.equal(classes.has('busy'), false, 'room controls must be available on return');
    assert.equal(card.hidden, true);
  }
  {
    const { dockClose, enterRoom, calls, window } = setup();
    enterRoom();
    window.MinestDuoPages = { current: () => ({ id: 'settings' }) };
    dockClose.dispatchEvent(new Event('click'));
    assert.equal(window.MinestSpatialHome.isOpen(), true, 'a dock close still gives priority to the page above the room');
    assert.deepEqual(calls, ['close']);
  }

  for (const key of ['study', 'journal']) {
    const { nav, buttons, calls, closePanel, routine, exit } = setup();
    nav.dispatchEvent(click(buttons[key]));
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(calls, ['today', key === 'study' ? 'study' : 'journal:all']);
    assert.equal(routine.inert, true);
    assert.equal(nav.hidden, true);
    assert.equal(exit.focused, true);
    closePanel();
    assert.equal(routine.inert, false);
    assert.equal(nav.hidden, false);
    assert.equal(buttons[key].focused, true);
  }

  {
    const { frame, window, calls, closeFromDock } = setup();
    window.innerWidth = 393;
    window.innerHeight = 852;
    window.dispatchEvent(new Event('resize'));
    assert.equal(frame.style.width, '393px');
    assert.equal(frame.style.height, '852px');
    closeFromDock();
    assert.deepEqual(calls, ['today'], 'the Dock × still opens Today after an iPhone viewport resize');
    assert.equal(frame.isConnected, false);
    assert.equal(window.roomOpened, undefined);
  }

  for (const key of ['study', 'journal']) {
    const { frame, nav, buttons, calls, closePanel, routine } = setup();
    frame.dispatchEvent(new Event('minest:leave-opening'));
    nav.dispatchEvent(click(buttons[key]));
    await new Promise(resolve => setImmediate(resolve));
    closePanel();
    assert.deepEqual(calls, ['today', key === 'study' ? 'study' : 'journal:all'], 'closing a shortcut from the board returns to Today');
    assert.equal(routine.inert, false);
  }

  const { frame, window, calls } = setup();
  window.dispatchEvent(Object.assign(new Event('message'), { source: frame.contentWindow, data: { clun: 'enter' } }));
  assert.equal(window.roomOpened, true, 'explicit entry still opens the room');
  assert.deepEqual(calls, []);
  console.log('core-nav: fixed entry points, Today close route, and focus restoration ok');
})().catch(error => { console.error(error); process.exitCode = 1; });
