
import { Pool } from "pg";
import config from "../config";

export const pool = new Pool({
  connectionString: config.connection_string,
});

export const initDatabase = async () => {
  try {
    await pool.query("SELECT 1");
    console.log("database connected!");
  } catch (error) {
    console.error("Database connection failed:", error);
    throw error;
  }
};
