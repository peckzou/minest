(function () {
  'use strict';
  var embedded = false;
  try {
    embedded = parent !== window && parent.location.origin === location.origin &&
      new URLSearchParams(location.search).get('embedded') === '1';
  } catch (e) {}
  var back = document.getElementById('back');
  var permissions = document.querySelectorAll('a[href*="tab=perms"]');
  if (embedded) {
    document.querySelectorAll('[data-host-action]').forEach(function (button) { button.hidden = false; });
    back.href = '#';
    back.dataset.hostAction = 'close';
    document.querySelectorAll('[data-fallback]').forEach(function (note) { note.hidden = true; });
    permissions.forEach(function (link) {
      link.target = '_blank';
      link.rel = 'noopener';
    });
    document.addEventListener('click', function (e) {
      var action = e.target.closest('[data-host-action]');
      if (!action) return;
      e.preventDefault();
      parent.postMessage({ type: 'minest-privacy-action', action: action.dataset.hostAction }, location.origin);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') parent.postMessage({ type: 'minest-privacy-action', action: 'close' }, location.origin);
    });
  } else if (new URLSearchParams(location.search).get('native') === '1') {
    back.parentElement.removeChild(back);
    permissions.forEach(function (link) { link.hidden = true; });
    document.querySelectorAll('[data-native-route]').forEach(function (note) { note.hidden = false; });
  }
})();
