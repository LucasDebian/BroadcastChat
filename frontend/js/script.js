// Login elements 
const login  = document.querySelector(".login")
const loginForm = document.querySelector(".login_form")
const loginInput = document.querySelector(".login_input")


const chat  = document.querySelector(".chat")
const chat_form = document.querySelector(".chat_form")
const chat_input = document.querySelector(".chat_input")
const chatMessages = document.querySelector(".chat_mensagem")

const user = {id:"", name: "", color:""}
let websocket

const creatMessageElement = (content) =>{
    const div = document.createElement("div")
    div.classList.add("message_self")
    div.innerHTML = content

    return div
}

const creatAnotherMessageElement = (content, sender, senderColor) =>{
    const div = document.createElement("div")
    const spam = document.createElement("spam")

    
    div.classList.add("message_other")
    div.classList.add("message_self")
    spam.classList.add("message-sender")
    spam.style.color = senderColor
    div.appendChild(spam)

    spam.innerHTML = sender    
    div.innerHTML += content

    return div
}

const colors = [
    "cadetblue",
    "darkgoldenrod",
    "hotpink",
    "gold",
    "darkkhaki"
]

const getRandomColor = ()=>{
    const random = Math.floor(Math.random() * colors.length)
    return colors[random]
}

const ScrolScreen = () =>{
    window.scrollTo({
        top: document.body.scrollHeight,
        behavior: "smooth"
    })
}

const processMessage = ({ data }) =>{
    const {userId, userName, userColor, content} = JSON.parse(data)    

    const message = userId == user.id ? creatMessageElement(content) : creatAnotherMessageElement(content, userName, userColor)
    
    chatMessages.appendChild(message)

    ScrolScreen();
}


const HandleLogin = (event) => {
    event.preventDefault() 
    user.id = crypto.randomUUID()   
    user.name = loginInput.value
    user.color = getRandomColor()
    login.style.display = "none"
    chat.style.display = "flex"

    websocket = new WebSocket("wss://broadcastchat-9sn0.onrender.com")
    websocket.onmessage = processMessage;
   
}

const sendMessage = (event) =>{
    event.preventDefault();
    const message = {
        userId: user.id,
        userName: user.name,
        userColor: user.color,
        content: chat_input.value
    }
    websocket.send(JSON.stringify(message))
    chat_input.value = ""
}


loginForm.addEventListener("submit", HandleLogin)
chat_form.addEventListener("submit", sendMessage)