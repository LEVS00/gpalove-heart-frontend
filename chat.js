// Configuration
const BACKEND_URL = "https://gpalove-heart-backend.onrender.com"; // ⚠️ Vérifie que c'est bien ton URL backend Render
const socket = io(BACKEND_URL);

// ⚠️ IMPORTANT : On récupère l'ID de l'utilisateur connecté. 
// Je suppose que ton api.js stocke l'ID dans le localStorage (ex: 'userId' ou 'user')
// Si ton code stocke l'utilisateur autrement, modifie cette ligne.
const currentUser = JSON.parse(localStorage.getItem('user') || '{}'); 
const currentUserId = currentUser._id || currentUser.id; 

// ⚠️ L'ID de ton compte Admin en base de données.
// Pour le trouver : Va sur MongoDB, dans la collection "users", trouve ton compte admin et copie son "_id".
const ADMIN_ID = "COLLE_ICI_L_ID_DE_TON_COMPTE_ADMIN"; 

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
  
  // Déterminer si c'est un message envoyé ou reçu
  const isSent = data.senderId === currentUserId;
  div.className = `chat-message ${isSent ? 'sent' : 'received'}`;
  
  // Formater l'heure
  const time = new Date(data.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  div.innerHTML = `
    ${data.content}
    <span class="chat-time">${time}</span>
  `;
  
  chatBody.appendChild(div);
  
  // Scroll automatique vers le bas
  chatBody.scrollTop = chatBody.scrollHeight;
}