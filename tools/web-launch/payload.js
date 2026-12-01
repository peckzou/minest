(function (root) {
  'use strict';
  var doc = root.document, loads = Object.create(null);

  function load(id, init) {
    if (!loads[id]) loads[id] = Promise.resolve().then(function () {
      var tag = doc.getElementById(id), url = tag && tag.getAttribute('data-src');
      if (!url) throw new Error('No web payload: ' + id);
      return root.fetch(url, { mode: 'same-origin' });
    }).then(function (response) {
      if (!response.ok) throw new Error('Web payload did not load: ' + id);
      return response.text();
    }).then(init).catch(function (error) {
      delete loads[id];
      throw error;
    });
    return loads[id];
  }

  function evaluate(text) {
    var script = doc.createElement('script');
    script.textContent = text;
    doc.body.appendChild(script);
    script.remove();
  }

  function script(id, name) {
    if (root[name]) return Promise.resolve(root[name]);
    return load(id, function (text) {
      if (!root[name]) evaluate(text);
      if (!root[name]) throw new Error('Web payload did not initialize: ' + id);
      return root[name];
    });
  }

  function studio() {
    return script('mn-assets3d-src', 'MinestAssets3D').catch(function () { return null; });
  }

  function entry(load, show) {
    var pending;
    return {
      open: function () {
        if (!pending) {
          var task = pending = load().then(function (value) {
            if (pending !== task) return;
            pending = null;
            return show(value);
          }, function () {
            if (pending !== task) return;
            pending = null;
            if (root.toast) root.toast('加载失败，请重试 · Could not load. Try again.');
          });
        }
        return pending;
      },
      cancel: function () { pending = null; },
      pending: function () { return !!pending; }
    };
  }

  root.MinestWebPayload = { load: load, evaluate: evaluate, script: script, studio: studio, entry: entry };
})(window);
