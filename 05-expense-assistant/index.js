import "dotenv/config";
import express from "express";
import { AsyncLocalStorage } from "node:async_hooks";
import { z } from "zod";
import { ChatGoogle } from "@langchain/google";
import { tool } from "@langchain/core/tools";
import { createAgent } from "langchain";

const PORT = process.env.PORT || 3005;

if (!process.env.GEMINI_API_KEY || !process.env.GEMINI_MODEL) {
  console.error("Missing GEMINI_API_KEY or GEMINI_MODEL in environment (.env).");
  process.exit(1);
}

// ---- Starter data (INR, one simulated month). In memory only: resets when the server restarts. ----
const expenses = [
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 },
];
const monthlyBudget = 20000;

// ---- Deterministic business logic (plain JavaScript; the LLM never does arithmetic) ----
const normalise = (s) => String(s).trim().toLowerCase();
const sum = (items) => items.reduce((t, e) => t + e.amount, 0);

export function getTotalExpenses() {
  return { totalSpent: sum(expenses), currency: "INR", numberOfExpenses: expenses.length };
}

export function getCategoryExpenses(category) {
  const key = normalise(category);
  const matching = expenses.filter((e) => e.category === key);
  if (matching.length === 0) {
    const known = [...new Set(expenses.map((e) => e.category))];
    return { found: false, category: key, message: `No recorded expenses for category "${key}".`, knownCategories: known };
  }
  return { found: true, category: key, totalSpent: sum(matching), currency: "INR", numberOfExpenses: matching.length };
}

export function getExpenseBreakdown() {
  const byCategory = {};
  for (const e of expenses) byCategory[e.category] = (byCategory[e.category] ?? 0) + e.amount; // accumulate amounts, not counts
  const ranked = Object.entries(byCategory).sort((a, b) => b[1] - a[1]);
  return {
    currency: "INR",
    byCategory,
    highestCategory: { category: ranked[0][0], totalSpent: ranked[0][1] },
    total: sum(expenses),
  };
}

export function getBudgetStatus(proposedAmount) {
  const totalSpent = sum(expenses);
  const remaining = monthlyBudget - totalSpent;
  const status = { currency: "INR", monthlyBudget, totalSpent, remaining, overBudget: remaining < 0 };
  if (proposedAmount !== undefined) {
    const afterPurchase = remaining - proposedAmount;
    status.proposedAmount = proposedAmount;
    status.remainingAfterProposed = afterPurchase;
    status.proposedFitsBudget = afterPurchase >= 0;
    if (afterPurchase < 0) status.exceedsBudgetBy = -afterPurchase;
  }
  return status;
}

// Request-scoped permission (set by the API from the client's explicit "authorizeChanges": true).
const requestContext = new AsyncLocalStorage();

export function addExpense(category, amount, authorized) {
  // Permission is enforced in application logic, not just in the prompt.
  if (!authorized) {
    return { added: false, error: "NOT_AUTHORIZED: the user has not explicitly authorized changing expense data. Ask the user to confirm, then they must resend the request with authorizeChanges=true." };
  }
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return { added: false, error: "INVALID_AMOUNT: amount must be a positive, finite number." };
  }
  const cat = normalise(category);
  if (!cat) return { added: false, error: "INVALID_CATEGORY: category must not be empty." };
  const expense = { id: Math.max(...expenses.map((e) => e.id)) + 1, category: cat, amount };
  expenses.push(expense);
  return { added: true, expense, note: "Stored in memory only; it resets when the server restarts." };
}

const log = (name, input, output) => {
  console.log(`[tool] ${name} input=${JSON.stringify(input)} -> ${JSON.stringify(output)}`);
  return JSON.stringify(output);
};

// ---- Four independent read-only tools + the optional add_expense bonus tool ----
const getTotalExpensesTool = tool(async (input) => log("get_total_expenses", input, getTotalExpenses()), {
  name: "get_total_expenses",
  description: "Get the total amount spent this month across all categories (INR).",
  schema: z.object({}),
});

const getCategoryExpensesTool = tool(async (input) => log("get_category_expenses", input, getCategoryExpenses(input.category)), {
  name: "get_category_expenses",
  description: "Get total spending for ONE category (e.g. food, travel, shopping, entertainment, utilities). Returns found:false for unknown categories.",
  schema: z.object({ category: z.string().describe("Single category name, e.g. 'food'.") }),
});

const getExpenseBreakdownTool = tool(async (input) => log("get_expense_breakdown", input, getExpenseBreakdown()), {
  name: "get_expense_breakdown",
  description: "Get spending grouped by category, plus the highest-spending category. Use it for 'where do I spend most' and for budgeting suggestions.",
  schema: z.object({}),
});

const getBudgetStatusTool = tool(async (input) => log("get_budget_status", input, getBudgetStatus(input.proposedAmount)), {
  name: "get_budget_status",
  description: "Get monthly budget, total spent and remaining balance. If the user asks about a possible extra purchase, pass proposedAmount so exact arithmetic is done in code.",
  schema: z.object({ proposedAmount: z.number().positive().optional().describe("Optional extra spend in INR to test against the remaining budget.") }),
});

const addExpenseTool = tool(
  async (input) => log("add_expense", input, addExpense(input.category, input.amount, requestContext.getStore()?.authorized === true)),
  {
    name: "add_expense",
    description: "Record a NEW expense in memory. Only use when the user clearly asks to add/record an expense. The server refuses unless the user has explicitly authorized changes.",
    schema: z.object({ category: z.string().describe("Category of the new expense."), amount: z.number().describe("Amount in INR (must be positive).") }),
  }
);

const llm = new ChatGoogle({ model: process.env.GEMINI_MODEL, apiKey: process.env.GEMINI_API_KEY, temperature: 0.1 });

const SYSTEM_PROMPT = `You are a personal expense assistant (all amounts in INR, one simulated month).
- Every number you state MUST come from a tool result. Never calculate totals, remaining balance or excess yourself; use tools (for a possible extra purchase pass proposedAmount to get_budget_status).
- Use several tools when the question needs it (e.g. spending + remaining budget). Pick tools from the meaning of the question.
- If a category has no records, say there is no recorded spending for it and list the known categories; do not invent amounts.
- Clearly separate FACTS (from tools) from SUGGESTIONS (your advice). Base suggestions on get_expense_breakdown: point at the actual largest/discretionary categories.
- Only call add_expense when the user explicitly asks to add an expense. If the tool says NOT_AUTHORIZED, tell the user nothing was changed and that they must confirm explicitly. Mention that added data resets on restart.
- Answer in short natural language. Format money as "INR 13,500".`;

const agent = createAgent({
  model: llm,
  tools: [getTotalExpensesTool, getCategoryExpensesTool, getExpenseBreakdownTool, getBudgetStatusTool, addExpenseTool],
  systemPrompt: SYSTEM_PROMPT,
});

const contentToText = (c) =>
  typeof c === "string" ? c.trim() : Array.isArray(c) ? c.map((p) => (typeof p === "string" ? p : p?.text ?? "")).join("").trim() : "";

const app = express();
app.use(express.json());

app.post("/expenses/chat", async (req, res) => {
  const { prompt, authorizeChanges } = req.body ?? {};
  if (typeof prompt !== "string" || prompt.trim().length === 0) {
    return res.status(400).json({ error: "prompt must be a non-empty string" });
  }
  if (authorizeChanges !== undefined && typeof authorizeChanges !== "boolean") {
    return res.status(400).json({ error: "authorizeChanges, when given, must be true or false" });
  }
  try {
    const result = await requestContext.run({ authorized: authorizeChanges === true }, () =>
      agent.invoke({ messages: [{ role: "user", content: prompt.trim() }] })
    );
    const calls = result.messages.filter((m) => m.tool_calls?.length).flatMap((m) => m.tool_calls);
    console.log(`[trace] prompt="${prompt.trim()}" -> tools: ${calls.map((c) => c.name).join(", ") || "none"}`);
    const text = contentToText(result.messages.at(-1)?.content);
    if (!text) throw new Error("empty final answer");
    return res.status(200).json({ response: text });
  } catch (err) {
    console.error("Expense agent failed:", err?.message ?? err);
    return res.status(502).json({ error: "Could not answer right now. Please try again." });
  }
});

if (import.meta.url === `file://${process.argv[1]}`) {
  app.listen(PORT, () => console.log(`Smart expense assistant listening on http://localhost:${PORT}`));
}
