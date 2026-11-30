(function (root) {
  'use strict';
  try {
    var parent = root.parent;
    if (parent !== root && parent.Minest3D && parent.THREE) {
      root.THREE = Object.assign({}, parent.THREE);
      return;
    }
  } catch (e) {}
  root.document.write('<script src="../../vendor/three.min.js"><\/script>');
})(window);
