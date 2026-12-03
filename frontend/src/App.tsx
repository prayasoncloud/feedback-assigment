
import { useState } from "react";
import "./App.css";

type Feedback = {
  id: number;
  message: string;
  status: "SUBMITTED" | "REVIEWED" | "RESOLVED";
};

function App() {
  const [feedback, setFeedback] = useState<Feedback[]>([
    { id: 1, message: "Improve office Wi-Fi", status: "SUBMITTED" },
    { id: 2, message: "Better cafeteria food", status: "REVIEWED" },
  ]);

  const [message, setMessage] = useState("");

  const submitFeedback = () => {
    if (!message.trim()) return;

    setFeedback((previous) => [
      {
        id: Date.now(),
        message,
        status: "SUBMITTED",
      },
      ...previous,
    ]);

    setMessage("");
  };

  const updateStatus = (id: number) => {
    setFeedback((previous) =>
      previous.map((item) =>
        item.id === id
          ? { ...item, status: "RESOLVED" }
          : item
      )
    );
  };

  const deleteFeedback = (id: number) => {
    setFeedback((previous) =>
      previous.filter((item) => item.id !== id)
    );
  };

  return (
    <main className="container">
      <header>
        <h1>Feedback</h1>
        <p>Share your thoughts. Help us improve.</p>
      </header>

      <section className="form">
        <textarea
          placeholder="Write your feedback..."
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
        <button onClick={submitFeedback}>Submit feedback</button>
      </section>

      <section className="feedback-list">
        {feedback.map((item) => (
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
        ))}
      </section>
    </main>
  );
}

export default App;
