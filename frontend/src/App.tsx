import { useEffect, useState } from "react";
import "./App.css";

type Feedback = {
  id: string;
  message: string;
  status: "SUBMITTED" | "REVIEWED" | "RESOLVED";
  createdAt?: string;
};

const QUERY_URL = import.meta.env.VITE_QUERY_API_URL;
const MUTATION_URL = import.meta.env.VITE_MUTATION_API_URL;
const WS_URL = import.meta.env.VITE_WS_URL;

async function gqlRequest<T>(url: string, query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  const json = await res.json();
  if (json.errors) {
    throw new Error(json.errors[0]?.message || "GraphQL error");
  }
  return json.data;
}

function App() {
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadFeedback = async () => {
    try {
      setError(null);
      const data = await gqlRequest<{ getFeedback: Feedback[] }>(
        QUERY_URL,
        `query { getFeedback { id message status createdAt } }`
      );
      setFeedback(data.getFeedback);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load feedback");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFeedback();

    if (!WS_URL) return;
    const ws = new WebSocket(WS_URL, "graphql-transport-ws");

    ws.onopen = () => {
      ws.send(JSON.stringify({ type: "connection_init", payload: {} }));
    };

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.type === "connection_ack") {
        ws.send(
          JSON.stringify({
            id: "sub-created",
            type: "subscribe",
            payload: {
              query: `subscription { feedbackCreated { id message status createdAt } }`,
            },
          })
        );
        ws.send(
          JSON.stringify({
            id: "sub-updated",
            type: "subscribe",
            payload: {
              query: `subscription { feedbackUpdated { id message status createdAt } }`,
            },
          })
        );
      } else if (msg.type === "next" && msg.payload?.data) {
        const created: Feedback | undefined = msg.payload.data.feedbackCreated;
        const updated: Feedback | undefined = msg.payload.data.feedbackUpdated;

        if (created) {
          setFeedback((prev) =>
            prev.some((item) => item.id === created.id) ? prev : [created, ...prev]
          );
        }
        if (updated) {
          setFeedback((prev) =>
            prev.map((item) => (item.id === updated.id ? updated : item))
          );
        }
      }
    };

    return () => ws.close();
  }, []);

  const submitFeedback = async () => {
    if (!message.trim()) return;
    try {
      setError(null);
      const data = await gqlRequest<{ createFeedback: Feedback }>(
        MUTATION_URL,
        `mutation($message: String!) { createFeedback(message: $message) { id message status createdAt } }`,
        { message }
      );
      setFeedback((prev) =>
        prev.some((item) => item.id === data.createFeedback.id)
          ? prev
          : [data.createFeedback, ...prev]
      );
      setMessage("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit feedback");
    }
  };

  const updateStatus = async (id: string) => {
    try {
      setError(null);
      const data = await gqlRequest<{ updateFeedbackStatus: Feedback }>(
        MUTATION_URL,
        `mutation($id: ID!, $status: FeedbackStatus!) { updateFeedbackStatus(id: $id, status: $status) { id message status createdAt } }`,
        { id, status: "RESOLVED" }
      );
      setFeedback((prev) =>
        prev.map((item) => (item.id === id ? data.updateFeedbackStatus : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update feedback");
    }
  };

  const deleteFeedback = async (id: string) => {
    try {
      setError(null);
      await gqlRequest<{ deleteFeedback: boolean }>(
        MUTATION_URL,
        `mutation($id: ID!) { deleteFeedback(id: $id) }`,
        { id }
      );
      setFeedback((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete feedback");
    }
  };

  return (
    <main className="container">
      <header>
        <h1>Feedback</h1>
        <p>Share your thoughts. Help us improve.</p>
      </header>

      {error && <p style={{ color: "crimson" }}>{error}</p>}

      <section className="form">
        <textarea
          placeholder="Write your feedback..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button onClick={submitFeedback}>Submit feedback</button>
      </section>

      <section className="feedback-list">
        {loading ? (
          <p>Loading feedback...</p>
        ) : (
          feedback.map((item) => (
            <article className="feedback-card" key={item.id}>
              <p>{item.message}</p>

              <div className="actions">
                <span>{item.status}</span>

                <button onClick={() => updateStatus(item.id)}>
                  Resolve
                </button>

                <button onClick={() => deleteFeedback(item.id)}>
                  Delete
                </button>
              </div>
            </article>
          ))
        )}
      </section>
    </main>
  );
}

export default App;
