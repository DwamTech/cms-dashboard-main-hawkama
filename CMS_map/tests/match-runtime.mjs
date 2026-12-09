import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { read } from "./validation.mjs";

const recent = JSON.parse(readFileSync(process.argv[2], "utf8"));
const expected = read("contracts/runtime-evidence.json");
assert.deepEqual(recent, { mysql: expected.mysql, scenarios: expected.scenarios });
console.log("MySQL HTTP contract scenarios match committed evidence");
