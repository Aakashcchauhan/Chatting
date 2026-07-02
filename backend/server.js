require('dotenv').config();

const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const { createStorage } = require('./storage.js');
const { createAuthHelpers } = require('./auth.js');

const PORT = process.env.PORT || 4000;
const storage = createStorage({ uri: process.env.MONGODB_URI, dbName: process.env.MONGODB_DB || 'chat_app' });
const jwtSecret = process.env.JWT_SECRET || 'dev-secret-change-me';
const { signToken, verifyToken, authRequired } = createAuthHelpers(jwtSecret);

const app = express();
app.use(cors());
app.use(express.json({ limit: '15mb' }));

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  },
});

function normalizePage(value, fallback) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function publicUser(user) {
  if (!user) return null;
  const { passwordHash, ...rest } = user;
  return rest;
}

function normalizeUsername(value) {
  return String(value || '').trim().toLowerCase();
}

async function registerUsername(req, res) {
  const cleanedUsername = normalizeUsername(req.body.username);
  if (!cleanedUsername) {
    return res.status(400).json({ error: 'username is required' });
  }

  try {
    const existingUser = await storage.findUserByUsername(cleanedUsername);
    if (existingUser) {
      return res.status(409).json({ error: 'Username already taken', status: 409 });
    }

    const displayName = cleanedUsername.charAt(0).toUpperCase() + cleanedUsername.slice(1);
    const user = await storage.createUser({
      username: cleanedUsername,
      name: displayName,
      email: '',
      passwordHash: '',
      avatar: '',
    });

    const token = signToken(user);
    return res.status(201).json({ user, token });
  } catch (error) {
    if (error?.code === 'USERNAME_TAKEN' || /Username already taken/i.test(error?.message || '')) {
      return res.status(409).json({ error: 'Username already taken', status: 409 });
    }

    console.error('Failed to register username:', error);
    return res.status(500).json({ error: 'Unable to register user' });
  }
}

async function loginUsername(req, res) {
  const cleanedUsername = normalizeUsername(req.body.username);
  if (!cleanedUsername) {
    return res.status(400).json({ error: 'username is required' });
  }

  try {
    const user = await storage.findUserByUsername(cleanedUsername);
    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    const token = signToken(user);
    return res.json({ user, token });
  } catch (error) {
    console.error('Failed to login username:', error);
    return res.status(500).json({ error: 'Unable to access user' });
  }
}

async function authUsername(req, res) {
  const mode = String(req.body.mode || req.body.action || req.body.intent || '').trim().toLowerCase();

  if (mode === 'create' || mode === 'register') {
    return registerUsername(req, res);
  }

  if (mode === 'access' || mode === 'login') {
    return loginUsername(req, res);
  }

  const cleanedUsername = normalizeUsername(req.body.username);
  if (!cleanedUsername) {
    return res.status(400).json({ error: 'username is required' });
  }

  const existingUser = await storage.findUserByUsername(cleanedUsername);
  if (existingUser) {
    return loginUsername(req, res);
  }

  return registerUsername(req, res);
}

app.get('/api/health', (req, res) => res.json({ ok: true, mode: storage.kind }));

app.post('/api/register', registerUsername);
app.post('/api/auth/username', authUsername);
app.post('/api/auth/login', loginUsername);
app.post('/api/auth/register', registerUsername);

app.get('/api/auth/me', authRequired, async (req, res) => {
  const user = await storage.findUserById(req.auth.sub);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user: publicUser(user) });
});

app.get('/api/users', async (req, res) => {
  res.json(await storage.listUsers());
});

app.get('/api/users/:userId', async (req, res) => {
  const user = await storage.findUserById(req.params.userId);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json(user);
});

app.get('/api/conversations/:userId', async (req, res) => {
  const { userId } = req.params;
  const search = req.query.search || '';
  const page = normalizePage(req.query.page, 1);
  const limit = normalizePage(req.query.limit, 20);
  const conversations = await storage.listConversationsForUser({ userId, search, page, limit });
  res.json(conversations);
});

app.get('/api/messages/:conversationId', async (req, res) => {
  const messages = await storage.getConversationMessages(req.params.conversationId, {
    before: req.query.before || null,
    limit: normalizePage(req.query.limit, 50),
  });
  res.json(messages);
});

app.get('/api/conversations/:conversationId/messages', async (req, res) => {
  const messages = await storage.getConversationMessages(req.params.conversationId, {
    before: req.query.before || null,
    limit: normalizePage(req.query.limit, 50),
  });
  res.json(messages);
});

app.post('/api/conversations', async (req, res) => {
  const conversation = await storage.createOrGetConversation(req.body);
  if (!conversation) return res.status(400).json({ error: 'Unable to create conversation' });
  res.json(conversation);
});

app.post('/api/friends/request', authRequired, async (req, res) => {
  const senderId = req.auth.sub;
  const receiverUsername = normalizeUsername(req.body.username || req.body.receiverUsername);

  if (!receiverUsername) {
    return res.status(400).json({ error: 'username is required' });
  }

  const sender = await storage.findUserById(senderId);
  const receiver = await storage.findUserByUsername(receiverUsername);

  if (!sender) {
    return res.status(401).json({ error: 'Invalid sender' });
  }

  if (!receiver) {
    return res.status(404).json({ error: 'User Not Found' });
  }

  const request = await storage.createFriendRequest({ senderId: sender.id, receiverId: receiver.id });
  if (!request) {
    return res.status(409).json({ error: 'Friend request already exists or cannot be created' });
  }

  const notification = await storage.createNotification({
    userId: receiver.id,
    type: 'friend_request',
    requestId: request.id,
    senderId: sender.id,
    receiverId: receiver.id,
    read: false,
  });

  io.to(`user:${receiver.id}`).emit('notification', {
    type: 'friend_request',
    request,
    notification,
    sender: publicUser(sender),
  });

  res.status(201).json({ request });
});

app.put('/api/friends/respond', authRequired, async (req, res) => {
  const receiverId = req.auth.sub;
  const requestId = req.body.requestId;
  const action = String(req.body.action || '').toLowerCase();

  if (!requestId) {
    return res.status(400).json({ error: 'requestId is required' });
  }

  if (!['accept', 'reject'].includes(action)) {
    return res.status(400).json({ error: 'action must be accept or reject' });
  }

  const request = await storage.findFriendRequestById(requestId);
  if (!request) {
    return res.status(404).json({ error: 'Friend request not found' });
  }

  if (request.receiverId !== receiverId) {
    return res.status(403).json({ error: 'You cannot respond to this request' });
  }

  const status = action === 'accept' ? 'accepted' : 'rejected';
  const updatedRequest = await storage.updateFriendRequestStatus(requestId, receiverId, status);
  if (!updatedRequest) {
    return res.status(409).json({ error: 'Friend request cannot be updated' });
  }

  let conversation = null;
  if (status === 'accepted') {
    conversation = await storage.createOrGetConversation({ userA: request.senderId, userB: request.receiverId });

    const sender = await storage.findUserById(request.senderId);
    const receiver = await storage.findUserById(request.receiverId);

    const notification = await storage.createNotification({
      userId: request.senderId,
      type: 'friend_request_accepted',
      requestId: request.id,
      senderId: request.receiverId,
      receiverId: request.senderId,
      read: false,
    });

    io.to(`user:${request.senderId}`).emit('notification', {
      type: 'friend_request_accepted',
      request: updatedRequest,
      conversation,
      notification,
      sender: publicUser(receiver),
      receiver: publicUser(sender),
    });

    io.to(`user:${request.receiverId}`).emit('notification', {
      type: 'friend_request_accepted',
      request: updatedRequest,
      conversation,
    });
  }

  res.json({ request: updatedRequest, conversation });
});

app.get('/api/search', async (req, res) => {
  const { userId, query = '' } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId is required' });
  res.json(await storage.search({ userId, query }));
});

app.get('/api/notifications/:userId', async (req, res) => {
  res.json(await storage.listNotifications(req.params.userId));
});

app.post('/api/notifications/:userId/read', async (req, res) => {
  await storage.markNotificationsRead(req.params.userId);
  res.json({ ok: true });
});

app.post('/api/messages', async (req, res) => {
  const message = await storage.createMessage(req.body);
  if (!message) return res.status(404).json({ error: 'Conversation not found' });

  io.to(req.body.conversationId).emit('receive_message', { conversationId: req.body.conversationId, message });
  io.to(req.body.conversationId).emit('message_created', { conversationId: req.body.conversationId, message });

  const conversation = await storage.findConversationById(req.body.conversationId);
  if (conversation) {
    conversation.participantIds.filter((participantId) => participantId !== req.body.senderId).forEach((recipientId) => {
      io.to(`user:${recipientId}`).emit('notification', {
        type: 'message',
        conversationId: req.body.conversationId,
        messageId: message.id,
        senderId: req.body.senderId,
      });
    });
  }

  res.status(201).json(message);
});

app.patch('/api/messages/:messageId', async (req, res) => {
  const senderId = req.body.senderId || req.auth?.sub;
  if (!senderId) return res.status(400).json({ error: 'senderId is required' });

  const message = await storage.updateMessage(req.params.messageId, senderId, req.body.updates || req.body);
  if (!message) return res.status(404).json({ error: 'Message not found or not editable' });

  io.to(message.conversationId).emit('message_updated', { conversationId: message.conversationId, message });
  res.json(message);
});

app.delete('/api/messages/:messageId', async (req, res) => {
  const senderId = req.body.senderId || req.query.senderId || req.auth?.sub;
  if (!senderId) return res.status(400).json({ error: 'senderId is required' });

  const message = await storage.deleteMessage(req.params.messageId, senderId);
  if (!message) return res.status(404).json({ error: 'Message not found or not deletable' });

  io.to(message.conversationId).emit('message_deleted', { conversationId: message.conversationId, message });
  res.json(message);
});

app.post('/api/messages/:messageId/read', async (req, res) => {
  const { conversationId, userId } = req.body;
  if (!conversationId || !userId) {
    return res.status(400).json({ error: 'conversationId and userId are required' });
  }

  await storage.markConversationRead(conversationId, userId);
  io.to(conversationId).emit('message_read', { conversationId, userId, messageId: req.params.messageId });
  res.json({ ok: true });
});

io.on('connection', (socket) => {
  let currentUserId = null;

  socket.on('identify', async (payload, ack) => {
    const userId = typeof payload === 'string' ? payload : payload?.userId;
    const token = typeof payload === 'object' ? payload?.token : null;

    let resolvedUserId = userId;
    if (token) {
      try {
        const decoded = verifyToken(token);
        resolvedUserId = decoded?.sub || resolvedUserId;
      } catch {
        // Keep the fallback userId if the token is invalid; the client will still function in demo mode.
      }
    }

    if (!resolvedUserId) {
      if (ack) ack({ error: 'userId is required' });
      return;
    }

    currentUserId = resolvedUserId;
    socket.join(`user:${resolvedUserId}`);

    await storage.setUserStatus(resolvedUserId, 'online', null);

    const conversations = await storage.listConversationsForUser({ userId: resolvedUserId, page: 1, limit: 200 });
    conversations.forEach((conversation) => socket.join(conversation.id));

    io.emit('presence_update', { userId: resolvedUserId, status: 'online', lastSeen: null });

    if (ack) ack({ ok: true, userId: resolvedUserId });
  });

  socket.on('join_conversation', (conversationId) => {
    socket.join(conversationId);
  });

  socket.on('send_message', async (payload, ack) => {
    const message = await storage.createMessage(payload);
    if (!message) {
      if (ack) ack({ error: 'Conversation not found' });
      return;
    }

    io.to(payload.conversationId).emit('receive_message', { conversationId: payload.conversationId, message });
    io.to(payload.conversationId).emit('message_created', { conversationId: payload.conversationId, message });

    const conversation = await storage.findConversationById(payload.conversationId);
    if (conversation) {
      conversation.participantIds.filter((participantId) => participantId !== payload.senderId).forEach((recipientId) => {
        io.to(`user:${recipientId}`).emit('notification', {
          type: 'message',
          conversationId: payload.conversationId,
          messageId: message.id,
          senderId: payload.senderId,
        });
      });
    }

    if (ack) ack({ message });
  });

  socket.on('edit_message', async (payload, ack) => {
    const message = await storage.updateMessage(payload.messageId, payload.senderId, payload.updates || {});
    if (!message) {
      if (ack) ack({ error: 'Message not found or not editable' });
      return;
    }

    io.to(message.conversationId).emit('message_updated', { conversationId: message.conversationId, message });
    if (ack) ack({ message });
  });

  socket.on('delete_message', async (payload, ack) => {
    const message = await storage.deleteMessage(payload.messageId, payload.senderId);
    if (!message) {
      if (ack) ack({ error: 'Message not found or not deletable' });
      return;
    }

    io.to(message.conversationId).emit('message_deleted', { conversationId: message.conversationId, message });
    if (ack) ack({ message });
  });

  socket.on('typing', ({ conversationId, userId }) => {
    socket.to(conversationId).emit('typing', { conversationId, userId });
  });

  socket.on('stop_typing', ({ conversationId, userId }) => {
    socket.to(conversationId).emit('stop_typing', { conversationId, userId });
  });

  socket.on('mark_read', async ({ conversationId, userId }) => {
    await storage.markConversationRead(conversationId, userId);
    socket.to(conversationId).emit('message_read', { conversationId, userId });
  });

  socket.on('disconnect', async () => {
    if (!currentUserId) return;
    const lastSeen = new Date().toISOString();
    await storage.setUserStatus(currentUserId, 'offline', lastSeen);
    io.emit('presence_update', { userId: currentUserId, status: 'offline', lastSeen });
  });
});

async function start() {
  await storage.init();
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Chat backend listening on http://localhost:${PORT}`);
    console.log(`Storage mode: ${storage.kind}`);
  });
}

start().catch((error) => {
  console.error('Failed to start backend:', error);
  process.exit(1);
});