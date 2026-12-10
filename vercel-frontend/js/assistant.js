import { store } from './store.js?v=20261112-4';

const SUGGESTIONS = [
  'What is my attendance?',
  'Which subjects need attention?',
  'What are my marks?',
  'What classes do I have today?',
  'How am I performing this semester?'
];

const API_BASE = window.location.port === '9090' ? '' : 'http://localhost:9090';
const TYPO_CORRECTIONS = new Map([
  ['attendence', 'attendance'],
  ['atttendance', 'attendance'],
  ['subjets', 'subjects'],
  ['subjet', 'subject'],
  ['clasess', 'classes'],
  ['clases', 'classes'],
  ['performence', 'performance'],
  ['semster', 'semester'],
  ['semseter', 'semester'],
  ['upcomming', 'upcoming'],
  ['evnts', 'events'],
  ['annoucement', 'announcement'],
  ['annoucements', 'announcements']
]);

function correctTypos(question) {
  return question.replace(/\b[\w']+\b/g, word => TYPO_CORRECTIONS.get(word.toLowerCase()) || word);
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function addMessage(container, role, text, meta = '') {
  const message = document.createElement('article');
  message.className = `assistant-message assistant-message-${role}`;
  message.innerHTML = `
    <div class="assistant-message-avatar">${role === 'assistant' ? '✦' : escapeHtml(store.getCurrentUser()?.initials || 'ME')}</div>
    <div class="assistant-message-body">
      <div class="assistant-message-label">${role === 'assistant' ? 'Aurelius AI' : 'You'}</div>
      <p>${escapeHtml(text).replaceAll('\n', '<br>')}</p>
      ${meta ? `<span class="assistant-message-meta">${escapeHtml(meta)}</span>` : ''}
    </div>
  `;
  container.appendChild(message);
  container.scrollTop = container.scrollHeight;
  return message;
}

function localEventAnswer(question) {
  const normalized = question.toLowerCase();
  if (!/(event|upcoming|happening)/.test(normalized)) return null;
  const events = (store.state.announcements || []).filter(item => item.category === 'Events');
  if (!events.length) return 'I could not find any upcoming campus events in the announcements.';
  return `Upcoming campus events: ${events.map(event => `${event.title} on ${event.date} - ${event.content}`).join('; ')}.`;
}

export function renderAssistantView() {
  const container = document.getElementById('view-ai-assistant');
  if (!container || container.dataset.ready === 'true') return;

  container.innerHTML = `
    <div class="assistant-page">
      <div class="assistant-hero">
        <div class="assistant-hero-icon">✦</div>
        <div>
          <div class="eyebrow">Private academic guidance</div>
          <h1 class="page-title">Aurelius AI Academic Assistant</h1>
          <p class="page-subtitle">Ask about your own attendance, performance, and timetable. Answers are grounded in the academic records available to your account.</p>
        </div>
        <span class="assistant-local-badge"><span></span> Local AI ready</span>
      </div>

      <div class="assistant-layout">
        <section class="assistant-chat-panel card" aria-label="Academic assistant chat">
          <div class="assistant-chat-header">
            <div>
              <h2 class="card-title">Your academic copilot</h2>
              <p class="card-subtitle">Context is limited to your student profile and course records.</p>
            </div>
            <div class="assistant-lock" title="Student-scoped context">⌾</div>
          </div>
          <div class="assistant-messages" id="assistant-messages">
            <article class="assistant-message assistant-message-assistant">
              <div class="assistant-message-avatar">✦</div>
              <div class="assistant-message-body">
                <div class="assistant-message-label">Aurelius AI</div>
                <p>Hi ${escapeHtml(store.getCurrentUser()?.name?.split(' ')[0] || 'there')}. I can help you understand your academic standing using only the records linked to your student account.</p>
              </div>
            </article>
          </div>
          <form class="assistant-composer" id="assistant-form">
            <label class="sr-only" for="assistant-question">Ask Aurelius AI</label>
            <textarea id="assistant-question" rows="2" maxlength="500" placeholder="Ask about your academic progress..." required></textarea>
            <button class="btn btn-primary assistant-send-btn" type="submit" aria-label="Send question" title="Send question">
              <span>Send</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/></svg>
            </button>
          </form>
          <div class="assistant-disclaimer">Academic guidance only. Always confirm important decisions with your academic advisor.</div>
        </section>

        <aside class="assistant-side-panel">
          <div class="assistant-suggestions card">
            <div class="eyebrow">Start with a question</div>
            <h2 class="card-title">Suggested prompts</h2>
            <div class="assistant-suggestion-list">
              ${SUGGESTIONS.map(question => `<button class="assistant-suggestion" type="button" data-assistant-question="${escapeHtml(question)}">${escapeHtml(question)}<span>→</span></button>`).join('')}
            </div>
          </div>
          <div class="assistant-privacy-note">
            <div class="assistant-privacy-icon">⌾</div>
            <div>
              <strong>Student-scoped by design</strong>
              <p>The assistant receives your student ID and only the matching academic records. It will say when information is unavailable.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  `;

  const messages = container.querySelector('#assistant-messages');
  const questionInput = container.querySelector('#assistant-question');
  const form = container.querySelector('#assistant-form');
  const sendButton = container.querySelector('.assistant-send-btn');

  const askQuestion = async (question) => {
    question = correctTypos(question);
    const student = store.getCurrentUser();
    if (!student?.studentId) {
      addMessage(messages, 'assistant', 'I could not verify a student account for this session. Please sign in again.');
      return;
    }

    addMessage(messages, 'user', question);
    questionInput.value = '';
    questionInput.disabled = true;
    sendButton.disabled = true;
    sendButton.querySelector('span').textContent = 'Thinking...';
    const loading = addMessage(messages, 'assistant', 'Reviewing your academic records...');

    try {
      const response = await fetch(`${API_BASE}/api/assistant/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Student-Id': student.studentId },
        body: JSON.stringify({ question })
      });
      const payload = await response.json();
      loading.remove();
      if (!response.ok || !payload.success) throw new Error(payload.message || 'The assistant is unavailable.');
      const result = payload.data;
      const eventAnswer = localEventAnswer(question);
      addMessage(messages, 'assistant', eventAnswer || result.answer, eventAnswer ? 'Based on campus announcements' : result.aiGenerated ? 'Generated by local Ollama using your supplied records' : 'Based on your portal records');
    } catch (error) {
      loading.remove();
      addMessage(messages, 'assistant', error.message || 'I could not reach the academic assistant. Please try again shortly.');
    } finally {
      questionInput.disabled = false;
      sendButton.disabled = false;
      sendButton.querySelector('span').textContent = 'Send';
      questionInput.focus();
    }
  };

  form.addEventListener('submit', event => {
    event.preventDefault();
    const question = questionInput.value.trim();
    if (question) askQuestion(question);
  });

  container.querySelectorAll('[data-assistant-question]').forEach(button => {
    button.addEventListener('click', () => askQuestion(button.dataset.assistantQuestion));
  });

  container.dataset.ready = 'true';
}
