import "dotenv/config";
import app from "./app";
import config from "./config";
import { initDatabase } from "./db";

// const PORT = process.env.PORT || 5000;
const startServer = async ()=>{

  await initDatabase();

  app.listen(config.port, () => {
  console.log(`EventHive server running on port ${config.port}`);
});

}

startServer()