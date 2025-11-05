// Roma AI Chat Widget
(function() {
  const PROXY_URL = 'https://api-sentient-roma-rex.ddnsfree.com/proxy';
  const RESEARCH_URL = PROXY_URL + '/research';
  const API_KEY = 'xer_bqwzhrty';

  const toggle = document.getElementById('roma-chat-toggle');
  const chatWindow = document.getElementById('roma-chat-window');
  const close = document.getElementById('roma-chat-close');
  const messages = document.getElementById('roma-messages');
  const input = document.getElementById('roma-input');
  const sendBtn = document.getElementById('roma-send');

  let isOpen = false;

  function toggleChat() {
    isOpen = !isOpen;
    chatWindow.classList.toggle('hidden', !isOpen);
    if (isOpen) {
      input.focus();
    }
  }

  function addMessage(text, role = 'bot') {
    const msg = document.createElement('div');
    msg.className = `roma-message ${role}`;
    if (role === 'loading') {
      msg.className = 'roma-message loading';
      msg.textContent = 'Thinking';
    } else {
      msg.innerHTML = text; // Use innerHTML to support emoji spans
    }
    messages.appendChild(msg);
    messages.scrollTop = messages.scrollHeight;
    return msg;
  }

  function formatMessages(currentMessage) {
    const system = '[SYSTEM]: You are Xero, a general-purpose AI agent. You are helpful, knowledgeable, and conversational. Keep your responses clear and concise. Attached here is a conversation flow between 2 roles, you (Xero) and the user who wants response to his query (user)';
    const user = `[USER]: ${currentMessage}`;
    return system + '\n\n' + user;
  }

  async function sendMessage() {
    const query = (input.value || '').trim();
    if (!query) return;

    // Add user message
    addMessage(query, 'user');
    input.value = '';
    sendBtn.disabled = true;

    // Add loading message
    const loadingMsg = addMessage('', 'loading');

    try {
      const topic = formatMessages(query);
      const res = await fetch(RESEARCH_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + API_KEY
        },
        body: JSON.stringify({ topic })
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(`HTTP ${res.status}: ${err.message || 'Server error'}`);
      }

      const data = await res.json();
      const answer = data.final_output || JSON.stringify(data);
      
      // Remove loading message and add response
      loadingMsg.remove();
      addMessage(answer, 'bot');
      
    } catch (e) {
      loadingMsg.remove();
      addMessage('<span class="emoji">⚠️</span> Error: ' + e.message, 'bot');
    } finally {
      sendBtn.disabled = false;
      input.focus();
    }
  }

  // Event listeners
  if (toggle) toggle.addEventListener('click', toggleChat);
  if (close) close.addEventListener('click', toggleChat);
  if (sendBtn) sendBtn.addEventListener('click', sendMessage);
  if (input) {
    input.addEventListener('keydown', function(e) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
      }
    });
  }

  // Initialize with welcome message
  setTimeout(() => {
    if (messages.children.length === 0) {
      addMessage('<span class="emoji">👋</span> Hi! I\'m your AI assistant powered by Roma framework. How can I help you today?', 'bot');
    }
  }, 500);
})();

