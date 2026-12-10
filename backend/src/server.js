const dotenv = require("dotenv");
const fs = require("fs");
const path = require("path");
const http = require("http");
const { WebSocketServer, WebSocket } = require("ws");

dotenv.config();

// Servidor HTTP básico para o Health Check do Render
const server = http.createServer((req, res) => {
    res.writeHead(200, { "Content-Type": "text/plain" });
    res.end("Balloon Chat WebSocket Server Online");
});

// Acopla o WebSocketServer ao servidor HTTP
const wss = new WebSocketServer({ server });

// Carrega os 3 usuários autorizados do arquivo JSON
const usersFilePath = path.join(__dirname, "users.json");
const authorizedUsers = JSON.parse(fs.readFileSync(usersFilePath, "utf-8"));

const broadcast = (payload) => {
    const dataString = JSON.stringify(payload);
    wss.clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN && client.isAuthenticated) {
            client.send(dataString);
        }
    });
};

wss.on("connection", (ws) => {
    ws.isAuthenticated = false;
    ws.user = null;

    ws.on("error", console.error);

    ws.on("message", (rawData) => {
        let parsedData;
        try {
            parsedData = JSON.parse(rawData.toString());
        } catch (err) {
            return;
        }

        // 1. Fluxo de Autenticação
        if (parsedData.type === "auth") {
            const { username, password } = parsedData;

            const foundUser = authorizedUsers.find(
                (u) =>
                    u.username.toLowerCase() === username.trim().toLowerCase() &&
                    u.password === password
            );

            if (!foundUser) {
                ws.send(
                    JSON.stringify({
                        type: "auth_error",
                        message: "Usuário ou senha inválidos."
                    })
                );
                return;
            }

            ws.isAuthenticated = true;
            ws.user = {
                id: foundUser.id,
                name: foundUser.displayName,
                color: foundUser.color
            };

            ws.send(
                JSON.stringify({
                    type: "auth_success",
                    user: ws.user
                })
            );

            broadcast({
                type: "system",
                content: `${ws.user.name} entrou no chat`
            });

            console.log(`✅ ${ws.user.name} autenticado e conectado.`);
            return;
        }

        // 2. Bloqueia qualquer mensagem se não estiver autenticado
        if (!ws.isAuthenticated) {
            ws.send(
                JSON.stringify({
                    type: "auth_error",
                    message: "Acesso negado. Faça login primeiro."
                })
            );
            return;
        }

        // 3. Fluxo de Mensagens do Chat
        if (parsedData.type === "chat" && parsedData.content?.trim()) {
            broadcast({
                type: "chat",
                userId: ws.user.id,
                userName: ws.user.name,
                userColor: ws.user.color,
                content: parsedData.content.trim()
            });
        }
    });

    ws.on("close", () => {
        if (ws.isAuthenticated && ws.user) {
            broadcast({
                type: "system",
                content: `${ws.user.name} saiu do chat`
            });
            console.log(`❌ ${ws.user.name} desconectou.`);
        }
    });
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, () => {
    console.log(`🚀 Servidor HTTP + WebSocket rodando na porta ${PORT}`);
});