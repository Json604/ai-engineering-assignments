import "dotenv/config";
import app from "./app.js";
const PORT = process.env.PORT || 8004;
app.listen(PORT, () => console.log(`Memory tutor API on http://localhost:${PORT}`));
