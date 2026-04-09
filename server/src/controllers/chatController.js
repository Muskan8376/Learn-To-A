/**
 * Chat Controller
 * Handles REST API for fetching chat message history
 */

const { ChatMessage, User, CommunityMember } = require('../models');

/**
 * GET /api/communities/:id/messages
 * Fetch paginated messages for a community chat room
 */
exports.getMessages = async (req, res) => {
  try {
    const { id: communityId } = req.params;
    const { before, limit = 50 } = req.query;

    // Verify the user is a member
    const membership = await CommunityMember.findOne({
      where: { community_id: communityId, user_id: req.user.id },
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: 'You must be a member to view messages.',
      });
    }

    // Build query
    const where = { community_id: communityId };
    if (before) {
      const { Op } = require('sequelize');
      where.created_at = { [Op.lt]: new Date(before) };
    }

    const messages = await ChatMessage.findAll({
      where,
      include: [
        {
          model: User,
          as: 'sender',
          attributes: ['id', 'name', 'avatar_url'],
        },
      ],
      order: [['created_at', 'DESC']],
      limit: Math.min(parseInt(limit), 100),
    });

    // Return in chronological order (oldest first)
    res.json({
      success: true,
      messages: messages.reverse(),
      hasMore: messages.length === Math.min(parseInt(limit), 100),
    });
  } catch (err) {
    console.error('getMessages error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch messages.' });
  }
};
