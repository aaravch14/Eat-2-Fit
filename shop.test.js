import test from "node:test";
import assert from "node:assert/strict";
import { answer, bill, today } from "./src/shop.js";
import { readFileSync } from "node:fs";
const menu = JSON.parse(readFileSync("src/menu.json"));
test("chat follows the available menu", () => {
  for (const [q, veg] of [
    ["what is for veg people", true],
    ["menu for non vegers", false],
  ]) {
    const active = menu.slice(1);
    assert.deepEqual(
      answer(q, active).dishes,
      active.filter((d) => d.veg === veg),
    );
  }
});
test("discount, credit and redemption in paise", () => {
  const first = bill(22900, true, 0, false);
  assert.equal(first.balance, 412);
  assert.equal(bill(22900, false, first.balance, true).due, 22488);
  assert.equal(bill(100, false, 412, true).balance, 312);
});
test("Indian midnight", () =>
  assert.equal(today(new Date("2026-01-01T18:30Z")).key, "2026-01-02"));
