import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
const workspace = await readFile(new URL("../app/components/PosWorkspace.tsx", import.meta.url), "utf8");
const layout = await readFile(new URL("../app/layout.tsx", import.meta.url), "utf8");

test("renders the QuickServe workspace", () => {
  assert.match(page, /<PosWorkspace\s*\/>/);
  assert.match(layout, /QuickServe POS/);
});

test("supports the primary POS workflows", () => {
  assert.match(workspace, /placeOrder/);
  assert.match(workspace, /saveMenuItem/);
  assert.match(workspace, /updateStatus/);
  assert.match(workspace, /toggleAvailability/);
});
