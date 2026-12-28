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

test("les rochers de la prairie bloquent les monstres et les constructions", () => {
  const rock = game.ARCADE_OBSTACLES.meadow[0];
  assert.equal(game.isPositionValid(rock.x + rock.w / 2, rock.y + rock.h / 2, 24, "meadow", []), false);
  assert.equal(game.isPositionValid(rock.x - 50, rock.y + rock.h / 2, 24, "meadow", []), true);
  const candidate = { id: "sur-rocher", world: "meadow", x: rock.x - 20, y: rock.y - 20, w: 140, h: 120, locked: false };
  assert.equal(game.penPlacementValid(candidate, [], "meadow"), false);
});

test("une étoile est ramassée une seule fois", () => {
  const star = game.ARCADE_STARS.meadow[0];
  assert.equal(game.starAtPosition(star.x, star.y, "meadow", []).id, star.id);
  assert.equal(game.starAtPosition(star.x, star.y, "meadow", [star.id]), null);
  assert.equal(game.starAtPosition(star.x + 100, star.y + 100, "meadow", []), null);
});

test("un tapis-ressort détecte le monstre à distance de sécurité", () => {
  const trap = game.ARCADE_TRAPS.meadow[0];
  assert.equal(game.trapAtPosition(trap.x, trap.y, "meadow").id, trap.id);
  assert.equal(game.trapAtPosition(trap.x + trap.r + game.MONSTER_RADIUS + 2, trap.y, "meadow"), null);
});

test("chaque monde propose cinq étoiles accessibles", () => {
  ["meadow", "corridors"].forEach(world => {
    const stars = game.starsForWorld(world);
    assert.equal(stars.length, 5);
    stars.forEach(star => {
      assert.equal(game.isPositionValid(star.x, star.y, game.MONSTER_RADIUS, world, []), true, star.id);
    });
  });
});

test("chaque tapis-ressort est sur un emplacement accessible", () => {
  ["meadow", "corridors"].forEach(world => {
    game.trapsForWorld(world).forEach(trap => {
      assert.equal(game.isPositionValid(trap.x, trap.y, game.MONSTER_RADIUS, world, []), true, trap.id);
    });
  });
});

test("les positions de départ de la prairie restent libres", () => {
  const spawns = [[120, 120], [880, 120], [120, 520], [880, 520], [500, 120], [500, 520], [500, 320]];
  spawns.forEach(([x, y]) => {
    assert.equal(game.isPositionValid(x, y, game.MONSTER_RADIUS, "meadow", []), true, `position ${x},${y}`);
  });
});
