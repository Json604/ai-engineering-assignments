// Tests the business functions and tool schemas directly (no AI).
import assert from "node:assert";
import { searchProduct, filterProducts, checkStock, calculateBundle } from "./index.js";
import { filterProductsTool } from "./index.js";

assert.equal(searchProduct("  macbook   air ").product.price, 90000);
assert.equal(searchProduct("iPhone").found, false);
assert.equal(checkStock("Dell Inspiron").available, false);
assert.equal(checkStock("Logitech Mouse").stock, 20);
// price equal to the budget is included (inclusive)
const f = filterProducts({ category: "laptop", maxPrice: 60000 });
assert.deepEqual(f.products.map((p) => p.name), ["Lenovo IdeaPad", "ASUS Vivobook", "Dell Inspiron"]);
// 16GB RAM within 60000: ASUS (in stock) and Dell (out of stock)
const g = filterProducts({ category: "laptop", maxPrice: 60000, minRamGB: 16 });
assert.deepEqual(g.products.map((p) => `${p.name}:${p.availability}`), ["ASUS Vivobook:in stock", "Dell Inspiron:OUT OF STOCK"]);
assert.equal(filterProducts({ category: "laptop", minRamGB: 64 }).count, 0);          // unavailable RAM requirement
assert.equal(filterProducts({ category: "accessories", minRamGB: 8 }).count, 0);       // accessories have no RAM field
const b = calculateBundle([{ productName: "ASUS Vivobook" }, { productName: "Logitech Mouse" }, { productName: "Mechanical Keyboard" }], 60000);
assert.equal(b.total, 60000); assert.equal(b.withinBudget, true);
const c = calculateBundle([{ productName: "MacBook Air" }, { productName: "Logitech Mouse", quantity: 2 }], 90000);
assert.equal(c.total, 93000); assert.equal(c.withinBudget, false);
console.log("business-rule checks passed");
console.log(" laptops <= 60000       :", f.products.map((p) => `${p.name} (${p.availability})`).join(", "));
console.log(" 16GB laptops <= 60000  :", g.products.map((p) => `${p.name} (${p.availability})`).join(", "));
console.log(" bundle ASUS+mouse+kbd  :", JSON.stringify({ total: b.total, withinBudget: b.withinBudget }));
console.log(" bundle MacBook+2 mice  :", JSON.stringify({ total: c.total, withinBudget: c.withinBudget, difference: c.difference }));
for (const bad of [{ category: "laptop", maxPrice: -5 }, { category: "laptop", minRamGB: "lots" }, { maxPrice: 100 }]) {
  try { await filterProductsTool.invoke(bad); console.log(" UNEXPECTED accept", JSON.stringify(bad)); }
  catch { console.log(" tool rejected invalid input", JSON.stringify(bad)); }
}
process.exit(0);
