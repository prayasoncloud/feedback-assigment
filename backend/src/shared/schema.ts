export const typeDefs = `#graphql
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
