"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.handler = void 0;
const graphql_1 = require("graphql");
const schema_1 = require("@graphql-tools/schema");
const schema_js_1 = require("../shared/schema.js");
const db_js_1 = require("../shared/db.js");
const resolvers = {
    Query: {
        getFeedback: async () => {
            const result = await db_js_1.pool.query(`SELECT id, message, status, created_at AS "createdAt"
         FROM feedback ORDER BY created_at DESC`);
            return result.rows;
        },
        getFeedbackById: async (_, { id }) => {
            const result = await db_js_1.pool.query(`SELECT id, message, status, created_at AS "createdAt"
         FROM feedback WHERE id = $1`, [id]);
            return result.rows[0] ?? null;
        },
    },
};
const schema = (0, schema_1.makeExecutableSchema)({ typeDefs: schema_js_1.typeDefs, resolvers });
const handler = async (event) => {
    try {
        await (0, db_js_1.ensureTable)();
        const body = JSON.parse(event.body || "{}");
        const result = await (0, graphql_1.graphql)({
            schema,
            source: body.query,
            variableValues: body.variables,
            operationName: body.operationName,
        });
        return {
            statusCode: 200,
            headers: { "content-type": "application/json" },
            body: JSON.stringify(result),
        };
    }
    catch (error) {
        console.error(error);
        return {
            statusCode: 400,
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ error: "Invalid GraphQL request" }),
        };
    }
};
exports.handler = handler;
