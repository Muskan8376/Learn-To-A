const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');

const SALT_ROUNDS = 12;

class AuthService {
  /**
   * Register a new user
   */
  async register({ name, email, password }) {
    const existingUser = await User.findOne({ where: { email } });
    if (existingUser) {
      const error = new Error('An account with this email already exists.');
      error.statusCode = 409;
      throw error;
    }

    const password_hash = await bcrypt.hash(password, SALT_ROUNDS);

    const user = await User.create({ name, email, password_hash });

    const token = this._generateToken(user);

    return {
      user: this._sanitize(user),
      token,
    };
  }

  /**
   * Login an existing user
   */
  async login({ email, password }) {
    const user = await User.findOne({ where: { email } });
    if (!user) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      throw error;
    }

    const isMatch = await bcrypt.compare(password, user.password_hash);
    if (!isMatch) {
      const error = new Error('Invalid email or password.');
      error.statusCode = 401;
      throw error;
    }

    const token = this._generateToken(user);

    return {
      user: this._sanitize(user),
      token,
    };
  }

  /**
   * Get user profile by ID
   */
  async getProfile(userId) {
    const user = await User.findByPk(userId, {
      attributes: { exclude: ['password_hash'] },
    });

    if (!user) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }

    return user;
  }

  /**
   * Update user profile (name and/or password)
   */
  async updateProfile(userId, { name, currentPassword, newPassword }) {
    const user = await User.findByPk(userId);
    if (!user) {
      const error = new Error('User not found.');
      error.statusCode = 404;
      throw error;
    }

    // If changing password, verify current password first
    if (newPassword) {
      if (!currentPassword) {
        const error = new Error('Current password is required to set a new password.');
        error.statusCode = 400;
        throw error;
      }

      const isMatch = await bcrypt.compare(currentPassword, user.password_hash);
      if (!isMatch) {
        const error = new Error('Current password is incorrect.');
        error.statusCode = 401;
        throw error;
      }

      user.password_hash = await bcrypt.hash(newPassword, SALT_ROUNDS);
    }

    if (name && name.trim()) {
      user.name = name.trim();
    }

    await user.save();

    return this._sanitize(user);
  }

  /**
   * Generate a signed JWT token
   */
  _generateToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
  }

  /**
   * Strip sensitive fields before returning user data
   */
  _sanitize(user) {
    const { password_hash, ...safeUser } = user.toJSON();
    return safeUser;
  }
}

module.exports = new AuthService();
