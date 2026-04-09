const { Router } = require('express');
const { authenticate } = require('../middleware/auth');
const {
  createCommunity,
  getMyCommunities,
  discoverCommunities,
  getCommunityById,
  joinByInviteCode,
  joinCommunity,
  leaveCommunity,
  updateCommunity,
  deleteCommunity,
  regenerateInviteCode,
  getCommunityMaterials,
  getMembers,
  changeMemberRole,
  removeMember,
  transferOwnership,
  sendAnnouncement,
} = require('../controllers/communityController');
const {
  getPinnedMessages,
  togglePinMessage,
  getResources,
  createResource,
  deleteResource,
  togglePinResource,
  getRules,
  updateRules,
  acknowledgeRules,
  uploadChatFile,
  getPolls,
  createPoll,
  votePoll,
  closePoll,
  getMyUpcomingSessions,
  getSessions,
  createSession,
  rsvpSession,
  deleteSession,
  getLeaderboard,
  getCommunityStats,
} = require('../controllers/communityFeaturesController');
const { getMessages } = require('../controllers/chatController');
const chatUpload = require('../config/chatMulter');

const router = Router();

// All routes require authentication
router.use(authenticate);

// ─── Community CRUD ─────────────────────────
router.post('/', createCommunity);
router.get('/', getMyCommunities);
router.get('/discover', discoverCommunities);

// ─── Join by invite code ────────────────────
router.post('/join', joinByInviteCode);

// ─── My upcoming study sessions ─────────────
router.get('/sessions/upcoming', getMyUpcomingSessions);

// ─── Single community ──────────────────────
router.get('/:id', getCommunityById);
router.put('/:id', updateCommunity);
router.delete('/:id', deleteCommunity);

// ─── Membership ─────────────────────────────
router.post('/:id/join', joinCommunity);
router.post('/:id/leave', leaveCommunity);

// ─── Admin / Mod actions ────────────────────
router.post('/:id/regenerate-invite', regenerateInviteCode);
router.get('/:id/members', getMembers);
router.put('/:id/members/:userId/role', changeMemberRole);
router.delete('/:id/members/:userId', removeMember);
router.post('/:id/transfer', transferOwnership);
router.post('/:id/announce', sendAnnouncement);

// ─── Community materials ────────────────────
router.get('/:id/materials', getCommunityMaterials);

// ─── Chat messages (REST for history) ───────
router.get('/:id/messages', getMessages);

// ─── Pinned messages ────────────────────────
router.get('/:id/pinned', getPinnedMessages);
router.put('/:id/messages/:messageId/pin', togglePinMessage);

// ─── Resources / Links Board ────────────────
router.get('/:id/resources', getResources);
router.post('/:id/resources', createResource);
router.delete('/:id/resources/:resourceId', deleteResource);
router.put('/:id/resources/:resourceId/pin', togglePinResource);

// ─── Community Rules ────────────────────────
router.get('/:id/rules', getRules);
router.put('/:id/rules', updateRules);
router.post('/:id/rules/acknowledge', acknowledgeRules);

// ─── File Sharing in Chat ───────────────────
router.post('/:id/chat/upload', chatUpload.single('file'), uploadChatFile);

// ─── Polls & Voting ────────────────────────
router.get('/:id/polls', getPolls);
router.post('/:id/polls', createPoll);
router.post('/:id/polls/:pollId/vote', votePoll);
router.put('/:id/polls/:pollId/close', closePoll);

// ─── Study Sessions ────────────────────────
router.get('/:id/sessions', getSessions);
router.post('/:id/sessions', createSession);
router.post('/:id/sessions/:sessionId/rsvp', rsvpSession);
router.delete('/:id/sessions/:sessionId', deleteSession);

// ─── Leaderboard & Stats ───────────────────
router.get('/:id/leaderboard', getLeaderboard);
router.get('/:id/stats', getCommunityStats);

module.exports = router;
