const { Community, CommunityMember, User, StudyMaterial } = require('../models');
const crypto = require('crypto');

/**
 * Generate a random invite code
 */
const generateInviteCode = () => crypto.randomBytes(4).toString('hex').toUpperCase();

/**
 * POST /api/communities
 * Create a new community — creator is auto-joined as admin
 */
const createCommunity = async (req, res, next) => {
  try {
    const { name, description, is_private } = req.body;

    if (!name || name.trim().length === 0) {
      return res.status(400).json({ success: false, message: 'Community name is required.' });
    }

    const isPrivate = is_private !== false; // default true
    const invite_code = generateInviteCode(); // all communities get an invite code

    const community = await Community.create({
      creator_id: req.user.id,
      name: name.trim(),
      description: description?.trim() || null,
      is_private: isPrivate,
      invite_code,
      member_count: 1,
    });

    // Auto-join creator as admin
    await CommunityMember.create({
      community_id: community.id,
      user_id: req.user.id,
      role: 'admin',
    });

    res.status(201).json({
      success: true,
      message: 'Community created successfully.',
      data: community,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/communities
 * Get all communities the current user belongs to
 */
const getMyCommunities = async (req, res, next) => {
  try {
    const memberships = await CommunityMember.findAll({
      where: { user_id: req.user.id },
      include: [{
        model: Community,
        as: 'community',
        include: [{
          model: User,
          as: 'creator',
          attributes: ['id', 'name', 'avatar_url'],
        }],
      }],
      order: [['created_at', 'DESC']],
    });

    const communities = memberships.map((m) => ({
      ...m.community.toJSON(),
      myRole: m.role,
    }));

    res.status(200).json({ success: true, data: communities });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/communities/discover
 * Browse public communities (not yet joined)
 */
const discoverCommunities = async (req, res, next) => {
  try {
    const { search } = req.query;

    // Get IDs of communities user already belongs to
    const myMemberships = await CommunityMember.findAll({
      where: { user_id: req.user.id },
      attributes: ['community_id'],
    });
    const myIds = myMemberships.map((m) => m.community_id);

    const where = { is_private: false };
    if (myIds.length > 0) {
      const { Op } = require('sequelize');
      where.id = { [Op.notIn]: myIds };
    }
    if (search) {
      const { Op } = require('sequelize');
      where.name = { [Op.like]: `%${search}%` };
    }

    const communities = await Community.findAll({
      where,
      include: [{
        model: User,
        as: 'creator',
        attributes: ['id', 'name'],
      }],
      order: [['member_count', 'DESC']],
      limit: 30,
    });

    res.status(200).json({ success: true, data: communities });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/communities/:id
 * Get single community with members list
 */
const getCommunityById = async (req, res, next) => {
  try {
    const community = await Community.findByPk(req.params.id, {
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'name', 'avatar_url'],
        },
        {
          model: CommunityMember,
          as: 'memberships',
          include: [{
            model: User,
            as: 'user',
            attributes: ['id', 'name', 'avatar_url'],
          }],
        },
      ],
    });

    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    // Check if user is a member
    const membership = community.memberships.find((m) => m.user_id === req.user.id);
    if (!membership && community.is_private) {
      return res.status(403).json({ success: false, message: 'You are not a member of this private community.' });
    }

    res.status(200).json({
      success: true,
      data: {
        ...community.toJSON(),
        myRole: membership?.role || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/communities/join
 * Join a community by invite code
 */
const joinByInviteCode = async (req, res, next) => {
  try {
    const { invite_code } = req.body;

    if (!invite_code) {
      return res.status(400).json({ success: false, message: 'Invite code is required.' });
    }

    const community = await Community.findOne({
      where: { invite_code: invite_code.trim().toUpperCase() },
    });

    if (!community) {
      return res.status(404).json({ success: false, message: 'Invalid invite code.' });
    }

    // Check if already a member
    const existing = await CommunityMember.findOne({
      where: { community_id: community.id, user_id: req.user.id },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'You are already a member of this community.' });
    }

    await CommunityMember.create({
      community_id: community.id,
      user_id: req.user.id,
      role: 'member',
    });

    await community.increment('member_count');

    res.status(200).json({
      success: true,
      message: `Joined "${community.name}" successfully!`,
      data: community,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/communities/:id/join
 * Join a public community directly
 */
const joinCommunity = async (req, res, next) => {
  try {
    const community = await Community.findByPk(req.params.id);

    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    if (community.is_private) {
      return res.status(403).json({ success: false, message: 'This community is private. Use an invite code to join.' });
    }

    const existing = await CommunityMember.findOne({
      where: { community_id: community.id, user_id: req.user.id },
    });

    if (existing) {
      return res.status(409).json({ success: false, message: 'You are already a member.' });
    }

    await CommunityMember.create({
      community_id: community.id,
      user_id: req.user.id,
      role: 'member',
    });

    await community.increment('member_count');

    res.status(200).json({
      success: true,
      message: `Joined "${community.name}" successfully!`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/communities/:id/leave
 * Leave a community (creator cannot leave)
 */
const leaveCommunity = async (req, res, next) => {
  try {
    const community = await Community.findByPk(req.params.id);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    if (community.creator_id === req.user.id) {
      return res.status(400).json({ success: false, message: 'Creator cannot leave. Delete the community instead.' });
    }

    const membership = await CommunityMember.findOne({
      where: { community_id: community.id, user_id: req.user.id },
    });

    if (!membership) {
      return res.status(404).json({ success: false, message: 'You are not a member of this community.' });
    }

    await membership.destroy();
    await community.decrement('member_count');

    res.status(200).json({ success: true, message: 'Left the community.' });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/communities/:id
 * Update community (admin only)
 */
const updateCommunity = async (req, res, next) => {
  try {
    const community = await Community.findByPk(req.params.id);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    // Check if user is admin
    const membership = await CommunityMember.findOne({
      where: { community_id: community.id, user_id: req.user.id, role: 'admin' },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: 'Only admins can update the community.' });
    }

    const { name, description, is_private } = req.body;
    if (name) community.name = name.trim();
    if (description !== undefined) community.description = description?.trim() || null;
    if (is_private !== undefined) {
      community.is_private = is_private;
      // Ensure invite code exists if switching to private
      if (is_private && !community.invite_code) {
        community.invite_code = generateInviteCode();
      }
    }

    await community.save();

    res.status(200).json({ success: true, message: 'Community updated.', data: community });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/communities/:id
 * Delete community (creator only)
 */
const deleteCommunity = async (req, res, next) => {
  try {
    const community = await Community.findByPk(req.params.id);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    if (community.creator_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the creator can delete this community.' });
    }

    // Delete all memberships first, then the community
    await CommunityMember.destroy({ where: { community_id: community.id } });
    await community.destroy();

    res.status(200).json({ success: true, message: 'Community deleted.' });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/communities/:id/regenerate-invite
 * Regenerate invite code (admin only)
 */
const regenerateInviteCode = async (req, res, next) => {
  try {
    const community = await Community.findByPk(req.params.id);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    const membership = await CommunityMember.findOne({
      where: { community_id: community.id, user_id: req.user.id, role: 'admin' },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: 'Only admins can regenerate the invite code.' });
    }

    community.invite_code = generateInviteCode();
    await community.save();

    res.status(200).json({
      success: true,
      message: 'Invite code regenerated.',
      data: { invite_code: community.invite_code },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/communities/:id/materials
 * Get materials shared by members of this community
 * (public materials from all members)
 */
const getCommunityMaterials = async (req, res, next) => {
  try {
    // Verify membership
    const membership = await CommunityMember.findOne({
      where: { community_id: req.params.id, user_id: req.user.id },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: 'You must be a member to view community materials.' });
    }

    // Get all member user IDs
    const members = await CommunityMember.findAll({
      where: { community_id: req.params.id },
      attributes: ['user_id'],
    });
    const memberIds = members.map((m) => m.user_id);

    // Get completed materials from members
    const materials = await StudyMaterial.findAll({
      where: {
        user_id: memberIds,
        processing_status: 'completed',
      },
      attributes: { exclude: ['extracted_text'] },
      include: [{
        model: User,
        as: 'author',
        attributes: ['id', 'name', 'avatar_url'],
      }],
      order: [['created_at', 'DESC']],
      limit: 50,
    });

    res.status(200).json({ success: true, data: materials });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/communities/:id/members
 * Get all members with roles (any member can view)
 */
const getMembers = async (req, res, next) => {
  try {
    const membership = await CommunityMember.findOne({
      where: { community_id: req.params.id, user_id: req.user.id },
    });

    if (!membership) {
      return res.status(403).json({ success: false, message: 'You must be a member to view members.' });
    }

    const members = await CommunityMember.findAll({
      where: { community_id: req.params.id },
      include: [{
        model: User,
        as: 'user',
        attributes: ['id', 'name', 'email', 'avatar_url'],
      }],
      order: [
        [sequelize.literal("FIELD(role, 'admin', 'moderator', 'member')"), 'ASC'],
        ['created_at', 'ASC'],
      ],
    });

    const community = await Community.findByPk(req.params.id, { attributes: ['creator_id'] });

    const data = members.map((m) => ({
      id: m.id,
      user_id: m.user_id,
      name: m.user?.name,
      email: m.user?.email,
      avatar_url: m.user?.avatar_url,
      role: m.role,
      is_creator: m.user_id === community.creator_id,
      joined_at: m.created_at,
    }));

    res.status(200).json({ success: true, data, myRole: membership.role });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/communities/:id/members/:userId/role
 * Change a member's role (admin only)
 */
const changeMemberRole = async (req, res, next) => {
  try {
    const { id: communityId, userId } = req.params;
    const { role } = req.body;

    if (!['member', 'moderator', 'admin'].includes(role)) {
      return res.status(400).json({ success: false, message: 'Invalid role. Must be member, moderator, or admin.' });
    }

    const community = await Community.findByPk(communityId);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    // Only admin can change roles
    const myMembership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id, role: 'admin' },
    });
    if (!myMembership) {
      return res.status(403).json({ success: false, message: 'Only admins can change member roles.' });
    }

    // Cannot change creator's role
    if (userId === community.creator_id) {
      return res.status(400).json({ success: false, message: "Cannot change the creator's role." });
    }

    // Cannot change your own role (unless transferring ownership)
    if (userId === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot change your own role.' });
    }

    const target = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: userId },
    });
    if (!target) {
      return res.status(404).json({ success: false, message: 'Member not found.' });
    }

    target.role = role;
    await target.save();

    const targetUser = await User.findByPk(userId, { attributes: ['name'] });

    res.status(200).json({
      success: true,
      message: `${targetUser?.name || 'User'} is now a ${role}.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/communities/:id/members/:userId
 * Kick/remove a member (admin or moderator)
 */
const removeMember = async (req, res, next) => {
  try {
    const { id: communityId, userId } = req.params;

    const community = await Community.findByPk(communityId);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    // Must be admin or moderator
    const myMembership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });
    if (!myMembership || !['admin', 'moderator'].includes(myMembership.role)) {
      return res.status(403).json({ success: false, message: 'Only admins and moderators can remove members.' });
    }

    // Cannot kick the creator
    if (userId === community.creator_id) {
      return res.status(400).json({ success: false, message: 'Cannot remove the community creator.' });
    }

    // Cannot kick yourself
    if (userId === req.user.id) {
      return res.status(400).json({ success: false, message: 'Cannot remove yourself. Use leave instead.' });
    }

    // Moderators cannot kick admins or other moderators
    const target = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: userId },
    });
    if (!target) {
      return res.status(404).json({ success: false, message: 'Member not found.' });
    }
    if (myMembership.role === 'moderator' && target.role !== 'member') {
      return res.status(403).json({ success: false, message: 'Moderators can only remove regular members.' });
    }

    const targetUser = await User.findByPk(userId, { attributes: ['name'] });
    await target.destroy();
    await community.decrement('member_count');

    res.status(200).json({
      success: true,
      message: `${targetUser?.name || 'User'} has been removed from the community.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/communities/:id/transfer
 * Transfer ownership to another member (creator only)
 */
const transferOwnership = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({ success: false, message: 'Target user ID is required.' });
    }

    const community = await Community.findByPk(communityId);
    if (!community) {
      return res.status(404).json({ success: false, message: 'Community not found.' });
    }

    if (community.creator_id !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Only the creator can transfer ownership.' });
    }

    if (userId === req.user.id) {
      return res.status(400).json({ success: false, message: 'You are already the owner.' });
    }

    const target = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: userId },
    });
    if (!target) {
      return res.status(404).json({ success: false, message: 'Target user is not a member of this community.' });
    }

    // Transfer: update creator_id, make new owner admin, make old owner admin too
    community.creator_id = userId;
    await community.save();

    target.role = 'admin';
    await target.save();

    const targetUser = await User.findByPk(userId, { attributes: ['name'] });

    res.status(200).json({
      success: true,
      message: `Ownership transferred to ${targetUser?.name || 'User'}.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/communities/:id/announce
 * Send a system announcement message in the community chat (admin only)
 */
const sendAnnouncement = async (req, res, next) => {
  try {
    const { id: communityId } = req.params;
    const { message } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ success: false, message: 'Announcement message is required.' });
    }

    const myMembership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id, role: 'admin' },
    });
    if (!myMembership) {
      return res.status(403).json({ success: false, message: 'Only admins can send announcements.' });
    }

    const { ChatMessage } = require('../models');

    const chatMsg = await ChatMessage.create({
      community_id: communityId,
      user_id: req.user.id,
      message: message.trim(),
      message_type: 'system',
    });

    // Broadcast via Socket.IO if available
    const io = req.app.get('io');
    if (io) {
      const user = await User.findByPk(req.user.id, { attributes: ['id', 'name', 'avatar_url'] });
      io.to(`community:${communityId}`).emit('new-message', {
        id: chatMsg.id,
        community_id: communityId,
        message: chatMsg.message,
        message_type: 'system',
        created_at: chatMsg.created_at,
        sender: user?.toJSON(),
      });
    }

    res.status(201).json({
      success: true,
      message: 'Announcement sent.',
    });
  } catch (error) {
    next(error);
  }
};

// Need sequelize for raw ordering
const { sequelize } = require('../config/database');

module.exports = {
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
};
