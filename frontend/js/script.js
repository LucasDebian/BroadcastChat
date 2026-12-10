// Elementos de Login
const login = document.querySelector(".login");
const loginForm = document.querySelector(".login_form");
const usernameInput = document.querySelector("#username");
const passwordInput = document.querySelector("#password");
const loginError = document.querySelector("#loginError");

// Elementos do Chat
const chat = document.querySelector(".chat");
const chatForm = document.querySelector(".chat_form");
const chatInput = document.querySelector(".chat_input");
const chatMessages = document.querySelector(".chat_mensagem");
const logoutBtn = document.querySelector("#logoutBtn");

let currentUser = { id: "", name: "", color: "" };
let websocket;

const createMessageBubble = (content, senderName, senderColor, isSelf) => {
    const div = document.createElement("div");
    div.classList.add("message_bubble");
    div.classList.add(isSelf ? "message_self" : "message_other");

    const senderSpan = document.createElement("span");
    senderSpan.classList.add("message-sender");
    senderSpan.style.color = senderColor;
    senderSpan.textContent = isSelf ? `${senderName} (Você)` : senderName;

    const textSpan = document.createElement("span");
    textSpan.textContent = content;

    div.appendChild(senderSpan);
    div.appendChild(textSpan);

    return div;
};

const createSystemMessage = (content) => {
    const div = document.createElement("div");
    div.classList.add("message_system");
    div.textContent = content;
    return div;
};

const scrollScreen = () => {
    chatMessages.scrollTo({
        top: chatMessages.scrollHeight,
        behavior: "smooth"
    });
};

const processMessage = ({ data }) => {
    const payload = JSON.parse(data);

    if (payload.type === "auth_error") {
        loginError.textContent = payload.message;
        websocket.close();
        return;
    }

    if (payload.type === "auth_success") {
        currentUser = payload.user;
        loginError.textContent = "";
        login.style.display = "none";
        chat.style.display = "flex";
        chatInput.focus();
        return;
    }

    if (payload.type === "system") {
        const sysElement = createSystemMessage(payload.content);
        chatMessages.appendChild(sysElement);
        scrollScreen();
        return;
    }

    if (payload.type === "chat") {
        const isSelf = payload.userId === currentUser.id;
        const messageElement = createMessageBubble(
            payload.content,
            payload.userName,
            payload.userColor,
            isSelf
        );
        chatMessages.appendChild(messageElement);
        scrollScreen();
    }
};

const handleLogin = (event) => {
    event.preventDefault();
    loginError.textContent = "Conectando...";

    websocket = new WebSocket("wss://broadcastchat-9sn0.onrender.com");

    websocket.onopen = () => {
        websocket.send(
            JSON.stringify({
                type: "auth",
                username: usernameInput.value,
                password: passwordInput.value
            })
        );
    };

    websocket.onmessage = processMessage;

    websocket.onerror = () => {
        loginError.textContent = "Servidor indisponível no momento.";
    };
};

const sendMessage = (event) => {
    event.preventDefault();
    const content = chatInput.value.trim();

    if (!content || !websocket || websocket.readyState !== WebSocket.OPEN) return;

    websocket.send(
        JSON.stringify({
            type: "chat",
            content
        })
    );

    chatInput.value = "";
    chatInput.focus();
};

const handleLogout = () => {
    if (websocket) {
        websocket.close();
    }
    chatMessages.innerHTML = "";
    passwordInput.value = "";
    chat.style.display = "none";
    login.style.display = "flex";
};

// Mantém a última mensagem visível quando o teclado mobile abre
chatInput.addEventListener("focus", () => {
    setTimeout(scrollScreen, 300);
});

loginForm.addEventListener("submit", handleLogin);
chatForm.addEventListener("submit", sendMessage);
logoutBtn.addEventListener("click", handleLogout);