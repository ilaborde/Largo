import test from "node:test";
import assert from "node:assert/strict";
import { emptyTab, noteLabel, tabToAscii, type TabNote } from "../app/domain.ts";

test("serializa notas y técnicas sin guardar ASCII como fuente de verdad", () => {
  const notes: TabNote[] = [
    { id: "1", stringId: 2, fret: 7, position: 2, technique: "bend", techniqueTarget: 9 },
    { id: "2", stringId: 1, fret: 5, position: 6, technique: "hammer", techniqueTarget: 8 },
  ];
  const output = tabToAscii({ ...emptyTab(), notes }, 14);
  assert.match(output, /G\|--7b9/);
  assert.match(output, /B\|------5h8/);
});

test("representa técnicas básicas de forma predecible", () => {
  const base = { id: "1", stringId: 0, fret: 7, position: 0 };
  assert.equal(noteLabel({ ...base, technique: "pull", techniqueTarget: 5 }), "7p5");
  assert.equal(noteLabel({ ...base, technique: "slide-up", techniqueTarget: 9 }), "7/9");
  assert.equal(noteLabel({ ...base, technique: "vibrato" }), "7~");
  assert.equal(noteLabel({ ...base, technique: "dead" }), "x");
});

test("la afinación estándar pertenece al documento", () => {
  assert.deepEqual(emptyTab().strings.map(string => string.label), ["e", "B", "G", "D", "A", "E"]);
});
