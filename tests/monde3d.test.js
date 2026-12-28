"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const world3d = require("../monde3d.js");

const ASPECT = 1000 / 640;

function closeTo(actual, expected, tolerance = 0.0001) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} doit être proche de ${expected}`);
}

test("le point visé par la caméra est au centre de l’écran", () => {
  const point = world3d.project(500, 400, ASPECT);
  closeTo(point.x, 0);
  closeTo(point.y, 0);
});

test("le centre de l’écran correspond au point visé sur le terrain", () => {
  const point = world3d.unproject(0, 0, ASPECT);
  closeTo(point.x, 500);
  closeTo(point.y, 400);
});

test("projection et conversion du pointeur sont inverses", () => {
  [[120, 120], [880, 520], [500, 320], [160, 440], [840, 560]].forEach(([x, y]) => {
    const projected = world3d.project(x, y, ASPECT);
    const point = world3d.unproject(projected.x, projected.y, ASPECT);
    closeTo(point.x, x);
    closeTo(point.y, y);
  });
});

test("projection et conversion du pointeur sont inverses à hauteur de monstre", () => {
  [40, 80, 120].forEach(height => {
    [[120, 120], [500, 320], [880, 520]].forEach(([x, y]) => {
      const projected = world3d.project(x, y, ASPECT, height);
      const point = world3d.unproject(projected.x, projected.y, ASPECT, height);
      closeTo(point.x, x);
      closeTo(point.y, y);
    });
  });
});

test("la perspective respecte la gauche, la droite et la profondeur", () => {
  assert.ok(world3d.project(100, 320, ASPECT).x < world3d.project(900, 320, ASPECT).x);
  assert.ok(world3d.project(500, 100, ASPECT).y > world3d.project(500, 540, ASPECT).y);
});

test("un rayon au-dessus de l’horizon ne touche pas le sol", () => {
  assert.equal(world3d.unproject(0, 2, ASPECT), null);
});

test("les matrices de caméra contiennent des nombres finis", () => {
  [...world3d.perspective(ASPECT), ...world3d.lookAt()].forEach(value => {
    assert.equal(Number.isFinite(value), true);
  });
});
