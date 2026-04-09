import { useState, useEffect, useRef, useCallback } from 'react';
import {
  Send, ArrowLeft, Users, Loader2, Wifi, WifiOff,
  Pin, PinOff, Paperclip, FileText, Image, X, Download, ChevronUp
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { getSocket, disconnectSocket } from '../services/socket';
import api from '../services/api';
import useAuthStore from '../store/authStore';

const CommunityChat = ({ community, onBack }) => {
  const { user, token } = useAuthStore();
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const [typingUsers, setTypingUsers] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [pinnedMessages, setPinnedMessages] = useState([]);
  const [showPinned, setShowPinned] = useState(false);
  const [uploading, setUploading] = useState(false);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const socketRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const fileInputRef = useRef(null);

  const isAdminOrMod = community.myRole === 'admin' || community.myRole === 'moderator';

  const scrollToBottom = useCallback((behavior = 'smooth') => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior });
    }, 100);
  }, []);

  // Fetch message history
  const fetchMessages = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/communities/${community.id}/messages`);
      if (data.success) {
        setMessages(data.messages);
        setHasMore(data.hasMore);
        scrollToBottom('auto');
      }
    } catch (err) {
      console.error('Failed to fetch messages:', err);
    } finally {
      setLoading(false);
    }
  }, [community.id, scrollToBottom]);

  // Load older messages
  const loadMoreMessages = async () => {
    if (!hasMore || loadingMore || messages.length === 0) return;
    setLoadingMore(true);
    try {
      const oldest = messages[0];
      const { data } = await api.get(`/communities/${community.id}/messages?before=${oldest.created_at}`);
      if (data.success) {
        setMessages(prev => [...data.messages, ...prev]);
        setHasMore(data.hasMore);
      }
    } catch (err) {
      console.error('Failed to load more messages:', err);
    } finally {
      setLoadingMore(false);
    }
  };

  // Fetch pinned messages
  const fetchPinnedMessages = useCallback(async () => {
    try {
      const { data } = await api.get(`/communities/${community.id}/pinned`);
      if (data.success) setPinnedMessages(data.data);
    } catch { /* silent */ }
  }, [community.id]);

  // Pin / unpin a message
  const togglePin = async (messageId) => {
    try {
      const { data } = await api.put(`/communities/${community.id}/messages/${messageId}/pin`);
      if (data.success) {
        setMessages(prev => prev.map(m =>
          m.id === messageId ? { ...m, is_pinned: data.data.is_pinned } : m
        ));
        fetchPinnedMessages();
      }
    } catch { /* silent */ }
  };

  // File upload handler
  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      alert('File too large (max 10 MB)');
      return;
    }
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('message', file.name);
      await api.post(`/communities/${community.id}/chat/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      // The message will arrive via socket 'new-message' event
    } catch (err) {
      console.error('Upload failed:', err);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const isImageFile = (fileName) => {
    if (!fileName) return false;
    return /\.(jpg|jpeg|png|gif|webp)$/i.test(fileName);
  };

  // Initialize socket connection
  useEffect(() => {
    const socket = getSocket(token);
    socketRef.current = socket;

    socket.on('connect', () => {
      setConnected(true);
      socket.emit('join-community', community.id);
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    // If already connected, join immediately
    if (socket.connected) {
      setConnected(true);
      socket.emit('join-community', community.id);
    }

    // Listen for new messages
    socket.on('new-message', (msg) => {
      setMessages(prev => {
        // Avoid duplicates
        if (prev.find(m => m.id === msg.id)) return prev;
        return [...prev, msg];
      });
      scrollToBottom();
    });

    // Online count
    socket.on('online-count', ({ count }) => {
      setOnlineCount(count);
    });

    // Typing indicators
    socket.on('user-typing', ({ user: typingUser }) => {
      setTypingUsers(prev => {
        if (prev.find(u => u.id === typingUser.id)) return prev;
        return [...prev, typingUser];
      });
    });

    socket.on('user-stop-typing', ({ user: typingUser }) => {
      setTypingUsers(prev => prev.filter(u => u.id !== typingUser.id));
    });

    // User join/leave
    socket.on('user-joined', ({ user: joinedUser }) => {
      setMessages(prev => [...prev, {
        id: `system-join-${Date.now()}`,
        message: `${joinedUser.name} joined the chat`,
        message_type: 'system',
        created_at: new Date().toISOString(),
      }]);
    });

    socket.on('user-left', ({ user: leftUser }) => {
      setMessages(prev => [...prev, {
        id: `system-leave-${Date.now()}`,
        message: `${leftUser.name} left the chat`,
        message_type: 'system',
        created_at: new Date().toISOString(),
      }]);
    });

    socket.on('error', ({ message }) => {
      console.error('Socket error:', message);
    });

    // Listen for pin updates
    socket.on('message-pinned', ({ messageId, is_pinned }) => {
      setMessages(prev => prev.map(m =>
        m.id === messageId ? { ...m, is_pinned } : m
      ));
      fetchPinnedMessages();
    });

    // Fetch initial messages + pinned
    fetchMessages();
    fetchPinnedMessages();

    return () => {
      socket.emit('leave-community', community.id);
      socket.off('new-message');
      socket.off('online-count');
      socket.off('user-typing');
      socket.off('user-stop-typing');
      socket.off('user-joined');
      socket.off('user-left');
      socket.off('error');
      socket.off('connect');
      socket.off('disconnect');
      socket.off('message-pinned');
    };
  }, [community.id, token, fetchMessages, scrollToBottom, fetchPinnedMessages]);

  const handleSend = () => {
    if (!newMessage.trim() || !socketRef.current) return;

    setSending(true);
    socketRef.current.emit('send-message', {
      communityId: community.id,
      message: newMessage.trim(),
    });
    setNewMessage('');
    setSending(false);

    // Stop typing indicator
    socketRef.current.emit('stop-typing', community.id);
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleTyping = (e) => {
    setNewMessage(e.target.value);

    if (!socketRef.current) return;

    // Emit typing event
    socketRef.current.emit('typing', community.id);

    // Clear previous timeout
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => {
      socketRef.current?.emit('stop-typing', community.id);
    }, 2000);
  };

  const formatTime = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (d.toDateString() === today.toDateString()) return 'Today';
    if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
    return d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Group messages by date
  const getDateLabel = (msg, index) => {
    if (index === 0) return formatDate(msg.created_at);
    const prevDate = new Date(messages[index - 1].created_at).toDateString();
    const currDate = new Date(msg.created_at).toDateString();
    return prevDate !== currDate ? formatDate(msg.created_at) : null;
  };

  return (
    <div className="flex flex-col h-[75vh] max-h-[75vh]">
      {/* Chat Header */}
      <div className="flex items-center justify-between p-4 border-b border-white/10">
        <div className="flex items-center gap-3">
          <button
            onClick={onBack}
            className="text-dark-400 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-emerald-400 flex items-center justify-center text-white font-bold">
            {community.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm">{community.name}</h3>
            <div className="flex items-center gap-2 text-xs">
              <span className={`flex items-center gap-1 ${connected ? 'text-green-400' : 'text-red-400'}`}>
                {connected ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
                {connected ? 'Connected' : 'Reconnecting...'}
              </span>
              {onlineCount > 0 && (
                <span className="text-dark-400 flex items-center gap-1">
                  <Users className="w-3 h-3" /> {onlineCount} online
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Pinned Messages Banner */}
      {pinnedMessages.length > 0 && (
        <div className="border-b border-white/10">
          <button
            onClick={() => setShowPinned(!showPinned)}
            className="w-full flex items-center justify-between px-4 py-2 text-xs text-yellow-400 hover:bg-white/[0.02] transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <Pin className="w-3.5 h-3.5" />
              {pinnedMessages.length} pinned message{pinnedMessages.length !== 1 ? 's' : ''}
            </span>
            <ChevronUp className={`w-3.5 h-3.5 transition-transform ${showPinned ? '' : 'rotate-180'}`} />
          </button>
          <AnimatePresence>
            {showPinned && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="overflow-hidden"
              >
                <div className="px-4 pb-2 space-y-1.5 max-h-40 overflow-y-auto">
                  {pinnedMessages.map((pm) => (
                    <div key={pm.id} className="bg-yellow-500/5 border border-yellow-500/10 rounded-lg px-3 py-2 flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <span className="text-dark-400 text-[10px]">{pm.sender?.name}</span>
                        <p className="text-dark-200 text-xs truncate">{pm.message}</p>
                      </div>
                      {isAdminOrMod && (
                        <button onClick={() => togglePin(pm.id)} className="text-dark-500 hover:text-yellow-400 flex-shrink-0 p-0.5">
                          <PinOff className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {/* Messages Area */}
      <div
        ref={messagesContainerRef}
        className="flex-1 overflow-y-auto p-4 space-y-1 scrollbar-thin"
      >
        {/* Load More */}
        {hasMore && (
          <div className="text-center py-2">
            <button
              onClick={loadMoreMessages}
              disabled={loadingMore}
              className="text-primary-400 hover:text-primary-300 text-xs font-medium"
            >
              {loadingMore ? (
                <Loader2 className="w-4 h-4 animate-spin mx-auto" />
              ) : (
                'Load older messages'
              )}
            </button>
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
          </div>
        ) : messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-center">
            <div>
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500/20 to-accent-500/20 flex items-center justify-center mx-auto mb-3">
                <Send className="w-7 h-7 text-primary-400" />
              </div>
              <p className="text-dark-400 text-sm">No messages yet.</p>
              <p className="text-dark-500 text-xs mt-1">Start the conversation!</p>
            </div>
          </div>
        ) : (
          messages.map((msg, index) => {
            const dateLabel = getDateLabel(msg, index);
            const isMe = msg.sender?.id === user?.id;

            return (
              <div key={msg.id}>
                {/* Date separator */}
                {dateLabel && (
                  <div className="flex items-center justify-center my-4">
                    <div className="bg-white/5 text-dark-400 text-xs px-3 py-1 rounded-full">
                      {dateLabel}
                    </div>
                  </div>
                )}

                {/* System message */}
                {msg.message_type === 'system' ? (
                  <div className="text-center my-2">
                    <span className="text-dark-500 text-xs italic">{msg.message}</span>
                  </div>
                ) : (
                  /* User message */
                  <motion.div
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex items-end gap-2 mb-2 group ${isMe ? 'flex-row-reverse' : ''}`}
                  >
                    {/* Avatar */}
                    {!isMe && (
                      <div className="w-7 h-7 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                        {msg.sender?.name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                    )}

                    <div className={`max-w-[70%] ${isMe ? 'items-end' : 'items-start'}`}>
                      {/* Sender name (for others) */}
                      {!isMe && (
                        <p className="text-dark-400 text-xs mb-0.5 ml-1">{msg.sender?.name || 'Unknown'}</p>
                      )}

                      {/* Pinned indicator */}
                      {msg.is_pinned && (
                        <div className="flex items-center gap-1 text-yellow-400 text-[10px] mb-0.5 ml-1">
                          <Pin className="w-2.5 h-2.5" /> Pinned
                        </div>
                      )}

                      {/* File attachment */}
                      {msg.message_type === 'file' && msg.file_url && (
                        <div className={`mb-1 rounded-2xl overflow-hidden border ${isMe ? 'border-primary-500/30 bg-primary-500/10' : 'border-white/10 bg-white/[0.04]'}`}>
                          {isImageFile(msg.file_name) ? (
                            <img
                              src={`${api.defaults.baseURL?.replace('/api', '')}${msg.file_url}`}
                              alt={msg.file_name}
                              className="max-w-full max-h-60 rounded-xl object-cover"
                              loading="lazy"
                            />
                          ) : (
                            <div className="flex items-center gap-2 px-3 py-2">
                              <FileText className="w-5 h-5 text-primary-400 flex-shrink-0" />
                              <div className="min-w-0 flex-1">
                                <p className="text-white text-xs font-medium truncate">{msg.file_name}</p>
                                <p className="text-dark-500 text-[10px]">{formatFileSize(msg.file_size)}</p>
                              </div>
                              <a
                                href={`${api.defaults.baseURL?.replace('/api', '')}${msg.file_url}`}
                                download={msg.file_name}
                                target="_blank"
                                rel="noreferrer"
                                className="text-primary-400 hover:text-primary-300 p-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Download className="w-4 h-4" />
                              </a>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Message bubble */}
                      {(msg.message_type !== 'file' || (msg.message && msg.message !== msg.file_name)) && (
                        <div
                          className={`px-3.5 py-2 rounded-2xl text-sm break-words ${
                            isMe
                              ? 'bg-primary-500 text-white rounded-br-md'
                              : 'bg-white/[0.06] text-dark-200 border border-white/5 rounded-bl-md'
                          }`}
                        >
                          {msg.message}
                        </div>
                      )}

                      {/* Timestamp */}
                      <p className={`text-dark-500 text-[10px] mt-0.5 ${isMe ? 'text-right mr-1' : 'ml-1'}`}>
                        {formatTime(msg.created_at)}
                      </p>
                    </div>

                    {/* Pin button (visible on hover for admins/mods) */}
                    {isAdminOrMod && msg.message_type !== 'system' && (
                      <button
                        onClick={() => togglePin(msg.id)}
                        className="opacity-0 group-hover:opacity-100 text-dark-500 hover:text-yellow-400 p-1 rounded transition-all"
                        title={msg.is_pinned ? 'Unpin' : 'Pin'}
                      >
                        {msg.is_pinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                      </button>
                    )}
                  </motion.div>
                )}
              </div>
            );
          })
        )}

        {/* Typing indicator */}
        <AnimatePresence>
          {typingUsers.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              className="flex items-center gap-2 text-dark-400 text-xs py-1"
            >
              <div className="flex gap-0.5">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '0ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '150ms' }} />
                <span className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-bounce" style={{ animationDelay: '300ms' }} />
              </div>
              {typingUsers.map(u => u.name).join(', ')} {typingUsers.length === 1 ? 'is' : 'are'} typing...
            </motion.div>
          )}
        </AnimatePresence>

        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-white/10">
        <div className="flex items-center gap-2">
          {/* File upload button */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,.pdf,.doc,.docx,.txt"
            onChange={handleFileUpload}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={!connected || uploading}
            className="text-dark-400 hover:text-primary-400 disabled:opacity-30 p-2.5 rounded-xl hover:bg-white/5 transition-colors flex-shrink-0"
            title="Attach file"
          >
            {uploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Paperclip className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={newMessage}
            onChange={handleTyping}
            onKeyDown={handleKeyDown}
            placeholder="Type a message..."
            className="flex-1 bg-white/[0.04] border border-white/10 rounded-xl px-4 py-3 text-white text-sm placeholder-dark-500 focus:outline-none focus:border-primary-500/50 transition-colors"
            maxLength={2000}
            disabled={!connected}
          />
          <button
            onClick={handleSend}
            disabled={!newMessage.trim() || !connected || sending}
            className="bg-primary-500 hover:bg-primary-600 disabled:opacity-30 disabled:cursor-not-allowed text-white p-3 rounded-xl transition-colors"
          >
            <Send className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

export default CommunityChat;
