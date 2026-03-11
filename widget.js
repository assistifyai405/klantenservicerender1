(function() {
  // AI Klantenservice Widget
  const API_KEY = document.currentScript.getAttribute('data-api-key');
  if (!API_KEY) {
    console.error('Widget: Geen API key gevonden');
    return;
  }

  // Styles
  const styles = document.createElement('style');
  styles.textContent = `
    #ai-chat-widget {
      position: fixed;
      bottom: 20px;
      right: 20px;
      z-index: 9999;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    }
    .ai-chat-button {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      background: #2563eb;
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s;
    }
    .ai-chat-button:hover {
      transform: scale(1.05);
    }
    .ai-chat-window {
      position: absolute;
      bottom: 80px;
      right: 0;
      width: 350px;
      height: 450px;
      background: white;
      border-radius: 16px;
      box-shadow: 0 10px 40px rgba(0,0,0,0.2);
      display: none;
      flex-direction: column;
      overflow: hidden;
    }
    .ai-chat-window.open {
      display: flex;
    }
    .ai-chat-header {
      background: #2563eb;
      color: white;
      padding: 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .ai-chat-messages {
      flex: 1;
      overflow-y: auto;
      padding: 16px;
      background: #f9fafb;
    }
    .ai-chat-message {
      margin-bottom: 12px;
      padding: 12px;
      border-radius: 12px;
      max-width: 80%;
    }
    .ai-chat-message.user {
      background: #2563eb;
      color: white;
      margin-left: auto;
    }
    .ai-chat-message.bot {
      background: white;
      border: 1px solid #e5e7eb;
    }
    .ai-chat-input {
      display: flex;
      padding: 12px;
      background: white;
      border-top: 1px solid #e5e7eb;
    }
    .ai-chat-input input {
      flex: 1;
      padding: 10px;
      border: 1px solid #d1d5db;
      border-radius: 20px;
      outline: none;
    }
    .ai-chat-input button {
      margin-left: 8px;
      padding: 10px 16px;
      background: #2563eb;
      color: white;
      border: none;
      border-radius: 20px;
      cursor: pointer;
    }
  `;
  document.head.appendChild(styles);

  // Widget HTML
  const widget = document.createElement('div');
  widget.id = 'ai-chat-widget';
  widget.innerHTML = `
    <button class="ai-chat-button">
      <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
    </button>
    <div class="ai-chat-window">
      <div class="ai-chat-header">
        <span>AI Assistent</span>
        <button class="ai-chat-close" style="background:none;border:none;color:white;cursor:pointer;">✕</button>
      </div>
      <div class="ai-chat-messages">
        <div class="ai-chat-message bot">Hallo! Hoe kan ik je helpen?</div>
      </div>
      <div class="ai-chat-input">
        <input type="text" placeholder="Typ je bericht...">
        <button>Verstuur</button>
      </div>
    </div>
  `;
  document.body.appendChild(widget);

  // Event handlers
  const button = widget.querySelector('.ai-chat-button');
  const window_ = widget.querySelector('.ai-chat-window');
  const closeBtn = widget.querySelector('.ai-chat-close');
  const input = widget.querySelector('input');
  const sendBtn = widget.querySelector('.ai-chat-input button');
  const messages = widget.querySelector('.ai-chat-messages');

  button.addEventListener('click', () => window_.classList.add('open'));
  closeBtn.addEventListener('click', () => window_.classList.remove('open'));

  async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;

    // Add user message
    const userMsg = document.createElement('div');
    userMsg.className = 'ai-chat-message user';
    userMsg.textContent = text;
    messages.appendChild(userMsg);
    input.value = '';
    messages.scrollTop = messages.scrollHeight;

    // Send to API
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, apiKey: API_KEY })
      });
      const data = await res.json();

      // Add bot response
      const botMsg = document.createElement('div');
      botMsg.className = 'ai-chat-message bot';
      botMsg.textContent = data.response || 'Sorry, er is iets misgegaan.';
      messages.appendChild(botMsg);
      messages.scrollTop = messages.scrollHeight;
    } catch (err) {
      const botMsg = document.createElement('div');
      botMsg.className = 'ai-chat-message bot';
      botMsg.textContent = 'Sorry, er is iets misgegaan. Probeer het later opnieuw.';
      messages.appendChild(botMsg);
      messages.scrollTop = messages.scrollHeight;
    }
  }

  sendBtn.addEventListener('click', sendMessage);
  input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
  });
})();
