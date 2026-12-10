import { useEffect, useRef, useState } from 'react';
import { Bot, Send, Trash2 } from 'lucide-react';
import { coachApi } from '../api/client';
import { PageFade } from '../components/Motion';

const SUGGESTIONS = [
  'How is my sugar overall?',
  'What should I eat today?',
  'What do I tell my doctor?',
  'How is my estimated HbA1c?',
  'What about my medicines?',
];

export default function CoachPage() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const endRef = useRef(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await coachApi.messages();
        if (!cancelled) setMessages(data.messages);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  async function send(text) {
    const message = (text ?? input).trim();
    if (!message || sending) return;
    setInput('');
    setError('');
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { id: `tmp-${Date.now()}`, role: 'user', content: message, createdAt: new Date().toISOString() },
    ]);
    try {
      const data = await coachApi.ask(message);
      setMessages((prev) => [...prev, data.reply]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  async function clearChat() {
    try {
      await coachApi.clear();
      setMessages([]);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <PageFade className="page coach-page">
      <header className="page-header">
        <h1>Kenpath Coach</h1>
        <p>
          Ask in plain language. Answers use your readings, insights, and doctor care plan — not a
          replacement for medical care.
        </p>
      </header>

      <section className="coach-shell report-panel">
        <div className="coach-toolbar">
          <div className="coach-brand-row">
            <Bot size={18} />
            <strong>Coach</strong>
            <span className="muted">context-aware</span>
          </div>
          <button type="button" className="btn btn-ghost btn-icon" onClick={clearChat}>
            <Trash2 size={14} />
            Clear
          </button>
        </div>

        {error && <div className="alert">{error}</div>}
        {loading ? (
          <p className="muted">Loading chat…</p>
        ) : (
          <div className="coach-thread">
            {messages.length === 0 && (
              <div className="coach-empty">
                <p>Try a starter question:</p>
                <div className="coach-suggestions">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} type="button" className="chip-btn" onClick={() => send(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((m) => (
              <div key={m.id} className={`coach-bubble coach-${m.role}`}>
                <p>{m.content}</p>
              </div>
            ))}
            {sending && <p className="muted coach-typing">Coach is thinking…</p>}
            <div ref={endRef} />
          </div>
        )}

        {messages.length > 0 && (
          <div className="coach-suggestions compact">
            {SUGGESTIONS.slice(0, 3).map((s) => (
              <button key={s} type="button" className="chip-btn" onClick={() => send(s)} disabled={sending}>
                {s}
              </button>
            ))}
          </div>
        )}

        <form
          className="coach-compose"
          onSubmit={(e) => {
            e.preventDefault();
            send();
          }}
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about diet, highs, medicines, visit prep…"
            maxLength={500}
            disabled={sending}
          />
          <button type="submit" className="btn btn-primary btn-icon" disabled={sending || !input.trim()}>
            <Send size={15} />
            Send
          </button>
        </form>
      </section>
    </PageFade>
  );
}
