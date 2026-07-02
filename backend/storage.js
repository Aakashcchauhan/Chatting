const { MongoClient, ServerApiVersion } = require('mongodb');
const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');

function createMemoryStore() {
  const passwordHash = bcrypt.hashSync('password123', 10);
  const now = Date.now();

  const state = {
    users: [
      { id: 'u1', username: 'you', name: 'You', email: '', passwordHash, avatar: '', status: 'online', lastSeen: null, createdAt: now, updatedAt: now },
      { id: 'u2', username: 'julianna', name: 'Julianna Vance', email: '', passwordHash, avatar: 'https://i.pravatar.cc/150?img=47', status: 'online', lastSeen: null, createdAt: now, updatedAt: now },
      { id: 'u3', username: 'julian', name: 'Julian Vester', email: '', passwordHash, avatar: 'https://i.pravatar.cc/150?img=12', status: 'online', lastSeen: null, createdAt: now, updatedAt: now },
      { id: 'u4', username: 'elena', name: 'Elena Rodriguez', email: '', passwordHash, avatar: 'https://i.pravatar.cc/150?img=32', status: 'offline', lastSeen: new Date(now - 1000 * 60 * 25).toISOString(), createdAt: now, updatedAt: now },
      { id: 'u5', username: 'sophie', name: 'Sophie Chen', email: '', passwordHash, avatar: 'https://i.pravatar.cc/150?img=45', status: 'online', lastSeen: null, createdAt: now, updatedAt: now },
    ],
    conversations: [
      {
        id: 'c1',
        isGroup: false,
        name: null,
        participantIds: ['u1', 'u2'],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'c2',
        isGroup: false,
        name: null,
        participantIds: ['u1', 'u3'],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'c3',
        isGroup: false,
        name: null,
        participantIds: ['u1', 'u4'],
        createdAt: now,
        updatedAt: now,
      },
      {
        id: 'c4',
        isGroup: false,
        name: null,
        participantIds: ['u1', 'u5'],
        createdAt: now,
        updatedAt: now,
      },
    ],
    messages: [],
    notifications: [],
    friendRequests: [],
  };

  const seedMessages = [
    { conversationId: 'c1', senderId: 'u2', text: 'Hey! Did you get a chance to review the high-fidelity mockups for the new landing page? 🎨', createdAt: now - 1000 * 60 * 40 },
    { conversationId: 'c1', senderId: 'u1', text: 'Just looked at them! The glassmorphism effects on the dashboard are incredible. Really loving the depth. 🚀', createdAt: now - 1000 * 60 * 38 },
    { conversationId: 'c1', senderId: 'u1', text: 'Are we still on for the 11 AM sync to finalize the prototype?', createdAt: now - 1000 * 60 * 37 },
    { conversationId: 'c1', senderId: 'u2', text: "Absolutely. Here's one more version with the adjusted contrast for accessibility. Let me know what you think.", createdAt: now - 1000 * 60 * 34 },
    { conversationId: 'c1', senderId: 'u1', text: 'Perfect. See you then! 👋', createdAt: now - 1000 * 60 * 31 },
    { conversationId: 'c2', senderId: 'u3', text: 'Can we review the new UI design tomorrow?', createdAt: now - 1000 * 60 * 60 * 3 },
    { conversationId: 'c3', senderId: 'u4', text: 'The meeting went great, talk later!', createdAt: now - 1000 * 60 * 60 * 24 },
    { conversationId: 'c4', senderId: 'u5', text: 'Sent an image', image: 'https://picsum.photos/seed/sophie/500/400', createdAt: now - 1000 * 60 * 20 },
  ];

  seedMessages.forEach((item) => {
    state.messages.push({
      id: uuidv4(),
      conversationId: item.conversationId,
      senderId: item.senderId,
      text: item.text || '',
      image: item.image || null,
      fileUrl: item.fileUrl || null,
      fileName: item.fileName || null,
      replyToId: item.replyToId || null,
      messageType: item.image ? 'image' : item.fileUrl ? 'file' : 'text',
      readBy: [item.senderId],
      editedAt: null,
      deletedAt: null,
      createdAt: item.createdAt,
      updatedAt: item.createdAt,
    });
  });

  state.conversations.forEach((conversation) => {
    conversation.updatedAt = state.messages
      .filter((message) => message.conversationId === conversation.id)
      .reduce((latest, message) => Math.max(latest, message.createdAt), conversation.createdAt);
  });

  function getUser(userId) {
    return state.users.find((user) => user.id === userId) || null;
  }

  function publicUser(user) {
    if (!user) return null;
    return {
      id: user.id,
      username: user.username,
      name: user.name,
      email: user.email,
      avatar: user.avatar,
      status: user.status,
      lastSeen: user.lastSeen,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  function publicMessage(message) {
    return { ...message };
  }

  function buildConversationSummary(conversation, viewerId, search = '') {
    const conversationMessages = state.messages
      .filter((message) => message.conversationId === conversation.id && !message.deletedAt)
      .sort((a, b) => b.createdAt - a.createdAt);
    const lastMessage = conversationMessages[0] ? publicMessage(conversationMessages[0]) : null;
    const otherIds = conversation.participantIds.filter((id) => id !== viewerId);
    const otherUsers = otherIds.map((id) => publicUser(getUser(id))).filter(Boolean);
    const unreadCount = conversationMessages.filter((message) => message.senderId !== viewerId && !message.readBy.includes(viewerId)).length;

    const summary = {
      id: conversation.id,
      isGroup: conversation.isGroup,
      name: conversation.isGroup ? conversation.name : otherUsers[0]?.name || 'Unknown',
      avatar: conversation.isGroup ? null : otherUsers[0]?.avatar || '',
      status: conversation.isGroup ? null : otherUsers[0]?.status || 'offline',
      otherUserId: conversation.isGroup ? null : otherUsers[0]?.id || null,
      participantIds: conversation.participantIds,
      lastMessage,
      unreadCount,
      updatedAt: conversation.updatedAt,
      createdAt: conversation.createdAt,
    };

    if (!search.trim()) return summary;

    const haystack = [summary.name, lastMessage?.text, lastMessage?.fileName, lastMessage?.messageType].filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(search.trim().toLowerCase()) ? summary : null;
  }

  async function listUsers() {
    return state.users.map(publicUser);
  }

  async function findUserById(userId) {
    return publicUser(getUser(userId));
  }

  async function findUserByEmail(email) {
    const user = state.users.find((entry) => entry.email?.toLowerCase() === String(email).toLowerCase()) || null;
    return user;
  }

  async function findUserByUsername(username) {
    const normalized = String(username || '').trim().toLowerCase();
    return state.users.find((entry) => entry.username === normalized) || null;
  }

  async function findFriendRequestById(requestId) {
    return state.friendRequests.find((request) => request.id === requestId) || null;
  }

  async function findFriendRequestBetween(senderId, receiverId) {
    return state.friendRequests.find((request) => request.senderId === senderId && request.receiverId === receiverId) || null;
  }

  async function createFriendRequest({ senderId, receiverId }) {
    if (!senderId || !receiverId || senderId === receiverId) return null;

    const existing = state.friendRequests.find(
      (request) =>
        (request.senderId === senderId && request.receiverId === receiverId) ||
        (request.senderId === receiverId && request.receiverId === senderId && request.status === 'accepted')
    );

    if (existing) return null;

    const nowValue = Date.now();
    const request = {
      id: uuidv4(),
      senderId,
      receiverId,
      status: 'pending',
      createdAt: nowValue,
      updatedAt: nowValue,
    };

    state.friendRequests.push(request);
    return request;
  }

  async function updateFriendRequestStatus(requestId, receiverId, status) {
    const request = await findFriendRequestById(requestId);
    if (!request) return null;
    if (request.receiverId !== receiverId) return null;
    if (request.status !== 'pending') return null;
    if (!['accepted', 'rejected'].includes(status)) return null;

    request.status = status;
    request.updatedAt = Date.now();
    return request;
  }

  async function createUser(payload) {
    const id = payload.id || uuidv4();
    const nowValue = Date.now();
    const username = String(payload.username || '').trim().toLowerCase();
    if (state.users.some((entry) => entry.username === username)) {
      const error = new Error('Username already taken');
      error.code = 'USERNAME_TAKEN';
      throw error;
    }
    const user = {
      id,
      username,
      name: payload.name,
      email: payload.email || '',
      passwordHash: payload.passwordHash,
      avatar: payload.avatar || '',
      status: 'offline',
      lastSeen: null,
      createdAt: nowValue,
      updatedAt: nowValue,
    };
    state.users.push(user);
    return publicUser(user);
  }

  async function updateUser(userId, updates) {
    const user = getUser(userId);
    if (!user) return null;
    Object.assign(user, updates, { updatedAt: Date.now() });
    return publicUser(user);
  }

  async function setUserStatus(userId, status, lastSeen = null) {
    const user = getUser(userId);
    if (!user) return null;
    user.status = status;
    user.lastSeen = lastSeen;
    user.updatedAt = Date.now();
    return publicUser(user);
  }

  async function listConversationsForUser({ userId, search = '', page = 1, limit = 20 }) {
    const offset = Math.max(page - 1, 0) * limit;
    return state.conversations
      .filter((conversation) => conversation.participantIds.includes(userId))
      .map((conversation) => buildConversationSummary(conversation, userId, search))
      .filter(Boolean)
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(offset, offset + limit);
  }

  async function findConversationById(conversationId) {
    return state.conversations.find((conversation) => conversation.id === conversationId) || null;
  }

  async function getConversationMessages(conversationId, { before = null, limit = 50 } = {}) {
    let messages = state.messages.filter((message) => message.conversationId === conversationId).sort((a, b) => a.createdAt - b.createdAt);
    if (before) {
      const beforeTime = Number(before);
      messages = messages.filter((message) => message.createdAt < beforeTime);
    }
    return messages.slice(-limit).map(publicMessage);
  }

  async function createOrGetConversation(input) {
    const participantIds = Array.from(new Set(input.participantIds || [input.userA, input.userB].filter(Boolean)));
    const isGroup = Boolean(input.isGroup || participantIds.length > 2 || input.name);

    if (!isGroup && participantIds.length === 2) {
      const existing = state.conversations.find(
        (conversation) => !conversation.isGroup && conversation.participantIds.length === 2 && participantIds.every((id) => conversation.participantIds.includes(id))
      );
      if (existing) {
        return buildConversationSummary(existing, input.userA || participantIds[0]);
      }
    }

    const conversation = {
      id: input.id || uuidv4(),
      isGroup,
      name: input.name || null,
      participantIds,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    state.conversations.push(conversation);
    return buildConversationSummary(conversation, input.userA || participantIds[0]);
  }

  async function touchConversation(conversationId) {
    const conversation = await findConversationById(conversationId);
    if (!conversation) return null;
    conversation.updatedAt = Date.now();
    return conversation;
  }

  async function createMessage(input) {
    const conversation = await findConversationById(input.conversationId);
    if (!conversation) return null;

    const nowValue = Date.now();
    const message = {
      id: input.id || uuidv4(),
      conversationId: input.conversationId,
      senderId: input.senderId,
      text: input.text || '',
      image: input.image || null,
      fileUrl: input.fileUrl || null,
      fileName: input.fileName || null,
      messageType: input.messageType || (input.image ? 'image' : input.fileUrl ? 'file' : input.voiceUrl ? 'voice' : 'text'),
      voiceUrl: input.voiceUrl || null,
      replyToId: input.replyToId || null,
      readBy: [input.senderId],
      editedAt: null,
      deletedAt: null,
      createdAt: nowValue,
      updatedAt: nowValue,
    };

    state.messages.push(message);
    conversation.updatedAt = nowValue;

    state.notifications.push(
      ...conversation.participantIds
        .filter((participantId) => participantId !== input.senderId)
        .map((recipientId) => ({
          id: uuidv4(),
          userId: recipientId,
          conversationId: input.conversationId,
          messageId: message.id,
          type: 'message',
          read: false,
          createdAt: nowValue,
        }))
    );

    return publicMessage(message);
  }

  async function updateMessage(messageId, senderId, updates) {
    const message = state.messages.find((entry) => entry.id === messageId && !entry.deletedAt);
    if (!message || message.senderId !== senderId) return null;

    if (typeof updates.text === 'string') message.text = updates.text;
    if (typeof updates.image !== 'undefined') message.image = updates.image;
    if (typeof updates.fileUrl !== 'undefined') message.fileUrl = updates.fileUrl;
    if (typeof updates.fileName !== 'undefined') message.fileName = updates.fileName;
    if (typeof updates.voiceUrl !== 'undefined') message.voiceUrl = updates.voiceUrl;
    if (typeof updates.replyToId !== 'undefined') message.replyToId = updates.replyToId;
    if (typeof updates.messageType === 'string') message.messageType = updates.messageType;
    message.editedAt = Date.now();
    message.updatedAt = message.editedAt;
    return publicMessage(message);
  }

  async function deleteMessage(messageId, senderId) {
    const message = state.messages.find((entry) => entry.id === messageId && !entry.deletedAt);
    if (!message || message.senderId !== senderId) return null;
    message.deletedAt = Date.now();
    message.updatedAt = message.deletedAt;
    return publicMessage(message);
  }

  async function markConversationRead(conversationId, userId) {
    let updated = 0;
    state.messages
      .filter((message) => message.conversationId === conversationId && message.senderId !== userId && !message.deletedAt)
      .forEach((message) => {
        if (!message.readBy.includes(userId)) {
          message.readBy.push(userId);
          updated += 1;
        }
      });

    state.notifications
      .filter((notification) => notification.conversationId === conversationId && notification.userId === userId)
      .forEach((notification) => {
        notification.read = true;
      });

    return { updated };
  }

  async function search({ userId, query }) {
    const normalized = String(query || '').trim().toLowerCase();
    if (!normalized) return { conversations: [], messages: [] };

    const conversations = await listConversationsForUser({ userId, search: normalized, page: 1, limit: 50 });
    const messages = state.messages
      .filter((message) => {
        if (message.deletedAt) return false;
        const conversation = state.conversations.find((entry) => entry.id === message.conversationId);
        return conversation && conversation.participantIds.includes(userId) && [message.text, message.fileName, message.messageType].filter(Boolean).join(' ').toLowerCase().includes(normalized);
      })
      .slice(-50)
      .map(publicMessage);

    return { conversations, messages };
  }

  async function listNotifications(userId) {
    return state.notifications.filter((notification) => notification.userId === userId).slice(-100);
  }

  async function markNotificationsRead(userId) {
    state.notifications.filter((notification) => notification.userId === userId).forEach((notification) => {
      notification.read = true;
    });
  }

  async function createNotification(notification) {
    const nowValue = Date.now();
    const record = {
      id: uuidv4(),
      read: false,
      createdAt: nowValue,
      ...notification,
      updatedAt: nowValue,
    };
    state.notifications.push(record);
    return record;
  }

  return {
    kind: 'memory',
    init: async () => undefined,
    listUsers,
    findUserById,
    findUserByEmail,
    findUserByUsername,
    findFriendRequestById,
    findFriendRequestBetween,
    createUser,
    createFriendRequest,
    updateFriendRequestStatus,
    updateUser,
    setUserStatus,
    listConversationsForUser,
    findConversationById,
    getConversationMessages,
    createOrGetConversation,
    touchConversation,
    createMessage,
    updateMessage,
    deleteMessage,
    markConversationRead,
    search,
    listNotifications,
    markNotificationsRead,
    createNotification,
    getConversationSummary: (conversation, userId) => buildConversationSummary(conversation, userId),
  };
}

function createMongoStore({ uri, dbName }) {
  const client = new MongoClient(uri, {
    serverApi: {
      version: ServerApiVersion.v1,
      strict: true,
      deprecationErrors: true,
    },
  });

  const collections = {};

  async function init() {
    await client.connect();
    const db = client.db(dbName || 'chat_app');
    collections.users = db.collection('users');
    collections.conversations = db.collection('conversations');
    collections.messages = db.collection('messages');
    collections.notifications = db.collection('notifications');
    collections.friendRequests = db.collection('friend_requests');

    await Promise.all([
      collections.users.createIndex({ id: 1 }, { unique: true }),
      collections.users.createIndex({ email: 1 }, { unique: true, sparse: true }),
      collections.users.createIndex({ username: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } }),
      collections.conversations.createIndex({ id: 1 }, { unique: true }),
      collections.conversations.createIndex({ participantIds: 1 }),
      collections.messages.createIndex({ id: 1 }, { unique: true }),
      collections.messages.createIndex({ conversationId: 1, createdAt: -1 }),
      collections.notifications.createIndex({ userId: 1, createdAt: -1 }),
      collections.friendRequests.createIndex({ id: 1 }, { unique: true }),
      collections.friendRequests.createIndex({ senderId: 1, receiverId: 1 }, { unique: true }),
      collections.friendRequests.createIndex({ receiverId: 1, status: 1, createdAt: -1 }),
      collections.friendRequests.createIndex({ senderId: 1, status: 1, createdAt: -1 }),
    ]);

    const count = await collections.users.estimatedDocumentCount();
    if (count === 0) {
      const seed = createMemoryStore();
      const seedUsers = await seed.listUsers();
      const seedConversations = [
        'c1',
        'c2',
        'c3',
        'c4',
      ];

      await collections.users.insertMany(
        seedUsers.map((user) => ({
          ...user,
          passwordHash: bcrypt.hashSync('password123', 10),
        }))
      );

      const rawConversations = [
        { id: 'c1', isGroup: false, name: null, participantIds: ['u1', 'u2'], createdAt: Date.now() - 1000 * 60 * 60, updatedAt: Date.now() - 1000 * 60 * 31 },
        { id: 'c2', isGroup: false, name: null, participantIds: ['u1', 'u3'], createdAt: Date.now() - 1000 * 60 * 60, updatedAt: Date.now() - 1000 * 60 * 60 * 3 },
        { id: 'c3', isGroup: false, name: null, participantIds: ['u1', 'u4'], createdAt: Date.now() - 1000 * 60 * 60, updatedAt: Date.now() - 1000 * 60 * 60 * 24 },
        { id: 'c4', isGroup: false, name: null, participantIds: ['u1', 'u5'], createdAt: Date.now() - 1000 * 60 * 60, updatedAt: Date.now() - 1000 * 60 * 20 },
      ];

      await collections.conversations.insertMany(rawConversations);
      await collections.messages.insertMany((await seed.getConversationMessages('c1', { limit: 100 }))
        .concat(await seed.getConversationMessages('c2', { limit: 100 }))
        .concat(await seed.getConversationMessages('c3', { limit: 100 }))
        .concat(await seed.getConversationMessages('c4', { limit: 100 }))
        .map((message) => ({ ...message })));
    }
  }

  function publicUser(user) {
    if (!user) return null;
    const { passwordHash, ...rest } = user;
    return rest;
  }

  function publicMessage(message) {
    return message;
  }

  async function listUsers() {
    return collections.users.find({}, { projection: { passwordHash: 0 } }).toArray();
  }

  async function findUserById(userId) {
    return collections.users.findOne({ id: userId }, { projection: { passwordHash: 0 } });
  }

  async function findUserByEmail(email) {
    return collections.users.findOne({ email: String(email).toLowerCase() });
  }

  async function findUserByUsername(username) {
    return collections.users.findOne({ username: String(username || '').trim().toLowerCase() });
  }

  async function findFriendRequestById(requestId) {
    return collections.friendRequests.findOne({ id: requestId });
  }

  async function findFriendRequestBetween(senderId, receiverId) {
    return collections.friendRequests.findOne({ senderId, receiverId });
  }

  async function createFriendRequest({ senderId, receiverId }) {
    if (!senderId || !receiverId || senderId === receiverId) return null;

    const existing = await collections.friendRequests.findOne({
      $or: [
        { senderId, receiverId },
        { senderId: receiverId, receiverId: senderId, status: 'accepted' },
      ],
    });

    if (existing) return null;

    const nowValue = Date.now();
    const request = {
      id: uuidv4(),
      senderId,
      receiverId,
      status: 'pending',
      createdAt: nowValue,
      updatedAt: nowValue,
    };

    await collections.friendRequests.insertOne(request);
    return request;
  }

  async function updateFriendRequestStatus(requestId, receiverId, status) {
    if (!['accepted', 'rejected'].includes(status)) return null;

    const nowValue = Date.now();
    const result = await collections.friendRequests.findOneAndUpdate(
      { id: requestId, receiverId, status: 'pending' },
      { $set: { status, updatedAt: nowValue } },
      { returnDocument: 'after' }
    );

    return result.value;
  }

  async function createUser(payload) {
    const nowValue = Date.now();
    const username = String(payload.username || '').trim().toLowerCase();
    const user = {
      id: payload.id || uuidv4(),
      username,
      name: payload.name,
      email: String(payload.email || '').toLowerCase(),
      passwordHash: payload.passwordHash,
      avatar: payload.avatar || '',
      status: 'offline',
      lastSeen: null,
      createdAt: nowValue,
      updatedAt: nowValue,
    };
    await collections.users.insertOne(user);
    return publicUser(user);
  }

  async function updateUser(userId, updates) {
    const result = await collections.users.findOneAndUpdate(
      { id: userId },
      { $set: { ...updates, updatedAt: Date.now() } },
      { returnDocument: 'after', projection: { passwordHash: 0 } }
    );
    return result.value;
  }

  async function setUserStatus(userId, status, lastSeen = null) {
    return updateUser(userId, { status, lastSeen });
  }

  async function buildSummary(conversation, viewerId, search = '') {
    const messages = await collections.messages.find({ conversationId: conversation.id, deletedAt: null }).sort({ createdAt: -1 }).limit(1).toArray();
    const lastMessage = messages[0] || null;
    const otherIds = conversation.participantIds.filter((id) => id !== viewerId);
    const otherUsers = await collections.users.find({ id: { $in: otherIds } }, { projection: { passwordHash: 0 } }).toArray();
    const unreadCount = await collections.messages.countDocuments({
      conversationId: conversation.id,
      senderId: { $ne: viewerId },
      deletedAt: null,
      readBy: { $ne: viewerId },
    });

    const summary = {
      id: conversation.id,
      isGroup: conversation.isGroup,
      name: conversation.isGroup ? conversation.name : otherUsers[0]?.name || 'Unknown',
      avatar: conversation.isGroup ? null : otherUsers[0]?.avatar || '',
      status: conversation.isGroup ? null : otherUsers[0]?.status || 'offline',
      otherUserId: conversation.isGroup ? null : otherUsers[0]?.id || null,
      participantIds: conversation.participantIds,
      lastMessage,
      unreadCount,
      updatedAt: conversation.updatedAt,
      createdAt: conversation.createdAt,
    };

    if (!search.trim()) return summary;
    const haystack = [summary.name, lastMessage?.text, lastMessage?.fileName, lastMessage?.messageType].filter(Boolean).join(' ').toLowerCase();
    return haystack.includes(search.trim().toLowerCase()) ? summary : null;
  }

  async function listConversationsForUser({ userId, search = '', page = 1, limit = 20 }) {
    const offset = Math.max(page - 1, 0) * limit;
    const conversations = await collections.conversations
      .find({ participantIds: userId })
      .sort({ updatedAt: -1 })
      .skip(offset)
      .limit(limit)
      .toArray();

    const summaries = await Promise.all(conversations.map((conversation) => buildSummary(conversation, userId, search)));
    return summaries.filter(Boolean);
  }

  async function findConversationById(conversationId) {
    return collections.conversations.findOne({ id: conversationId });
  }

  async function getConversationMessages(conversationId, { before = null, limit = 50 } = {}) {
    const query = { conversationId };
    if (before) query.createdAt = { $lt: Number(before) };
    const messages = await collections.messages.find(query).sort({ createdAt: -1 }).limit(limit).toArray();
    return messages.reverse();
  }

  async function createOrGetConversation(input) {
    const participantIds = Array.from(new Set(input.participantIds || [input.userA, input.userB].filter(Boolean)));
    const isGroup = Boolean(input.isGroup || participantIds.length > 2 || input.name);

    if (!isGroup && participantIds.length === 2) {
      const existing = await collections.conversations.findOne({ isGroup: false, participantIds: { $all: participantIds }, $expr: { $eq: [{ $size: '$participantIds' }, 2] } });
      if (existing) {
        return buildSummary(existing, input.userA || participantIds[0]);
      }
    }

    const conversation = {
      id: input.id || uuidv4(),
      isGroup,
      name: input.name || null,
      participantIds,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await collections.conversations.insertOne(conversation);
    return buildSummary(conversation, input.userA || participantIds[0]);
  }

  async function touchConversation(conversationId) {
    await collections.conversations.updateOne({ id: conversationId }, { $set: { updatedAt: Date.now() } });
  }

  async function createMessage(input) {
    const conversation = await findConversationById(input.conversationId);
    if (!conversation) return null;

    const nowValue = Date.now();
    const message = {
      id: input.id || uuidv4(),
      conversationId: input.conversationId,
      senderId: input.senderId,
      text: input.text || '',
      image: input.image || null,
      fileUrl: input.fileUrl || null,
      fileName: input.fileName || null,
      messageType: input.messageType || (input.image ? 'image' : input.fileUrl ? 'file' : input.voiceUrl ? 'voice' : 'text'),
      voiceUrl: input.voiceUrl || null,
      replyToId: input.replyToId || null,
      readBy: [input.senderId],
      editedAt: null,
      deletedAt: null,
      createdAt: nowValue,
      updatedAt: nowValue,
    };

    await collections.messages.insertOne(message);
    await collections.conversations.updateOne({ id: input.conversationId }, { $set: { updatedAt: nowValue } });

    await collections.notifications.insertMany(
      conversation.participantIds
        .filter((participantId) => participantId !== input.senderId)
        .map((recipientId) => ({
          id: uuidv4(),
          userId: recipientId,
          conversationId: input.conversationId,
          messageId: message.id,
          type: 'message',
          read: false,
          createdAt: nowValue,
        }))
    );

    return publicMessage(message);
  }

  async function updateMessage(messageId, senderId, updates) {
    const message = await collections.messages.findOne({ id: messageId, deletedAt: null });
    if (!message || message.senderId !== senderId) return null;

    const patch = { updatedAt: Date.now(), editedAt: Date.now() };
    ['text', 'image', 'fileUrl', 'fileName', 'voiceUrl', 'replyToId', 'messageType'].forEach((key) => {
      if (typeof updates[key] !== 'undefined') patch[key] = updates[key];
    });

    await collections.messages.updateOne({ id: messageId }, { $set: patch });
    return collections.messages.findOne({ id: messageId });
  }

  async function deleteMessage(messageId, senderId) {
    const message = await collections.messages.findOne({ id: messageId, deletedAt: null });
    if (!message || message.senderId !== senderId) return null;
    await collections.messages.updateOne({ id: messageId }, { $set: { deletedAt: Date.now(), updatedAt: Date.now() } });
    return collections.messages.findOne({ id: messageId });
  }

  async function markConversationRead(conversationId, userId) {
    await collections.messages.updateMany(
      { conversationId, senderId: { $ne: userId }, deletedAt: null, readBy: { $ne: userId } },
      { $addToSet: { readBy: userId } }
    );
    await collections.notifications.updateMany({ conversationId, userId }, { $set: { read: true } });
  }

  async function search({ userId, query }) {
    const normalized = String(query || '').trim().toLowerCase();
    if (!normalized) return { conversations: [], messages: [] };

    const conversations = await listConversationsForUser({ userId, search: normalized, page: 1, limit: 50 });
    const messages = await collections.messages
      .find({
        deletedAt: null,
        conversationId: { $in: (await collections.conversations.find({ participantIds: userId }).project({ id: 1 }).toArray()).map((item) => item.id) },
      })
      .toArray();

    return {
      conversations,
      messages: messages.filter((message) => [message.text, message.fileName, message.messageType].filter(Boolean).join(' ').toLowerCase().includes(normalized)),
    };
  }

  async function listNotifications(userId) {
    return collections.notifications.find({ userId }).sort({ createdAt: -1 }).limit(100).toArray();
  }

  async function markNotificationsRead(userId) {
    await collections.notifications.updateMany({ userId }, { $set: { read: true } });
  }

  async function createNotification(notification) {
    const nowValue = Date.now();
    const record = {
      id: uuidv4(),
      read: false,
      createdAt: nowValue,
      ...notification,
      updatedAt: nowValue,
    };
    await collections.notifications.insertOne(record);
    return record;
  }

  return {
    kind: 'mongo',
    init,
    listUsers,
    findUserById,
    findUserByEmail,
    findUserByUsername,
    findFriendRequestById,
    findFriendRequestBetween,
    createUser,
    createFriendRequest,
    updateFriendRequestStatus,
    updateUser,
    setUserStatus,
    listConversationsForUser,
    findConversationById,
    getConversationMessages,
    createOrGetConversation,
    touchConversation,
    createMessage,
    updateMessage,
    deleteMessage,
    markConversationRead,
    search,
    listNotifications,
    markNotificationsRead,
    createNotification,
    getConversationSummary: (conversation, userId) => buildSummary(conversation, userId),
  };
}

function createStorage({ uri, dbName }) {
  if (!uri) {
    return createMemoryStore();
  }

  return createMongoStore({ uri, dbName });
}

module.exports = { createStorage };