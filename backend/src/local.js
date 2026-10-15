
require("dotenv").config();

const app = require("./server");
const migrate = require("./migrate");

const PORT = Number(process.env.PORT || 5000);

async function startServer() {
  try {
    await migrate();

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Dairy backend running on port ${PORT}`);
      console.log(`Health check: http://localhost:${PORT}/api/health`);
    });
  } catch (error) {
    console.error("Database migration failed. Server was not started.");
    console.error("Error:", error?.message || String(error));
    process.exit(1);
  }
}

startServer();
