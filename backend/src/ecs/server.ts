import express from "express";
import cors from "cors";
import { createServer } from "http";
import { WebSocketServer } from "ws";
import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import { makeExecutableSchema } from "@graphql-tools/schema";
import { useServer } from "graphql-ws/use/ws";
import { PubSub } from "graphql-subscriptions";

import { typeDefs } from "../shared/schema.js";
import { pool, ensureTable } from "../shared/db.js";

const pubsub = new PubSub();

const resolvers = {
  Mutation: {
    createFeedback: async (_: unknown, { message }: { message: string }) => {
      const result = await pool.query(
        `INSERT INTO feedback (message)
         VALUES ($1)
         RETURNING id, message, status, created_at AS "createdAt"`,
        [message]
      );

      const feedback = result.rows[0];
      await pubsub.publish("FEEDBACK_CREATED", { feedbackCreated: feedback });

      return feedback;
    },

    updateFeedbackStatus: async (
      _: unknown,
      { id, status }: { id: string; status: string }
    ) => {
      const result = await pool.query(
        `UPDATE feedback
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING id, message, status, created_at AS "createdAt"`,
        [status, id]
      );

      if (!result.rowCount) throw new Error("Feedback not found");

      const feedback = result.rows[0];
      await pubsub.publish("FEEDBACK_UPDATED", { feedbackUpdated: feedback });

      return feedback;
    },

    deleteFeedback: async (_: unknown, { id }: { id: string }) => {
      const result = await pool.query(
        "DELETE FROM feedback WHERE id = $1",
        [id]
      );
      return result.rowCount === 1;
    },
  },

  Subscription: {
    feedbackCreated: {
      subscribe: () => pubsub.asyncIterableIterator(["FEEDBACK_CREATED"]),
    },
    feedbackUpdated: {
      subscribe: () => pubsub.asyncIterableIterator(["FEEDBACK_UPDATED"]),
    },
  },
};

const schema = makeExecutableSchema({ typeDefs, resolvers });

async function startServer() {
  const app = express();
  const httpServer = createServer(app);

  const apollo = new ApolloServer({ schema });
  await apollo.start();

  app.use(
    "/graphql",
    cors(),
    express.json(),
    expressMiddleware(apollo)
  );

  const wsServer = new WebSocketServer({
    server: httpServer,
    path: "/subscriptions",
  });

  useServer({ schema }, wsServer);

  const port = Number(process.env.PORT || 4000);

  await ensureTable();
  httpServer.listen(port, "0.0.0.0", () => {
    console.log(`ECS GraphQL server listening on port ${port}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start ECS server:", error);
  process.exit(1);
});
