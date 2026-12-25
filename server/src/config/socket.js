/**
 * Socket.IO Chat Server
 * Handles real-time messaging within community chat rooms
 */

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { ChatMessage, CommunityMember, User } = require('../models');

/**
 * Initialize Socket.IO on the HTTP server
 */
function initializeSocket(httpServer) {
  const defaultOrigins = [
    'http://localhost:3000',
    'https://learn-to-a.vercel.app',
  ];
  const envOrigins = (process.env.CLIENT_URL || '')
    .split(',')
    .map((o) => o.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  const allowedOrigins = [...new Set([...defaultOrigins, ...envOrigins])];

  const io = new Server(httpServer, {
    cors: {
      origin: allowedOrigins,
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // ─── Authentication Middleware ─────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Authentication required'));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findByPk(decoded.id, {
        attributes: ['id', 'name', 'avatar_url'],
      });

      if (!user) {
        return next(new Error('User not found'));
      }

      socket.user = user.toJSON();
      next();
    } catch (err) {
      next(new Error('Invalid token'));
    }
  });

  // ─── Connection Handler ───────────────────────
  io.on('connection', (socket) => {
    console.log(`🔌  [Socket] ${socket.user.name} connected (${socket.id})`);

    // ── Join a community chat room ──────────────
    socket.on('join-community', async (communityId) => {
      try {
        // Verify membership
        const membership = await CommunityMember.findOne({
          where: { community_id: communityId, user_id: socket.user.id },
        });

        if (!membership) {
          socket.emit('error', { message: 'You are not a member of this community.' });
          return;
        }

        // Join the Socket.IO room
        socket.join(`community:${communityId}`);
        socket.currentCommunity = communityId;

        // Notify others
        socket.to(`community:${communityId}`).emit('user-joined', {
          user: socket.user,
          timestamp: new Date(),
        });

        // Get count of connected users in this room
        const room = io.sockets.adapter.rooms.get(`community:${communityId}`);
        const onlineCount = room ? room.size : 0;

        io.to(`community:${communityId}`).emit('online-count', { count: onlineCount });

        console.log(`📢  [Socket] ${socket.user.name} joined community:${communityId} (${onlineCount} online)`);
      } catch (err) {
        console.error('[Socket] join-community error:', err.message);
        socket.emit('error', { message: 'Failed to join chat room.' });
      }
    });

    // ── Leave a community chat room ─────────────
    socket.on('leave-community', (communityId) => {
      socket.leave(`community:${communityId}`);
      socket.currentCommunity = null;

      socket.to(`community:${communityId}`).emit('user-left', {
        user: socket.user,
        timestamp: new Date(),
      });

      // Update online count
      const room = io.sockets.adapter.rooms.get(`community:${communityId}`);
      const onlineCount = room ? room.size : 0;
      io.to(`community:${communityId}`).emit('online-count', { count: onlineCount });
    });

    // ── Send a chat message ─────────────────────
    socket.on('send-message', async ({ communityId, message }) => {
      try {
        if (!message || !message.trim()) return;
        if (message.trim().length > 2000) {
          socket.emit('error', { message: 'Message too long (max 2000 characters).' });
          return;
        }

        // Verify membership
        const membership = await CommunityMember.findOne({
          where: { community_id: communityId, user_id: socket.user.id },
        });

        if (!membership) {
          socket.emit('error', { message: 'You are not a member of this community.' });
          return;
        }

        // Save to database
        const chatMsg = await ChatMessage.create({
          community_id: communityId,
          user_id: socket.user.id,
          message: message.trim(),
          message_type: 'text',
        });

        // Increment message count & award points
        if (membership) {
          await membership.increment('messages_count');
          await membership.increment('points', { by: 1 });
        }

        const msgPayload = {
          id: chatMsg.id,
          community_id: communityId,
          message: chatMsg.message,
          message_type: 'text',
          created_at: chatMsg.created_at,
          sender: socket.user,
        };

        // Broadcast to everyone in the room (including sender)
        io.to(`community:${communityId}`).emit('new-message', msgPayload);
      } catch (err) {
        console.error('[Socket] send-message error:', err.message);
        socket.emit('error', { message: 'Failed to send message.' });
      }
    });

    // ── Typing indicator ────────────────────────
    socket.on('typing', (communityId) => {
      socket.to(`community:${communityId}`).emit('user-typing', {
        user: socket.user,
      });
    });

    socket.on('stop-typing', (communityId) => {
      socket.to(`community:${communityId}`).emit('user-stop-typing', {
        user: socket.user,
      });
    });

    // ── Disconnect ──────────────────────────────
    socket.on('disconnect', () => {
      console.log(`🔌  [Socket] ${socket.user.name} disconnected`);

      if (socket.currentCommunity) {
        socket.to(`community:${socket.currentCommunity}`).emit('user-left', {
          user: socket.user,
          timestamp: new Date(),
        });

        const room = io.sockets.adapter.rooms.get(`community:${socket.currentCommunity}`);
        const onlineCount = room ? room.size : 0;
        io.to(`community:${socket.currentCommunity}`).emit('online-count', { count: onlineCount });
      }
    });
  });

  return io;
}

module.exports = { initializeSocket };
