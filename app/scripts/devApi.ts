import type { Plugin } from "vite";

/** Serves `api/submit-answer.ts` during `vite` dev, as Vercel does in prod. */
export const devApi = (): Plugin => ({
  name: "dev-api",
  apply: "serve",
  configureServer(server) {
    process.env.FIRESTORE_EMULATOR_HOST ??= "127.0.0.1:8080";
    process.env.FIREBASE_AUTH_EMULATOR_HOST ??= "127.0.0.1:9099";

    server.middlewares.use("/api/submit-answer", async (req, res) => {
      try {
        const chunks: Buffer[] = [];
        for await (const chunk of req) chunks.push(chunk as Buffer);

        const handler = await server.ssrLoadModule("/api/submit-answer.ts");
        if (req.method !== "POST") {
          res.statusCode = 405;
          return res.end();
        }
        const response: Response = await handler.POST(
          new Request("http://localhost/api/submit-answer", {
            method: "POST",
            headers: { authorization: req.headers.authorization ?? "" },
            body: Buffer.concat(chunks).toString(),
          })
        );
        res.statusCode = response.status;
        res.setHeader("Content-Type", "application/json");
        res.end(await response.text());
      } catch (error) {
        server.config.logger.error(String(error));
        res.statusCode = 500;
        res.end();
      }
    });
  },
});
