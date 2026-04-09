import { useState } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Shield, CreditCard, Bell, Save, Loader2 } from 'lucide-react';
import useAuthStore from '../../store/authStore';
import api from '../../services/api';
import toast from 'react-hot-toast';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const SettingsPage = () => {
  const { user, fetchProfile } = useAuthStore();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState(user?.name || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const handleSave = async () => {
    if (!name.trim() && !newPassword) {
      toast.error('Nothing to update.');
      return;
    }

    if (newPassword && newPassword.length < 8) {
      toast.error('New password must be at least 8 characters.');
      return;
    }

    if (newPassword && !currentPassword) {
      toast.error('Enter your current password to change it.');
      return;
    }

    setSaving(true);
    try {
      const payload = {};
      if (name.trim() && name.trim() !== user?.name) payload.name = name.trim();
      if (newPassword) {
        payload.currentPassword = currentPassword;
        payload.newPassword = newPassword;
      }

      if (Object.keys(payload).length === 0) {
        toast('No changes detected.');
        setSaving(false);
        return;
      }

      await api.put('/auth/profile', payload);
      await fetchProfile();
      toast.success('Profile updated successfully!');
      setCurrentPassword('');
      setNewPassword('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.08 } } }} className="space-y-8 max-w-3xl">
      {/* Header */}
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-display font-bold text-white">Settings</h1>
        <p className="text-dark-400 text-sm mt-1">Manage your account and preferences</p>
      </motion.div>

      {/* Profile Section */}
      <motion.div variants={fadeUp} className="glass-card p-6">
        <h3 className="text-white font-semibold flex items-center gap-2 mb-5">
          <User className="w-5 h-5 text-primary-400" /> Profile
        </h3>
        <div className="flex items-center gap-5 mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-white font-bold text-2xl">
            {user?.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <div className="text-white font-medium">{user?.name || 'Student'}</div>
            <div className="text-dark-400 text-sm">{user?.email || 'email@example.com'}</div>
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-dark-300 text-sm font-medium mb-1.5 block">Full Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field text-sm" />
          </div>
          <div>
            <label className="text-dark-300 text-sm font-medium mb-1.5 block">Email</label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
              <input type="email" defaultValue={user?.email || ''} className="input-field text-sm pl-10" disabled />
            </div>
          </div>
        </div>
      </motion.div>

      {/* Security */}
      <motion.div variants={fadeUp} className="glass-card p-6">
        <h3 className="text-white font-semibold flex items-center gap-2 mb-5">
          <Shield className="w-5 h-5 text-green-400" /> Security
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-dark-300 text-sm font-medium mb-1.5 block">Current Password</label>
            <input type="password" placeholder="••••••••" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className="input-field text-sm" />
          </div>
          <div>
            <label className="text-dark-300 text-sm font-medium mb-1.5 block">New Password</label>
            <input type="password" placeholder="Min. 8 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className="input-field text-sm" />
          </div>
        </div>
      </motion.div>

      {/* Notifications */}
      <motion.div variants={fadeUp} className="glass-card p-6">
        <h3 className="text-white font-semibold flex items-center gap-2 mb-5">
          <Bell className="w-5 h-5 text-orange-400" /> Notifications
        </h3>
        <div className="space-y-4">
          {[
            { label: 'Daily flashcard review reminders', checked: true },
            { label: 'Community chat notifications', checked: true },
            { label: 'Live session start alerts', checked: false },
            { label: 'Marketplace sale notifications', checked: true },
          ].map((pref, i) => (
            <label key={i} className="flex items-center justify-between cursor-pointer group">
              <span className="text-dark-300 text-sm group-hover:text-white transition-colors">{pref.label}</span>
              <input type="checkbox" defaultChecked={pref.checked} className="accent-primary-500 w-4 h-4" />
            </label>
          ))}
        </div>
      </motion.div>

      {/* Save */}
      <motion.div variants={fadeUp}>
        <button onClick={handleSave} disabled={saving} className="btn-primary flex items-center gap-2">
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </motion.div>
    </motion.div>
  );
};

export default SettingsPage;
