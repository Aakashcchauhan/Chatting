# Chat App — React + Tailwind + Node/Socket.io

A real-time chat app matching the dark, glassmorphic mockups: a chat list
screen (stories row, filter tabs, unread badges) and a chat detail screen
(gradient sent bubbles, image messages, typing indicator, read receipts).

```
chat-app/
├── backend/    Node.js + Express + Socket.io server (in-memory data store)
└── frontend/   React (Vite) + Tailwind CSS client
```

## 1. Run the backend

```bash
cd backend
npm install
npm start          # or: npm run dev (with nodemon)
```

Starts on **http://localhost:4000**. It exposes:

- `GET  /api/users` — all users
- `GET  /api/conversations/:userId` — a user's chat list
- `GET  /api/messages/:conversationId` — full message history
- `POST /api/conversations` — start/fetch a direct conversation `{ userA, userB }`
- `POST /api/messages` — REST fallback to send a message
- Socket.io events: `identify`, `join_conversation`, `send_message`,
  `receive_message`, `typing`, `stop_typing`, `mark_read`, `presence_update`

Data is stored in memory and resets on restart — swap `conversations`/`users`
in `server.js` for a real database when you're ready.

## 2. Run the frontend

```bash
cd frontend
npm install
cp .env.example .env    # points the client at the backend URL
npm run dev
```

Opens on **http://localhost:5173**.

## Notes

- There's no auth flow — the client is hardcoded as user `u1` ("You") in
  `frontend/src/constants.js`. Wire up real login/session data by changing
  that one constant into whatever your auth system returns.
- Real-time messaging goes over Socket.io; a REST endpoint (`POST
  /api/messages`) is included too in case a client can't hold a socket open.
- To try real-time sync yourself: open the app in two browser windows/tabs,
  navigate both into the same conversation, and send a message from either
  side — it appears instantly on the other.
