"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const http_1 = require("http");
const ws_1 = require("ws");
const server_1 = require("@apollo/server");
const express5_1 = require("@as-integrations/express5");
const schema_1 = require("@graphql-tools/schema");
const ws_2 = require("graphql-ws/use/ws");
const graphql_subscriptions_1 = require("graphql-subscriptions");
const schema_js_1 = require("../shared/schema.js");
const db_js_1 = require("../shared/db.js");
const pubsub = new graphql_subscriptions_1.PubSub();
const resolvers = {
    Mutation: {
        createFeedback: async (_, { message }) => {
            const result = await db_js_1.pool.query(`INSERT INTO feedback (message)
         VALUES ($1)
         RETURNING id, message, status, created_at AS "createdAt"`, [message]);
            const feedback = result.rows[0];
            await pubsub.publish("FEEDBACK_CREATED", { feedbackCreated: feedback });
            return feedback;
        },
        updateFeedbackStatus: async (_, { id, status }) => {
            const result = await db_js_1.pool.query(`UPDATE feedback
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING id, message, status, created_at AS "createdAt"`, [status, id]);
            if (!result.rowCount)
                throw new Error("Feedback not found");
            const feedback = result.rows[0];
            await pubsub.publish("FEEDBACK_UPDATED", { feedbackUpdated: feedback });
            return feedback;
        },
        deleteFeedback: async (_, { id }) => {
            const result = await db_js_1.pool.query("DELETE FROM feedback WHERE id = $1", [id]);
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
const schema = (0, schema_1.makeExecutableSchema)({ typeDefs: schema_js_1.typeDefs, resolvers });
async function startServer() {
    const app = (0, express_1.default)();
    const httpServer = (0, http_1.createServer)(app);
    const apollo = new server_1.ApolloServer({ schema });
    await apollo.start();
    app.use("/graphql", (0, cors_1.default)(), express_1.default.json(), (0, express5_1.expressMiddleware)(apollo));
    const wsServer = new ws_1.WebSocketServer({
        server: httpServer,
        path: "/subscriptions",
    });
    (0, ws_2.useServer)({ schema }, wsServer);
    const port = Number(process.env.PORT || 4000);
    await (0, db_js_1.ensureTable)();
    httpServer.listen(port, "0.0.0.0", () => {
        console.log(`ECS GraphQL server listening on port ${port}`);
    });
}
startServer().catch((error) => {
    console.error("Failed to start ECS server:", error);
    process.exit(1);
});
