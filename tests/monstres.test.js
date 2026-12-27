"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const game = require("../monstres.js");

function pen(locked) {
  return { id: "enclos-1", world: "meadow", x: 100, y: 100, w: 300, h: 240, locked: Boolean(locked) };
}

test("normalizeRect accepte un glisser dans toutes les directions", () => {
  assert.deepEqual(game.normalizeRect(300, 260, 100, 80), { x: 100, y: 80, w: 200, h: 180 });
  assert.deepEqual(game.normalizeRect(100, 80, 300, 260), { x: 100, y: 80, w: 200, h: 180 });
});

test("circleIntersectsRect détecte le contact et la séparation", () => {
  const rect = { x: 100, y: 100, w: 50, h: 50 };
  assert.equal(game.circleIntersectsRect(90, 125, 10, rect), true);
  assert.equal(game.circleIntersectsRect(89, 125, 10, rect), false);
  assert.equal(game.circleIntersectsRect(125, 125, 10, rect), true);
});

test("une porte ouverte laisse passer le monstre", () => {
  const openPen = pen(false);
  assert.equal(game.getFenceRects(openPen).length, 5);
  assert.equal(game.isPositionValid(250, 340, 20, "meadow", [openPen]), true);
});

test("un cadenas ajoute une porte qui bloque le passage", () => {
  const lockedPen = pen(true);
  assert.equal(game.getFenceRects(lockedPen).length, 6);
  assert.equal(game.isPositionValid(250, 340, 20, "meadow", [lockedPen]), false);
  assert.equal(game.isPositionValid(250, 200, 20, "meadow", [lockedPen]), true);
  assert.equal(game.isPositionValid(250, 410, 20, "meadow", [lockedPen]), true);
});

test("les clôtures bloquent aussi les côtés de l’enclos", () => {
  const lockedPen = pen(true);
  assert.equal(game.isPositionValid(96, 200, 20, "meadow", [lockedPen]), false);
  assert.equal(game.isPositionValid(404, 200, 20, "meadow", [lockedPen]), false);
  assert.equal(game.isPositionValid(250, 96, 20, "meadow", [lockedPen]), false);
});

test("les murs des couloirs sont des obstacles", () => {
  assert.equal(game.isPositionValid(234, 200, 24, "corridors", []), false);
  assert.equal(game.isPositionValid(320, 200, 24, "corridors", []), true);
  assert.equal(game.isPositionValid(234, 200, 24, "meadow", []), true);
});

test("un enclos doit être grand et rester dans le monde", () => {
  assert.equal(game.penPlacementValid(pen(false), [], "meadow"), true);
  assert.equal(game.penPlacementValid(Object.assign(pen(false), { w: 100 }), [], "meadow"), false);
  assert.equal(game.penPlacementValid(Object.assign(pen(false), { x: 10 }), [], "meadow"), false);
  assert.equal(game.penPlacementValid(Object.assign(pen(false), { y: 450 }), [], "meadow"), false);
});

test("deux enclos ne peuvent pas se chevaucher dans le même monde", () => {
  const other = Object.assign(pen(false), { id: "enclos-2", x: 350, y: 280 });
  assert.equal(game.penPlacementValid(pen(false), [other], "meadow"), false);
  other.world = "corridors";
  assert.equal(game.penPlacementValid(pen(false), [other], "meadow"), true);
});

test("un enclos ne peut pas être construit sur un mur", () => {
  const candidate = Object.assign(pen(false), { world: "corridors", x: 180, y: 100, w: 200, h: 200 });
  assert.equal(game.penPlacementValid(candidate, [], "corridors"), false);
});

test("les positions de départ des couloirs sont libres", () => {
  const spawns = [
    [110, 100], [890, 100], [110, 550], [890, 550],
    [500, 90], [500, 570], [500, 390]
  ];
  spawns.forEach(([x, y]) => {
    assert.equal(game.isPositionValid(x, y, game.MONSTER_RADIUS, "corridors", []), true, `position ${x},${y}`);
  });
});
