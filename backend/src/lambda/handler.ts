import { graphql } from "graphql";
import { makeExecutableSchema } from "@graphql-tools/schema";
import { typeDefs } from "../shared/schema.js";
import { pool, ensureTable } from "../shared/db.js";

const resolvers = {
  Query: {
    getFeedback: async () => {
      const result = await pool.query(
        `SELECT id, message, status, created_at AS "createdAt"
         FROM feedback ORDER BY created_at DESC`
      );
      return result.rows;
    },

    getFeedbackById: async (_: unknown, { id }: { id: string }) => {
      const result = await pool.query(
        `SELECT id, message, status, created_at AS "createdAt"
         FROM feedback WHERE id = $1`,
        [id]
      );
      return result.rows[0] ?? null;
    },
  },
};

const schema = makeExecutableSchema({ typeDefs, resolvers });

export const handler = async (event: any) => {
  try {
    await ensureTable();
    const body = JSON.parse(event.body || "{}");

    const result = await graphql({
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
  } catch (error) {
    console.error(error);

    return {
      statusCode: 400,
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ error: "Invalid GraphQL request" }),
    };
  }
};
