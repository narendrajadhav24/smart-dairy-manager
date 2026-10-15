
require("dotenv").config();

const migrate = require("./migrate");

async function runMigrations() {
  try {
    await migrate();
    console.log("Database migrations completed successfully.");
    process.exit(0);
  } catch (error) {
    console.error("Database migration failed.");
    console.error("Error:", error?.message || String(error));
    process.exit(1);
  }
}

runMigrations();
