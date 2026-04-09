const { sequelize } = require('../config/database');
const User = require('./User');
const StudyMaterial = require('./StudyMaterial');
const Flashcard = require('./Flashcard');
const Transaction = require('./Transaction');
const Community = require('./Community');
const CommunityMember = require('./CommunityMember');
const LiveSession = require('./LiveSession');
const ChatMessage = require('./ChatMessage');
const CommunityResource = require('./CommunityResource');
const CommunityPoll = require('./CommunityPoll');
const PollOption = require('./PollOption');
const PollVote = require('./PollVote');
const StudySession = require('./StudySession');
const SessionAttendee = require('./SessionAttendee');

// ─────────────────────────────────────────────
//  User <-> StudyMaterial  (One-to-Many)
// ─────────────────────────────────────────────
User.hasMany(StudyMaterial, { foreignKey: 'user_id', as: 'materials' });
StudyMaterial.belongsTo(User, { foreignKey: 'user_id', as: 'author' });

// ─────────────────────────────────────────────
//  StudyMaterial <-> Flashcard  (One-to-Many)
// ─────────────────────────────────────────────
StudyMaterial.hasMany(Flashcard, { foreignKey: 'material_id', as: 'flashcards' });
Flashcard.belongsTo(StudyMaterial, { foreignKey: 'material_id', as: 'material' });

// ─────────────────────────────────────────────
//  Transactions
// ─────────────────────────────────────────────
User.hasMany(Transaction, { foreignKey: 'buyer_id', as: 'purchases' });
User.hasMany(Transaction, { foreignKey: 'seller_id', as: 'sales' });
Transaction.belongsTo(User, { foreignKey: 'buyer_id', as: 'buyer' });
Transaction.belongsTo(User, { foreignKey: 'seller_id', as: 'seller' });
StudyMaterial.hasMany(Transaction, { foreignKey: 'material_id', as: 'transactions' });
Transaction.belongsTo(StudyMaterial, { foreignKey: 'material_id', as: 'material' });

// ─────────────────────────────────────────────
//  User <-> Community  (Creator)
// ─────────────────────────────────────────────
User.hasMany(Community, { foreignKey: 'creator_id', as: 'created_communities' });
Community.belongsTo(User, { foreignKey: 'creator_id', as: 'creator' });

// ─────────────────────────────────────────────
//  Community <-> User  (Many-to-Many via CommunityMember)
// ─────────────────────────────────────────────
Community.hasMany(CommunityMember, { foreignKey: 'community_id', as: 'memberships' });
CommunityMember.belongsTo(Community, { foreignKey: 'community_id', as: 'community' });

User.hasMany(CommunityMember, { foreignKey: 'user_id', as: 'community_memberships' });
CommunityMember.belongsTo(User, { foreignKey: 'user_id', as: 'user' });

// ─────────────────────────────────────────────
//  Community <-> LiveSession  (One-to-Many)
// ─────────────────────────────────────────────
Community.hasMany(LiveSession, { foreignKey: 'community_id', as: 'live_sessions' });
LiveSession.belongsTo(Community, { foreignKey: 'community_id', as: 'community' });

User.hasMany(LiveSession, { foreignKey: 'host_id', as: 'hosted_sessions' });
LiveSession.belongsTo(User, { foreignKey: 'host_id', as: 'host' });

// ─────────────────────────────────────────────
//  Community <-> ChatMessage  (One-to-Many)
// ─────────────────────────────────────────────
Community.hasMany(ChatMessage, { foreignKey: 'community_id', as: 'messages' });
ChatMessage.belongsTo(Community, { foreignKey: 'community_id', as: 'community' });

User.hasMany(ChatMessage, { foreignKey: 'user_id', as: 'chat_messages' });
ChatMessage.belongsTo(User, { foreignKey: 'user_id', as: 'sender' });

// ─────────────────────────────────────────────
//  Community <-> CommunityResource  (One-to-Many)
// ─────────────────────────────────────────────
Community.hasMany(CommunityResource, { foreignKey: 'community_id', as: 'resources' });
CommunityResource.belongsTo(Community, { foreignKey: 'community_id', as: 'community' });

User.hasMany(CommunityResource, { foreignKey: 'user_id', as: 'shared_resources' });
CommunityResource.belongsTo(User, { foreignKey: 'user_id', as: 'author' });

// ─────────────────────────────────────────────
//  Community <-> CommunityPoll  (One-to-Many)
// ─────────────────────────────────────────────
Community.hasMany(CommunityPoll, { foreignKey: 'community_id', as: 'polls' });
CommunityPoll.belongsTo(Community, { foreignKey: 'community_id', as: 'community' });

User.hasMany(CommunityPoll, { foreignKey: 'created_by', as: 'created_polls' });
CommunityPoll.belongsTo(User, { foreignKey: 'created_by', as: 'creator' });

// Poll <-> PollOption <-> PollVote
CommunityPoll.hasMany(PollOption, { foreignKey: 'poll_id', as: 'options' });
PollOption.belongsTo(CommunityPoll, { foreignKey: 'poll_id', as: 'poll' });

PollOption.hasMany(PollVote, { foreignKey: 'option_id', as: 'votes' });
PollVote.belongsTo(PollOption, { foreignKey: 'option_id', as: 'option' });

CommunityPoll.hasMany(PollVote, { foreignKey: 'poll_id', as: 'all_votes' });
PollVote.belongsTo(CommunityPoll, { foreignKey: 'poll_id', as: 'poll' });

User.hasMany(PollVote, { foreignKey: 'user_id', as: 'poll_votes' });
PollVote.belongsTo(User, { foreignKey: 'user_id', as: 'voter' });

// ─────────────────────────────────────────────
//  Community <-> StudySession  (One-to-Many)
// ─────────────────────────────────────────────
Community.hasMany(StudySession, { foreignKey: 'community_id', as: 'study_sessions' });
StudySession.belongsTo(Community, { foreignKey: 'community_id', as: 'community' });

User.hasMany(StudySession, { foreignKey: 'created_by', as: 'created_sessions' });
StudySession.belongsTo(User, { foreignKey: 'created_by', as: 'organizer' });

StudySession.hasMany(SessionAttendee, { foreignKey: 'session_id', as: 'attendees' });
SessionAttendee.belongsTo(StudySession, { foreignKey: 'session_id', as: 'session' });

User.hasMany(SessionAttendee, { foreignKey: 'user_id', as: 'session_rsvps' });
SessionAttendee.belongsTo(User, { foreignKey: 'user_id', as: 'attendee' });

// ─────────────────────────────────────────────

module.exports = {
  sequelize,
  User,
  StudyMaterial,
  Flashcard,
  Transaction,
  Community,
  CommunityMember,
  LiveSession,
  ChatMessage,
  CommunityResource,
  CommunityPoll,
  PollOption,
  PollVote,
  StudySession,
  SessionAttendee,
};
