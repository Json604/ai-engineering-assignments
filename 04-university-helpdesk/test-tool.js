// Tests the custom tool on its own, before/without the AI agent.
import { getUniversityInformation } from "./index.js";

console.log("1) valid topic:");
console.log("  ", await getUniversityInformation.invoke({ topic: "  Library " }));
console.log("2) unknown topic:");
console.log("  ", await getUniversityInformation.invoke({ topic: "hostel wifi password" }));
console.log("3) invalid argument type (topic: 123) should fail validation:");
try {
  await getUniversityInformation.invoke({ topic: 123 });
  console.log("   UNEXPECTED: no error");
} catch (e) {
  console.log("   validation error as expected:", String(e.message).split("\n")[0].slice(0, 120));
}
process.exit(0);
