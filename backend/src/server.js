import app from "./app.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import { env } from "./config/env.js";

function listen() {
  return new Promise((resolve, reject) => {
    const server = app.listen(env.PORT);
    server.once("error", reject);
    server.once("listening", () => {
      server.removeListener("error", reject);
      resolve(server);
    });
  });
}

async function startServer() {
  await connectDatabase();
  const server = await listen();
  let shutdownStarted = false;

  console.info(`HealthFlow API listening on port ${env.PORT}`);

  function shutdown(signal) {
    if (shutdownStarted) return;
    shutdownStarted = true;
    console.info(`Received ${signal}; closing the HealthFlow API server.`);

    server.close((serverError) => {
      if (serverError) {
        console.error("HealthFlow API failed to close cleanly:", serverError);
        process.exitCode = 1;
      }

      disconnectDatabase().catch((databaseError) => {
        console.error("MongoDB failed to disconnect cleanly:", databaseError);
        process.exitCode = 1;
      });
    });
  }

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.once(signal, () => shutdown(signal));
  }
}

startServer().catch(async (error) => {
  console.error("HealthFlow API failed to start:", error);
  try {
    await disconnectDatabase();
  } catch (databaseError) {
    console.error("MongoDB failed to disconnect after startup error:", databaseError);
  }
  process.exitCode = 1;
});
