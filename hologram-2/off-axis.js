/* Both projector editions look through two physical rectangles from one eye. */
(function (T) {
  'use strict';
  var va = new T.Vector3(), vb = new T.Vector3(), vc = new T.Vector3();
  var vr = new T.Vector3(), vu = new T.Vector3(), vn = new T.Vector3(), basis = new T.Matrix4();
  window.HOLO.offAxis = function (cam, pa, pb, pc, eye) {
    vr.subVectors(pb, pa).normalize(); vu.subVectors(pc, pa).normalize();
    vn.crossVectors(vr, vu).normalize();
    va.subVectors(pa, eye); vb.subVectors(pb, eye); vc.subVectors(pc, eye);
    var near = 0.5, k = near / Math.max(0.01, -va.dot(vn));
    cam.projectionMatrix.makePerspective(vr.dot(va) * k, vr.dot(vb) * k, vu.dot(vc) * k, vu.dot(va) * k, near, 400);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    cam.position.copy(eye);
    cam.quaternion.setFromRotationMatrix(basis.makeBasis(vr, vu, vn));
    cam.updateMatrixWorld(true);
  };
})(THREE);
