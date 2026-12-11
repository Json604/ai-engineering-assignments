// Checks the deterministic calculations against the assignment's reference table (no AI involved).
import assert from "node:assert";
import { getTotalExpenses, getCategoryExpenses, getExpenseBreakdown, getBudgetStatus, addExpense } from "./index.js";

assert.equal(getTotalExpenses().totalSpent, 13500);
const b = getExpenseBreakdown();
assert.deepEqual(b.byCategory, { food: 2200, travel: 1800, shopping: 5500, entertainment: 2200, utilities: 1800 });
assert.equal(b.highestCategory.category, "shopping");
assert.equal(getCategoryExpenses("Food ").totalSpent, 2200);
assert.equal(getCategoryExpenses("rent").found, false);
assert.equal(getBudgetStatus().remaining, 6500);
const s = getBudgetStatus(8000);
assert.equal(s.exceedsBudgetBy, 1500);
assert.equal(addExpense("food", 100, false).added, false);   // not authorized
assert.equal(addExpense("food", -5, true).added, false);     // invalid amount
assert.equal(addExpense("food", Infinity, true).added, false);
console.log("All calculation checks passed:");
console.log(" total =", getTotalExpenses().totalSpent, "| remaining =", getBudgetStatus().remaining);
console.log(" breakdown =", JSON.stringify(b.byCategory));
console.log(" unknown category 'rent' ->", JSON.stringify(getCategoryExpenses("rent")));
console.log(" INR 8000 purchase ->", JSON.stringify(s));
console.log(" add_expense without authorization / with -5 / with Infinity -> all refused");
process.exit(0);
