// Configuration
const BACKEND_URL = "https://gpalove-heart-backend.onrender.com";
const socket = io(BACKEND_URL);

// On récupère l'utilisateur avec la bonne clé de ton api.js
const currentUser = JSON.parse(localStorage.getItem('gpalove_user') || '{}'); 
const currentUserId = currentUser._id || currentUser.id; 

// L'ID de ton compte Admin
const ADMIN_ID = "6b13f40a5d9206c6b90c39eb"; 

// --- GESTION DE L'INTERFACE ---
function toggleChatWindow() {
  const chatWindow = document.getElementById('chatWindow');
  chatWindow.classList.toggle('open');
  if (chatWindow.classList.contains('open')) {
    document.getElementById('chatInput').focus();
  }
}

function handleChatKeyPress(e) {
  if (e.key === 'Enter') sendChatMessage();
}

// --- LOGIQUE DU CHAT ---
if (currentUserId && currentUserId !== "") {
  // 1. Rejoindre sa salle de discussion
  socket.emit('joinRoom', currentUserId);

  // 2. Charger l'historique des messages
  fetch(`${BACKEND_URL}/api/chat/${currentUserId}`)
    .then(res => res.json())
    .then(messages => {
      const chatBody = document.getElementById('chatBody');
      chatBody.innerHTML = ''; // Nettoyer
      messages.forEach(msg => appendMessage(msg));
    })
    .catch(err => console.error("Erreur chargement chat:", err));
}

// 3. Envoyer un message
function sendChatMessage() {
  const input = document.getElementById('chatInput');
  const content = input.value.trim();

  if (!content) return;
  if (!currentUserId) {
    alert("Veuillez vous connecter pour discuter avec le support.");
    return;
  }

  const messageData = {
    senderId: currentUserId,
    receiverId: ADMIN_ID, // On envoie à l'admin
    conversationId: currentUserId, // La conversation est liée au client
    content: content
  };

  socket.emit('sendMessage', messageData);
  input.value = '';
}

// 4. Recevoir un message en temps réel
socket.on('receiveMessage', (data) => {
  // On vérifie si le message concerne la conversation actuelle
  if (data.conversationId === currentUserId) {
    appendMessage(data);
  }
});

// 5. Afficher le message dans l'interface
function appendMessage(data) {
  const chatBody = document.getElementById('chatBody');
  const div = document.createElement('div');
  div.id = `msg-${data._id}`; // On donne un ID au message pour pouvoir le supprimer plus tard
  
  const isSent = String(data.senderId) === String(currentUserId);
  div.className = `chat-message ${isSent ? 'sent' : 'received'}`;
  
  const time = new Date(data.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  // Si c'est un message envoyé par le client, on affiche le tick
  const ticksHtml = isSent ? `<span class="ticks ${data.isRead ? 'read' : ''}" id="tick-${data._id}">${data.isRead ? '✓✓' : '✓'}</span>` : '';

  div.innerHTML = `
    ${data.content}
    <div style="display:flex; justify-content:flex-end; align-items:center; gap:4px; margin-top:4px">
      <span class="chat-time">${time}</span>
      ${ticksHtml}
    </div>
  `;
  
  chatBody.appendChild(div);
  chatBody.scrollTop = chatBody.scrollHeight;
}
// Quand l'admin lit nos messages
socket.on('messagesRead', (data) => {
  if (data.conversationId === currentUserId) {
    document.querySelectorAll('.ticks').forEach(tick => {
      tick.innerText = '✓✓';
      tick.classList.add('read');
    });
  }
});

// Quand un message est supprimé
socket.on('messageDeleted', (messageId) => {
  const msgDiv = document.getElementById(`msg-${messageId}`);
  if (msgDiv) msgDiv.remove();
});

// Quand la conversation entière est supprimée
socket.on('conversationDeleted', () => {
  document.getElementById('chatBody').innerHTML = '<p style="text-align:center;color:var(--muted);margin-top:20px">La conversation a été supprimée.</p>';
});