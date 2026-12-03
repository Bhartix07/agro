import {useEffect, useRef, useState} from 'react';
import axios from 'axios';
import './FarmingAssistant.css';

const welcomeMessage = {
  role: 'assistant',
  content: 'Namaste! Main Agrogen ka farming assistant hoon. Fasal, mitti ya kheti ke baare mein kya jaanna chahte hain?',
};

export default function FarmingAssistant() {
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const [chatStatus, setChatStatus] = useState('Checking…');
  const endOfMessagesRef = useRef(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages, isSending]);

  useEffect(() => {
    let active = true;
    axios.get('/chat/status')
      .then(({data}) => {
        if (active) setChatStatus(data.keyPresent ? 'Key present' : 'Needs API key');
      })
      .catch((requestError) => {
        if (!active) return;
        console.error('Failed to check chat service status:', requestError.message);
        setChatStatus('Unavailable');
      });

    return () => {
      active = false;
    };
  }, []);

  async function sendMessage(event) {
    event.preventDefault();
    const content = input.trim();
    if (!content || isSending) return;

    const nextMessages = [...messages.slice(-11), {role: 'user', content}];
    setMessages(nextMessages);
    setInput('');
    setError('');
    setIsSending(true);

    try {
      const {data} = await axios.post(
        '/chat',
        {messages: nextMessages},
        {timeout: 30000},
      );
      if (typeof data.reply !== 'string' || !data.reply.trim()) {
        throw new Error('The assistant returned an empty reply.');
      }
      setMessages((current) => [...current, {role: 'assistant', content: data.reply}].slice(-12));
    } catch (requestError) {
      setError(
        requestError.response?.data?.error
          || 'Assistant se connect nahi ho paaya. Dobara koshish karein.',
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section className="support-page" aria-label="Agrogen AI farming assistant">
      <div className="support-heading">
        <p className="support-eyebrow">AGROGEN ASSISTANT</p>
        <h1>Need farming guidance?</h1>
        <p>Ask a question in Hindi, Hinglish, or English.</p>
      </div>
      <div className="chat-card">
        <div className="chat-card-header">
          <div className="chat-avatar" aria-hidden="true">🌱</div>
          <div>
            <h2>Agrogen farming assistant</h2>
            <p>Farming guidance in Hindi, Hinglish, or English</p>
          </div>
          <span className={`chat-status ${chatStatus === 'Unavailable' ? 'chat-status-unavailable' : 'chat-status-warning'}`}>
            <span />{chatStatus}
          </span>
        </div>

        <div className="chat-messages" role="log" aria-live="polite" aria-relevant="additions">
          {messages.map((message, index) => (
            <div
              className={`chat-message ${message.role === 'user' ? 'chat-message-user' : 'chat-message-assistant'}`}
              key={`${message.role}-${index}`}
            >
              <p>{message.content}</p>
            </div>
          ))}
          {isSending && (
            <div className="chat-message chat-message-assistant" role="status">
              <p>Jawab taiyaar kar raha hoon...</p>
            </div>
          )}
          <div ref={endOfMessagesRef} />
        </div>

        {error && <p className="chat-error" role="alert">{error}</p>}

        <form className="chat-form" onSubmit={sendMessage}>
          <label className="visually-hidden" htmlFor="chat-message">Apna sawaal likhein</label>
          <textarea
            id="chat-message"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder="Jaise: गेहूँ में सिंचाई कब करनी चाहिए?"
            maxLength={2000}
            rows={2}
            disabled={isSending}
            onKeyDown={(event) => {
              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventEvent?.();
                event.preventDefault();
                event.currentTarget.form?.requestSubmit();
              }
            }}
          />
          <button type="submit" disabled={isSending || !input.trim()}>
            {isSending ? 'Sending…' : 'Send'}
          </button>
        </form>

        <p className="chat-disclaimer">
          Salah general guidance hai. Pesticide ya fertilizer ke liye product label aur local krishi adhikari ki salah maanein.
        </p>
      </div>
    </section>
  );
}
