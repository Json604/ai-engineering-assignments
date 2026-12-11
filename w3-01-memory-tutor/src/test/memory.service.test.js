// Bonus: dependency-free unit tests for the memory service (Node's built-in test runner: `npm test`).
import test from "node:test";
import assert from "node:assert";
import { getHistory, appendTurn, clearConversation, hasConversation, conversationCount } from "../services/memory.service.js";
import { isValidId, isValidPrompt } from "../utils/validate.js";

test("unseen ID has empty history", () => assert.deepEqual(getHistory("nobody"), []));
test("appendTurn stores user then assistant in order", () => {
  appendTurn("a", "hello", "hi");
  assert.deepEqual(getHistory("a"), [{ role: "user", content: "hello" }, { role: "assistant", content: "hi" }]);
});
test("histories are isolated per conversation", () => {
  appendTurn("b", "x", "y");
  assert.equal(getHistory("a").length, 2);
  assert.equal(getHistory("b").length, 2);
  assert.notDeepEqual(getHistory("a"), getHistory("b"));
});
test("getHistory returns a copy (mutating it does not change the store)", () => {
  getHistory("a").push({ role: "user", content: "hack" });
  assert.equal(getHistory("a").length, 2);
});
test("clear removes only the selected conversation; reuse starts empty", () => {
  assert.equal(clearConversation("a"), true);
  assert.equal(hasConversation("a"), false);
  assert.equal(getHistory("b").length, 2);
  assert.deepEqual(getHistory("a"), []);
  assert.equal(clearConversation("a"), false);
  assert.equal(conversationCount(), 1);
});
test("ID validation: 1-100 letters, digits, hyphen, underscore", () => {
  for (const ok of ["chat-1", "A_b-9", "x".repeat(100)]) assert.equal(isValidId(ok), true);
  for (const bad of ["", " ", "a b", "a/b", "x".repeat(101), 5, null, undefined, "../etc"]) assert.equal(isValidId(bad), false);
});
test("prompt validation", () => {
  assert.equal(isValidPrompt("hello"), true);
  for (const bad of ["", "   ", 5, null, "x".repeat(2001)]) assert.equal(isValidPrompt(bad), false);
});
