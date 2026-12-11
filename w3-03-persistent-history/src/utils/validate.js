export const ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;
export const MAX_PROMPT = 2000;
export const isValidId = (id) => typeof id === "string" && ID_PATTERN.test(id);
export const isValidPrompt = (p) => typeof p === "string" && p.trim().length > 0 && p.length <= MAX_PROMPT;
