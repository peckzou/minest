  function openPrivacy(trigger) {
    var url = 'privacy-data-access/';
    if (location.protocol === 'file:') {
      var bridge = window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.minestBridge;
      if (bridge) bridge.postMessage({ action: 'openPage', url: 'https://minest-app.vercel.app/' + url + '?native=1', title: '隐私与数据访问' });
      return;
    }
    var dialog = document.createElement('dialog');
    dialog.setAttribute('aria-label', '隐私与数据访问');
    dialog.style.cssText = 'border:0;padding:0;margin:auto;width:100%;height:100%;max-width:none;max-height:none;';
    var frame = document.createElement('iframe');
    frame.title = '隐私与数据访问';
    frame.style.cssText = 'display:block;border:0;width:100%;height:100%;';
    frame.src = url + '?embedded=1';
    function receive(e) {
      if (e.origin !== location.origin || e.source !== frame.contentWindow || !e.data || e.data.type !== 'minest-privacy-action') return;
      var action = e.data.action;
      if (action === 'close') dialog.close();
      if (action === 'profile') {
        dialog.close();
        var name = el && el.querySelector('[data-sname]');
        if (name) name.focus();
      }
      if (action === 'journal') {
        var world = window.MinestUniverse;
        if (world && world.openInspiration && window.MinestInspire) { dialog.close(); close(); world.openInspiration('answered'); }
      }
      if (action === 'sync') {
        var sync = document.querySelector('[data-mn="cloud"]');
        if (sync) { dialog.close(); close(); sync.click(); }
      }
    }
    dialog.addEventListener('close', function () {
      window.removeEventListener('message', receive);
      dialog.remove();
      if (document.activeElement === document.body && trigger.isConnected) trigger.focus();
    }, { once: true });
    window.addEventListener('message', receive);
    dialog.appendChild(frame);
    document.body.appendChild(dialog);
    dialog.showModal();
    frame.focus();
  }
