/**
 * Community Features Controller
 * Handles: pinned messages, resources, rules, polls, study sessions, leaderboard
 */

const { Op } = require('sequelize');
const {
  Community, CommunityMember, ChatMessage, CommunityResource,
  CommunityPoll, PollOption, PollVote, StudySession, SessionAttendee, User,
} = require('../models');
const { sequelize } = require('../config/database');

// ═══════════════════════════════════════════════════
//  PINNED MESSAGES
// ═══════════════════════════════════════════════════

/** GET /api/communities/:id/pinned */
const getPinnedMessages = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const messages = await ChatMessage.findAll({
      where: { community_id: communityId, is_pinned: true },
      include: [{ model: User, as: 'sender', attributes: ['id', 'name', 'avatar_url'] }],
      order: [['created_at', 'DESC']],
      limit: 50,
    });
    res.json({ success: true, data: messages });
  } catch (error) { next(error); }
};

/** PUT /api/communities/:id/messages/:messageId/pin */
const togglePinMessage = async (req, res, next) => {
  try {
    const { id: communityId, messageId } = req.params;

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id, role: ['admin', 'moderator'] },
    });
    if (!membership) {
      return res.status(403).json({ success: false, message: 'Only admins and moderators can pin messages.' });
    }

    const message = await ChatMessage.findOne({
      where: { id: messageId, community_id: communityId },
    });
    if (!message) {
      return res.status(404).json({ success: false, message: 'Message not found.' });
    }

    const newPinned = !message.is_pinned;
    message.is_pinned = newPinned;
    message.pinned_by = newPinned ? req.user.id : null;
    await message.save();

    // Broadcast pin event via Socket.IO
    const io = req.app.get('io');
    if (io) {
      io.to(`community:${communityId}`).emit('message-pinned', {
        messageId,
        is_pinned: newPinned,
        pinned_by: req.user.id,
      });
    }

    res.json({ success: true, message: newPinned ? 'Message pinned.' : 'Message unpinned.', data: { is_pinned: newPinned } });
  } catch (error) { next(error); }
};

// ═══════════════════════════════════════════════════
//  RESOURCES / LINKS BOARD
// ═══════════════════════════════════════════════════

/** GET /api/communities/:id/resources */
const getResources = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const resources = await CommunityResource.findAll({
      where: { community_id: communityId },
      include: [{ model: User, as: 'author', attributes: ['id', 'name', 'avatar_url'] }],
      order: [['is_pinned', 'DESC'], ['created_at', 'DESC']],
    });
    res.json({ success: true, data: resources });
  } catch (error) { next(error); }
};

/** POST /api/communities/:id/resources */
const createResource = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const { title, url, description, resource_type } = req.body;

    if (!title?.trim()) {
      return res.status(400).json({ success: false, message: 'Title is required.' });
    }

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });
    if (!membership) {
      return res.status(403).json({ success: false, message: 'You must be a member.' });
    }

    const resource = await CommunityResource.create({
      community_id: communityId,
      user_id: req.user.id,
      title: title.trim(),
      url: url?.trim() || null,
      description: description?.trim() || null,
      resource_type: resource_type || 'link',
    });

    // Award points
    await membership.increment('points', { by: 5 });

    const full = await CommunityResource.findByPk(resource.id, {
      include: [{ model: User, as: 'author', attributes: ['id', 'name', 'avatar_url'] }],
    });

    res.status(201).json({ success: true, data: full });
  } catch (error) { next(error); }
};

/** DELETE /api/communities/:id/resources/:resourceId */
const deleteResource = async (req, res, next) => {
  try {
    const { id: communityId, resourceId } = req.params;

    const resource = await CommunityResource.findOne({
      where: { id: resourceId, community_id: communityId },
    });
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });

    // Allow delete if author or admin/mod
    if (resource.user_id !== req.user.id && (!membership || membership.role === 'member')) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    await resource.destroy();
    res.json({ success: true, message: 'Resource deleted.' });
  } catch (error) { next(error); }
};

/** PUT /api/communities/:id/resources/:resourceId/pin */
const togglePinResource = async (req, res, next) => {
  try {
    const { id: communityId, resourceId } = req.params;

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id, role: ['admin', 'moderator'] },
    });
    if (!membership) {
      return res.status(403).json({ success: false, message: 'Only admins/moderators can pin resources.' });
    }

    const resource = await CommunityResource.findOne({
      where: { id: resourceId, community_id: communityId },
    });
    if (!resource) {
      return res.status(404).json({ success: false, message: 'Resource not found.' });
    }

    resource.is_pinned = !resource.is_pinned;
    await resource.save();

    res.json({ success: true, data: { is_pinned: resource.is_pinned } });
  } catch (error) { next(error); }
};

// ═══════════════════════════════════════════════════
//  COMMUNITY RULES
// ═══════════════════════════════════════════════════

/** GET /api/communities/:id/rules */
const getRules = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const community = await Community.findByPk(communityId, { attributes: ['id', 'rules'] });
    if (!community) return res.status(404).json({ success: false, message: 'Community not found.' });

    // Check if the current user has seen the rules
    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
      attributes: ['has_seen_rules'],
    });

    res.json({
      success: true,
      data: { rules: community.rules, has_seen_rules: membership?.has_seen_rules ?? true },
    });
  } catch (error) { next(error); }
};

/** PUT /api/communities/:id/rules */
const updateRules = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const { rules } = req.body;

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id, role: 'admin' },
    });
    if (!membership) {
      return res.status(403).json({ success: false, message: 'Only admins can update rules.' });
    }

    await Community.update({ rules: rules?.trim() || null }, { where: { id: communityId } });

    // Reset has_seen_rules for all members so they see the updated rules
    await CommunityMember.update(
      { has_seen_rules: false },
      { where: { community_id: communityId, user_id: { [Op.ne]: req.user.id } } }
    );

    res.json({ success: true, message: 'Rules updated.' });
  } catch (error) { next(error); }
};

/** POST /api/communities/:id/rules/acknowledge */
const acknowledgeRules = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    await CommunityMember.update(
      { has_seen_rules: true },
      { where: { community_id: communityId, user_id: req.user.id } }
    );
    res.json({ success: true });
  } catch (error) { next(error); }
};

// ═══════════════════════════════════════════════════
//  FILE UPLOAD IN CHAT
// ═══════════════════════════════════════════════════

/** POST /api/communities/:id/chat/upload */
const uploadChatFile = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });
    if (!membership) {
      return res.status(403).json({ success: false, message: 'You must be a member.' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file provided.' });
    }

    const fileUrl = `/uploads/${req.file.filename}`;
    const chatMsg = await ChatMessage.create({
      community_id: communityId,
      user_id: req.user.id,
      message: req.body.message?.trim() || req.file.originalname,
      message_type: 'file',
      file_url: fileUrl,
      file_name: req.file.originalname,
      file_size: req.file.size,
    });

    // Increment message count & points
    await membership.increment('messages_count');
    await membership.increment('points', { by: 2 });

    const user = await User.findByPk(req.user.id, { attributes: ['id', 'name', 'avatar_url'] });

    const msgPayload = {
      id: chatMsg.id,
      community_id: communityId,
      message: chatMsg.message,
      message_type: 'file',
      file_url: chatMsg.file_url,
      file_name: chatMsg.file_name,
      file_size: chatMsg.file_size,
      created_at: chatMsg.created_at,
      sender: user?.toJSON(),
    };

    const io = req.app.get('io');
    if (io) {
      io.to(`community:${communityId}`).emit('new-message', msgPayload);
    }

    res.status(201).json({ success: true, data: msgPayload });
  } catch (error) { next(error); }
};

// ═══════════════════════════════════════════════════
//  POLLS & VOTING
// ═══════════════════════════════════════════════════

/** GET /api/communities/:id/polls */
const getPolls = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;

    const polls = await CommunityPoll.findAll({
      where: { community_id: communityId },
      include: [
        { model: User, as: 'creator', attributes: ['id', 'name', 'avatar_url'] },
        { model: PollOption, as: 'options', include: [
          { model: PollVote, as: 'votes', attributes: ['user_id'] },
        ]},
      ],
      order: [['created_at', 'DESC']],
    });

    // Transform: add user's votes & percentages
    const result = polls.map(p => {
      const poll = p.toJSON();
      poll.options = poll.options.map(opt => ({
        ...opt,
        voted: opt.votes?.some(v => v.user_id === req.user.id) || false,
        votes: undefined, // Remove raw votes array
      }));
      return poll;
    });

    res.json({ success: true, data: result });
  } catch (error) { next(error); }
};

/** POST /api/communities/:id/polls */
const createPoll = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const { question, options, is_multiple_choice, ends_at } = req.body;

    if (!question?.trim()) {
      return res.status(400).json({ success: false, message: 'Question is required.' });
    }
    if (!options || !Array.isArray(options) || options.length < 2) {
      return res.status(400).json({ success: false, message: 'At least 2 options required.' });
    }

    // Only admins/mods can create polls
    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id, role: ['admin', 'moderator'] },
    });
    if (!membership) {
      return res.status(403).json({ success: false, message: 'Only admins and moderators can create polls.' });
    }

    const poll = await CommunityPoll.create({
      community_id: communityId,
      created_by: req.user.id,
      question: question.trim(),
      is_multiple_choice: !!is_multiple_choice,
      ends_at: ends_at || null,
    });

    for (const opt of options) {
      if (opt?.trim()) {
        await PollOption.create({ poll_id: poll.id, text: opt.trim() });
      }
    }

    // Broadcast to chat
    const io = req.app.get('io');
    if (io) {
      io.to(`community:${communityId}`).emit('new-poll', { pollId: poll.id });
    }

    res.status(201).json({ success: true, message: 'Poll created.', data: { id: poll.id } });
  } catch (error) { next(error); }
};

/** POST /api/communities/:id/polls/:pollId/vote */
const votePoll = async (req, res, next) => {
  try {
    const { id: communityId, pollId } = req.params;
    const { optionId } = req.body;

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });
    if (!membership) return res.status(403).json({ success: false, message: 'You must be a member.' });

    const poll = await CommunityPoll.findOne({ where: { id: pollId, community_id: communityId } });
    if (!poll) return res.status(404).json({ success: false, message: 'Poll not found.' });
    if (!poll.is_active) return res.status(400).json({ success: false, message: 'Poll is closed.' });
    if (poll.ends_at && new Date(poll.ends_at) < new Date()) {
      poll.is_active = false;
      await poll.save();
      return res.status(400).json({ success: false, message: 'Poll has ended.' });
    }

    const option = await PollOption.findOne({ where: { id: optionId, poll_id: pollId } });
    if (!option) return res.status(404).json({ success: false, message: 'Option not found.' });

    // Check existing vote
    const existingVote = await PollVote.findOne({
      where: { poll_id: pollId, user_id: req.user.id, option_id: optionId },
    });

    if (existingVote) {
      // Toggle off - unvote
      await existingVote.destroy();
      await option.decrement('vote_count');
      await poll.decrement('total_votes');
    } else {
      // If single choice, remove previous vote first
      if (!poll.is_multiple_choice) {
        const prevVote = await PollVote.findOne({
          where: { poll_id: pollId, user_id: req.user.id },
        });
        if (prevVote) {
          const prevOption = await PollOption.findByPk(prevVote.option_id);
          await prevVote.destroy();
          if (prevOption) await prevOption.decrement('vote_count');
          await poll.decrement('total_votes');
        }
      }

      await PollVote.create({ poll_id: pollId, option_id: optionId, user_id: req.user.id });
      await option.increment('vote_count');
      await poll.increment('total_votes');
    }

    // Award points for first vote
    await membership.increment('points', { by: 1 });

    // Broadcast updated poll
    const io = req.app.get('io');
    if (io) {
      io.to(`community:${communityId}`).emit('poll-updated', { pollId });
    }

    res.json({ success: true, message: existingVote ? 'Vote removed.' : 'Vote recorded.' });
  } catch (error) { next(error); }
};

/** PUT /api/communities/:id/polls/:pollId/close */
const closePoll = async (req, res, next) => {
  try {
    const { id: communityId, pollId } = req.params;

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id, role: ['admin', 'moderator'] },
    });
    if (!membership) return res.status(403).json({ success: false, message: 'Only admins/mods can close polls.' });

    const poll = await CommunityPoll.findOne({ where: { id: pollId, community_id: communityId } });
    if (!poll) return res.status(404).json({ success: false, message: 'Poll not found.' });

    poll.is_active = !poll.is_active;
    await poll.save();

    res.json({ success: true, message: poll.is_active ? 'Poll reopened.' : 'Poll closed.' });
  } catch (error) { next(error); }
};

// ═══════════════════════════════════════════════════
//  STUDY SESSION SCHEDULING
// ═══════════════════════════════════════════════════

/** GET /api/communities/sessions/upcoming */
const getMyUpcomingSessions = async (req, res, next) => {
  try {
    const memberships = await CommunityMember.findAll({
      where: { user_id: req.user.id },
      attributes: ['community_id'],
    });

    const communityIds = memberships.map((m) => m.community_id);
    if (communityIds.length === 0) {
      return res.json({ success: true, data: [] });
    }

    const now = new Date();
    const windowStart = new Date(now.getTime() - (24 * 60 * 60 * 1000));
    const sessions = await StudySession.findAll({
      where: {
        community_id: { [Op.in]: communityIds },
        status: { [Op.in]: ['upcoming', 'in_progress'] },
        scheduled_at: { [Op.gte]: windowStart },
      },
      include: [
        { model: Community, as: 'community', attributes: ['id', 'name'] },
        { model: User, as: 'organizer', attributes: ['id', 'name', 'avatar_url'] },
        {
          model: SessionAttendee,
          as: 'attendees',
          include: [{ model: User, as: 'attendee', attributes: ['id', 'name', 'avatar_url'] }],
        },
      ],
      order: [['scheduled_at', 'ASC']],
      limit: 100,
    });

    const result = sessions.map((s) => {
      const sess = s.toJSON();
      const myRsvp = sess.attendees?.find((a) => a.user_id === req.user.id);
      const startAt = new Date(sess.scheduled_at);
      const durationMinutes = Number(sess.duration_minutes || 60);
      const endsAt = new Date(startAt.getTime() + (durationMinutes * 60 * 1000));
      const isLive = now >= startAt && now < endsAt;
      const hasEnded = now >= endsAt;

      if (hasEnded) {
        return null;
      }

      return {
        ...sess,
        status: isLive ? 'in_progress' : 'upcoming',
        is_live: isLive,
        starts_in_minutes: isLive ? 0 : Math.max(Math.ceil((startAt - now) / 60000), 0),
        my_rsvp: myRsvp?.status || null,
      };
    }).filter(Boolean)
      .sort((a, b) => {
        if (a.is_live && !b.is_live) return -1;
        if (!a.is_live && b.is_live) return 1;
        return new Date(a.scheduled_at) - new Date(b.scheduled_at);
      });

    res.json({ success: true, data: result });
  } catch (error) { next(error); }
};

/** GET /api/communities/:id/sessions */
const getSessions = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const sessions = await StudySession.findAll({
      where: { community_id: communityId },
      include: [
        { model: User, as: 'organizer', attributes: ['id', 'name', 'avatar_url'] },
        { model: SessionAttendee, as: 'attendees', include: [
          { model: User, as: 'attendee', attributes: ['id', 'name', 'avatar_url'] },
        ]},
      ],
      order: [['scheduled_at', 'ASC']],
    });

    // Mark user's RSVP status
    const result = sessions.map(s => {
      const sess = s.toJSON();
      const myRsvp = sess.attendees?.find(a => a.user_id === req.user.id);
      sess.my_rsvp = myRsvp?.status || null;
      return sess;
    });

    res.json({ success: true, data: result });
  } catch (error) { next(error); }
};

/** POST /api/communities/:id/sessions */
const createSession = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const { title, description, scheduled_at, duration_minutes, max_participants } = req.body;

    if (!title?.trim()) return res.status(400).json({ success: false, message: 'Title is required.' });
    if (!scheduled_at) return res.status(400).json({ success: false, message: 'Schedule date/time is required.' });

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });
    if (!membership) return res.status(403).json({ success: false, message: 'You must be a member.' });

    const session = await StudySession.create({
      community_id: communityId,
      created_by: req.user.id,
      title: title.trim(),
      description: description?.trim() || null,
      scheduled_at: new Date(scheduled_at),
      duration_minutes: duration_minutes || 60,
      max_participants: max_participants || null,
    });

    // Auto-RSVP the creator
    await SessionAttendee.create({
      session_id: session.id,
      user_id: req.user.id,
      status: 'going',
    });
    await session.increment('attendee_count');

    // Award points
    await membership.increment('points', { by: 10 });

    // Broadcast
    const io = req.app.get('io');
    if (io) {
      io.to(`community:${communityId}`).emit('new-session', { sessionId: session.id });
    }

    res.status(201).json({ success: true, message: 'Study session created.', data: { id: session.id } });
  } catch (error) { next(error); }
};

/** POST /api/communities/:id/sessions/:sessionId/rsvp */
const rsvpSession = async (req, res, next) => {
  try {
    const { id: communityId, sessionId } = req.params;
    const { status } = req.body; // 'going', 'maybe', 'not_going'

    if (!['going', 'maybe', 'not_going'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid RSVP status.' });
    }

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });
    if (!membership) return res.status(403).json({ success: false, message: 'You must be a member.' });

    const session = await StudySession.findOne({ where: { id: sessionId, community_id: communityId } });
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

    const existing = await SessionAttendee.findOne({
      where: { session_id: sessionId, user_id: req.user.id },
    });

    if (existing) {
      const wasGoing = existing.status === 'going';
      existing.status = status;
      await existing.save();

      if (wasGoing && status !== 'going') await session.decrement('attendee_count');
      if (!wasGoing && status === 'going') await session.increment('attendee_count');
    } else {
      if (session.max_participants && session.attendee_count >= session.max_participants && status === 'going') {
        return res.status(400).json({ success: false, message: 'Session is full.' });
      }
      await SessionAttendee.create({ session_id: sessionId, user_id: req.user.id, status });
      if (status === 'going') await session.increment('attendee_count');
    }

    res.json({ success: true, message: `RSVP updated to "${status}".` });
  } catch (error) { next(error); }
};

/** DELETE /api/communities/:id/sessions/:sessionId */
const deleteSession = async (req, res, next) => {
  try {
    const { id: communityId, sessionId } = req.params;

    const session = await StudySession.findOne({ where: { id: sessionId, community_id: communityId } });
    if (!session) return res.status(404).json({ success: false, message: 'Session not found.' });

    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });

    if (session.created_by !== req.user.id && (!membership || membership.role === 'member')) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    await SessionAttendee.destroy({ where: { session_id: sessionId } });
    await session.destroy();

    res.json({ success: true, message: 'Session deleted.' });
  } catch (error) { next(error); }
};

// ═══════════════════════════════════════════════════
//  MEMBER ACTIVITY STATS & LEADERBOARD
// ═══════════════════════════════════════════════════

/** GET /api/communities/:id/leaderboard */
const getLeaderboard = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;

    const members = await CommunityMember.findAll({
      where: { community_id: communityId },
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'avatar_url'] }],
      order: [['points', 'DESC'], ['messages_count', 'DESC']],
    });

    const leaderboard = members.map((m, rank) => ({
      rank: rank + 1,
      user_id: m.user_id,
      name: m.user?.name,
      avatar_url: m.user?.avatar_url,
      role: m.role,
      points: m.points,
      messages_count: m.messages_count,
      materials_count: m.materials_count,
      joined_at: m.created_at,
    }));

    res.json({ success: true, data: leaderboard });
  } catch (error) { next(error); }
};

/** GET /api/communities/:id/stats */
const getCommunityStats = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;

    const [totalMessages] = await sequelize.query(
      `SELECT COUNT(*) as count FROM chat_messages WHERE community_id = :communityId AND message_type = 'text'`,
      { replacements: { communityId }, type: sequelize.QueryTypes.SELECT }
    );

    const [totalResources] = await sequelize.query(
      `SELECT COUNT(*) as count FROM community_resources WHERE community_id = :communityId`,
      { replacements: { communityId }, type: sequelize.QueryTypes.SELECT }
    );

    const [totalSessions] = await sequelize.query(
      `SELECT COUNT(*) as count FROM study_sessions WHERE community_id = :communityId`,
      { replacements: { communityId }, type: sequelize.QueryTypes.SELECT }
    );

    const [activePolls] = await sequelize.query(
      `SELECT COUNT(*) as count FROM community_polls WHERE community_id = :communityId AND is_active = 1`,
      { replacements: { communityId }, type: sequelize.QueryTypes.SELECT }
    );

    const community = await Community.findByPk(communityId, { attributes: ['member_count'] });

    // Most active member (top by messages)
    const topMember = await CommunityMember.findOne({
      where: { community_id: communityId },
      include: [{ model: User, as: 'user', attributes: ['id', 'name', 'avatar_url'] }],
      order: [['messages_count', 'DESC']],
    });

    res.json({
      success: true,
      data: {
        member_count: community?.member_count || 0,
        total_messages: parseInt(totalMessages?.count || 0),
        total_resources: parseInt(totalResources?.count || 0),
        total_sessions: parseInt(totalSessions?.count || 0),
        active_polls: parseInt(activePolls?.count || 0),
        top_member: topMember ? {
          name: topMember.user?.name,
          avatar_url: topMember.user?.avatar_url,
          messages_count: topMember.messages_count,
          points: topMember.points,
        } : null,
      },
    });
  } catch (error) { next(error); }
};

module.exports = {
  // Pinned messages
  getPinnedMessages,
  togglePinMessage,
  // Resources
  getResources,
  createResource,
  deleteResource,
  togglePinResource,
  // Rules
  getRules,
  updateRules,
  acknowledgeRules,
  // File upload
  uploadChatFile,
  // Polls
  getPolls,
  createPoll,
  votePoll,
  closePoll,
  // Study sessions
  getMyUpcomingSessions,
  getSessions,
  createSession,
  rsvpSession,
  deleteSession,
  // Leaderboard / stats
  getLeaderboard,
  getCommunityStats,
};
