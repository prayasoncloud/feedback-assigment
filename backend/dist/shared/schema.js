"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.typeDefs = void 0;
exports.typeDefs = `#graphql
  enum FeedbackStatus {
    SUBMITTED
    REVIEWED
    RESOLVED
  }

  type Feedback {
    id: ID!
    message: String!
    status: FeedbackStatus!
    createdAt: String!
  }

  type Query {
    getFeedback: [Feedback!]!
    getFeedbackById(id: ID!): Feedback
  }

  type Mutation {
    createFeedback(message: String!): Feedback!
    updateFeedbackStatus(id: ID!, status: FeedbackStatus!): Feedback!
    deleteFeedback(id: ID!): Boolean!
  }

  type Subscription {
    feedbackCreated: Feedback!
    feedbackUpdated: Feedback!
  }
`;
