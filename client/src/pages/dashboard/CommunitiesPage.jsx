import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Users, Plus, Lock, Globe, Copy, LogOut, Trash2,
  Search, RefreshCw, Loader2, BookOpen, X, Send, Shield, ShieldCheck,
  Crown, UserMinus, ArrowRightLeft, Megaphone, Settings, ChevronDown,
  Edit3, Check, Eye, Link2, FileText, Pin, BarChart3, Calendar,
  Clock, MapPin, CheckCircle, XCircle, HelpCircle, Trophy, Star,
  MessageSquare, ScrollText, Vote, PlusCircle, ExternalLink
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useAuthStore from '../../store/authStore';
import CommunityChat from '../../components/CommunityChat';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5 } }),
};

/* ═══════════════════════════════════════════════════
   MEMBER MANAGEMENT PANEL
   ═══════════════════════════════════════════════════ */
const MembersPanel = ({ community, myRole, onRefresh }) => {
  const { user } = useAuthStore();
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(null);
  const [transferTarget, setTransferTarget] = useState(null);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/communities/${community.id}/members`);
      setMembers(data.data);
    } catch (err) {
      toast.error('Failed to load members.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchMembers(); }, [community.id]);

  const handleChangeRole = async (userId, newRole, memberName) => {
    setActionLoading(userId);
    try {
      await api.put(`/communities/${community.id}/members/${userId}/role`, { role: newRole });
      toast.success(`${memberName} is now a ${newRole}.`);
      fetchMembers();
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to change role.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleKick = async (userId, memberName) => {
    if (!confirm(`Remove ${memberName} from the community?`)) return;
    setActionLoading(userId);
    try {
      await api.delete(`/communities/${community.id}/members/${userId}`);
      toast.success(`${memberName} removed.`);
      fetchMembers();
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove member.');
    } finally {
      setActionLoading(null);
    }
  };

  const handleTransfer = async () => {
    if (!transferTarget) return;
    const mem = members.find(m => m.user_id === transferTarget);
    if (!confirm(`Transfer ownership to ${mem?.name}? You will remain an admin but no longer be the creator.`)) {
      setTransferTarget(null);
      return;
    }
    setActionLoading(transferTarget);
    try {
      await api.post(`/communities/${community.id}/transfer`, { userId: transferTarget });
      toast.success('Ownership transferred!');
      setTransferTarget(null);
      fetchMembers();
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to transfer ownership.');
    } finally {
      setActionLoading(null);
    }
  };

  const getRoleBadge = (role, isCreator) => {
    if (isCreator) return 'bg-yellow-500/10 text-yellow-400 border-yellow-500/20';
    if (role === 'admin') return 'bg-primary-500/10 text-primary-400 border-primary-500/20';
    if (role === 'moderator') return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
    return 'bg-white/5 text-dark-400 border-white/10';
  };

  const getRoleIcon = (role, isCreator) => {
    if (isCreator) return <Crown className="w-3.5 h-3.5 text-yellow-400" />;
    if (role === 'admin') return <ShieldCheck className="w-3.5 h-3.5 text-primary-400" />;
    if (role === 'moderator') return <Shield className="w-3.5 h-3.5 text-blue-400" />;
    return null;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-white text-sm font-semibold flex items-center gap-2">
          <Users className="w-4 h-4 text-primary-400" /> Members ({members.length})
        </h4>
      </div>

      {members.map((mem) => {
        const isMe = mem.user_id === user?.id;
        const canManage = (myRole === 'admin' && !mem.is_creator && !isMe);
        const canKick = (myRole === 'admin' && !mem.is_creator && !isMe) ||
                        (myRole === 'moderator' && mem.role === 'member' && !isMe);
        const isCreator = community.creator_id === user?.id;

        return (
          <div key={mem.id} className="bg-white/[0.03] border border-white/5 rounded-xl p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
              {mem.name?.charAt(0)?.toUpperCase() || '?'}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-white text-sm font-medium truncate">{mem.name}</span>
                {isMe && <span className="text-dark-500 text-xs">(you)</span>}
              </div>
              <div className="flex items-center gap-2 mt-0.5">
                <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-full border ${getRoleBadge(mem.role, mem.is_creator)}`}>
                  {getRoleIcon(mem.role, mem.is_creator)}
                  {mem.is_creator ? 'Owner' : mem.role.charAt(0).toUpperCase() + mem.role.slice(1)}
                </span>
                <span className="text-dark-500 text-[10px]">
                  Joined {new Date(mem.joined_at).toLocaleDateString()}
                </span>
              </div>
            </div>
            {actionLoading === mem.user_id ? (
              <Loader2 className="w-4 h-4 text-primary-400 animate-spin" />
            ) : (
              <div className="flex items-center gap-1">
                {canManage && (
                  <div className="relative group">
                    <button className="text-dark-400 hover:text-white p-1.5 rounded-lg hover:bg-white/5 transition-colors">
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <div className="absolute right-0 top-full mt-1 bg-dark-800 border border-white/10 rounded-xl p-1 shadow-xl z-10 hidden group-hover:block min-w-[140px]">
                      {mem.role !== 'admin' && (
                        <button onClick={() => handleChangeRole(mem.user_id, 'admin', mem.name)} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-dark-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">
                          <ShieldCheck className="w-3 h-3 text-primary-400" /> Make Admin
                        </button>
                      )}
                      {mem.role !== 'moderator' && (
                        <button onClick={() => handleChangeRole(mem.user_id, 'moderator', mem.name)} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-dark-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">
                          <Shield className="w-3 h-3 text-blue-400" /> Make Moderator
                        </button>
                      )}
                      {mem.role !== 'member' && (
                        <button onClick={() => handleChangeRole(mem.user_id, 'member', mem.name)} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-dark-300 hover:text-white hover:bg-white/5 rounded-lg transition-colors">
                          <Users className="w-3 h-3" /> Make Member
                        </button>
                      )}
                      {isCreator && (
                        <button onClick={() => setTransferTarget(mem.user_id)} className="w-full flex items-center gap-2 px-3 py-1.5 text-xs text-yellow-400 hover:bg-yellow-500/10 rounded-lg transition-colors mt-1 border-t border-white/5 pt-1.5">
                          <ArrowRightLeft className="w-3 h-3" /> Transfer Ownership
                        </button>
                      )}
                    </div>
                  </div>
                )}
                {canKick && (
                  <button onClick={() => handleKick(mem.user_id, mem.name)} className="text-dark-400 hover:text-red-400 p-1.5 rounded-lg hover:bg-red-500/10 transition-colors" title="Remove member">
                    <UserMinus className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}
          </div>
        );
      })}

      <AnimatePresence>
        {transferTarget && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
            <p className="text-yellow-400 text-sm mb-3">
              Transfer ownership to <strong>{members.find(m => m.user_id === transferTarget)?.name}</strong>?
            </p>
            <div className="flex gap-2">
              <button onClick={handleTransfer} className="btn-primary text-xs px-4">Confirm Transfer</button>
              <button onClick={() => setTransferTarget(null)} className="btn-secondary text-xs px-4">Cancel</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   COMMUNITY SETTINGS PANEL (admin only)
   ═══════════════════════════════════════════════════ */
const SettingsPanel = ({ community, onRefresh, onDelete }) => {
  const { user } = useAuthStore();
  const [name, setName] = useState(community.name);
  const [description, setDescription] = useState(community.description || '');
  const [isPrivate, setIsPrivate] = useState(community.is_private);
  const [saving, setSaving] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [sendingAnn, setSendingAnn] = useState(false);

  const handleSave = async () => {
    if (!name.trim()) { toast.error('Name is required.'); return; }
    setSaving(true);
    try {
      await api.put(`/communities/${community.id}`, {
        name: name.trim(),
        description: description.trim() || null,
        is_private: isPrivate,
      });
      toast.success('Community updated!');
      onRefresh?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update.');
    } finally {
      setSaving(false);
    }
  };

  const handleAnnouncement = async () => {
    if (!announcement.trim()) { toast.error('Enter an announcement message.'); return; }
    setSendingAnn(true);
    try {
      await api.post(`/communities/${community.id}/announce`, { message: announcement.trim() });
      toast.success('Announcement sent to chat!');
      setAnnouncement('');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send.');
    } finally {
      setSendingAnn(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h4 className="text-white text-sm font-semibold flex items-center gap-2 mb-3">
          <Edit3 className="w-4 h-4 text-primary-400" /> Community Info
        </h4>
        <div className="space-y-3">
          <div>
            <label className="text-dark-400 text-xs mb-1 block">Name</label>
            <input type="text" value={name} onChange={(e) => setName(e.target.value)} className="input-field text-sm w-full" maxLength={150} />
          </div>
          <div>
            <label className="text-dark-400 text-xs mb-1 block">Description</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input-field text-sm w-full resize-none" rows={3} placeholder="What's this community about?" />
          </div>
          <label className="flex items-center gap-2 text-dark-300 text-sm cursor-pointer">
            <input type="checkbox" className="accent-primary-500" checked={isPrivate} onChange={(e) => setIsPrivate(e.target.checked)} />
            {isPrivate ? (
              <span className="flex items-center gap-1"><Lock className="w-3.5 h-3.5 text-yellow-400" /> Private (invite-only)</span>
            ) : (
              <span className="flex items-center gap-1"><Globe className="w-3.5 h-3.5 text-green-400" /> Public (anyone can join)</span>
            )}
          </label>
          <button onClick={handleSave} disabled={saving} className="btn-primary text-sm px-6 flex items-center gap-2">
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      </div>

      <div className="border-t border-white/5 pt-5">
        <h4 className="text-white text-sm font-semibold flex items-center gap-2 mb-3">
          <Megaphone className="w-4 h-4 text-orange-400" /> Send Announcement
        </h4>
        <p className="text-dark-500 text-xs mb-2">This will appear as a system message in the community chat.</p>
        <div className="flex gap-2">
          <input type="text" value={announcement} onChange={(e) => setAnnouncement(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleAnnouncement()} placeholder="Type your announcement..." className="input-field text-sm flex-1" maxLength={500} />
          <button onClick={handleAnnouncement} disabled={sendingAnn} className="btn-primary text-sm px-4 flex items-center gap-2">
            {sendingAnn ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          </button>
        </div>
      </div>

      <div className="border-t border-white/5 pt-5">
        <h4 className="text-white text-sm font-semibold flex items-center gap-2 mb-3">
          <Copy className="w-4 h-4 text-emerald-400" /> Invite Code
        </h4>
        {community.invite_code && (
          <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3 flex items-center justify-between">
            <div className="text-white font-mono font-bold text-lg tracking-wider">{community.invite_code}</div>
            <div className="flex items-center gap-2">
              <button onClick={() => { navigator.clipboard.writeText(community.invite_code); toast.success('Copied!'); }} className="text-dark-300 hover:text-white p-2 rounded-lg hover:bg-white/5">
                <Copy className="w-4 h-4" />
              </button>
              <button onClick={async () => { try { const { data } = await api.post(`/communities/${community.id}/regenerate-invite`); toast.success('New code generated!'); navigator.clipboard.writeText(data.data.invite_code); onRefresh?.(); } catch { toast.error('Failed.'); } }} className="text-dark-300 hover:text-white p-2 rounded-lg hover:bg-white/5" title="Generate new code">
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {community.creator_id === user?.id && (
        <div className="border-t border-red-500/20 pt-5">
          <h4 className="text-red-400 text-sm font-semibold flex items-center gap-2 mb-3">
            <Trash2 className="w-4 h-4" /> Danger Zone
          </h4>
          <p className="text-dark-500 text-xs mb-3">Permanently delete this community, all members and chat history.</p>
          <button onClick={onDelete} className="bg-red-500/10 border border-red-500/30 text-red-400 hover:bg-red-500/20 text-xs px-4 py-2 rounded-xl flex items-center gap-2 transition-colors">
            <Trash2 className="w-3.5 h-3.5" /> Delete Community
          </button>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   RESOURCES / LINKS BOARD PANEL
   ═══════════════════════════════════════════════════ */
const ResourcesPanel = ({ community }) => {
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [resourceType, setResourceType] = useState('link');
  const [saving, setSaving] = useState(false);
  const isAdminOrMod = community.myRole === 'admin' || community.myRole === 'moderator';

  const fetchResources = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/communities/${community.id}/resources`);
      setResources(data.data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchResources(); }, [community.id]);

  const handleCreate = async () => {
    if (!title.trim()) { toast.error('Title is required.'); return; }
    setSaving(true);
    try {
      await api.post(`/communities/${community.id}/resources`, {
        title: title.trim(), url: url.trim() || null,
        description: description.trim() || null, resource_type: resourceType,
      });
      toast.success('Resource added!');
      setTitle(''); setUrl(''); setDescription(''); setShowForm(false);
      fetchResources();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed.'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this resource?')) return;
    try {
      await api.delete(`/communities/${community.id}/resources/${id}`);
      toast.success('Deleted.');
      fetchResources();
    } catch { toast.error('Failed.'); }
  };

  const handleTogglePin = async (id) => {
    try {
      await api.put(`/communities/${community.id}/resources/${id}/pin`);
      fetchResources();
    } catch { /* silent */ }
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-primary-400 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-white text-sm font-semibold flex items-center gap-2">
          <Link2 className="w-4 h-4 text-blue-400" /> Resources ({resources.length})
        </h4>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1">
          <PlusCircle className="w-3.5 h-3.5" /> Add
        </button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-white/[0.03] border border-white/10 rounded-xl p-4 space-y-3">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Resource title" className="input-field text-sm w-full" maxLength={255} />
            <div className="flex gap-2">
              <select value={resourceType} onChange={(e) => setResourceType(e.target.value)} className="input-field text-sm w-32">
                <option value="link">Link</option>
                <option value="note">Note</option>
                <option value="file">File</option>
              </select>
              {resourceType === 'link' && (
                <input type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." className="input-field text-sm flex-1" />
              )}
            </div>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" className="input-field text-sm w-full resize-none" rows={2} />
            <div className="flex gap-2">
              <button onClick={handleCreate} disabled={saving} className="btn-primary text-xs px-4 flex items-center gap-1">
                {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Save
              </button>
              <button onClick={() => setShowForm(false)} className="btn-secondary text-xs px-4">Cancel</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {resources.length === 0 ? (
        <p className="text-dark-500 text-sm text-center py-4">No resources shared yet.</p>
      ) : (
        <div className="space-y-2">
          {resources.map((r) => (
            <div key={r.id} className={`bg-white/[0.03] border rounded-xl p-3 flex items-start gap-3 ${r.is_pinned ? 'border-yellow-500/20' : 'border-white/5'}`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${r.resource_type === 'link' ? 'bg-blue-500/10 text-blue-400' : r.resource_type === 'note' ? 'bg-green-500/10 text-green-400' : 'bg-purple-500/10 text-purple-400'}`}>
                {r.resource_type === 'link' ? <Link2 className="w-4 h-4" /> : r.resource_type === 'note' ? <FileText className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  {r.is_pinned && <Pin className="w-3 h-3 text-yellow-400" />}
                  {r.url ? (
                    <a href={r.url} target="_blank" rel="noreferrer" className="text-white text-sm font-medium hover:text-primary-400 flex items-center gap-1 truncate">
                      {r.title} <ExternalLink className="w-3 h-3 flex-shrink-0" />
                    </a>
                  ) : (
                    <span className="text-white text-sm font-medium truncate">{r.title}</span>
                  )}
                </div>
                {r.description && <p className="text-dark-500 text-xs mt-0.5 line-clamp-2">{r.description}</p>}
                <span className="text-dark-600 text-[10px]">by {r.author?.name} · {new Date(r.createdAt).toLocaleDateString()}</span>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0">
                {isAdminOrMod && (
                  <button onClick={() => handleTogglePin(r.id)} className="text-dark-500 hover:text-yellow-400 p-1 rounded" title={r.is_pinned ? 'Unpin' : 'Pin'}>
                    <Pin className="w-3.5 h-3.5" />
                  </button>
                )}
                <button onClick={() => handleDelete(r.id)} className="text-dark-500 hover:text-red-400 p-1 rounded">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   COMMUNITY RULES PANEL
   ═══════════════════════════════════════════════════ */
const RulesPanel = ({ community }) => {
  const [rules, setRules] = useState('');
  const [hasSeenRules, setHasSeenRules] = useState(true);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState('');
  const [saving, setSaving] = useState(false);
  const isAdmin = community.myRole === 'admin';

  const fetchRules = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/communities/${community.id}/rules`);
      setRules(data.data.rules || '');
      setHasSeenRules(data.data.has_seen_rules);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchRules(); }, [community.id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/communities/${community.id}/rules`, { rules: editText });
      toast.success('Rules updated!');
      setRules(editText);
      setEditing(false);
    } catch (err) { toast.error(err.response?.data?.message || 'Failed.'); }
    finally { setSaving(false); }
  };

  const handleAcknowledge = async () => {
    try {
      await api.post(`/communities/${community.id}/rules/acknowledge`);
      setHasSeenRules(true);
      toast.success('Rules acknowledged!');
    } catch { /* silent */ }
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-primary-400 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-white text-sm font-semibold flex items-center gap-2">
          <ScrollText className="w-4 h-4 text-orange-400" /> Community Rules
        </h4>
        {isAdmin && !editing && (
          <button onClick={() => { setEditText(rules); setEditing(true); }} className="btn-secondary text-xs px-3 py-1.5 flex items-center gap-1">
            <Edit3 className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>

      {!hasSeenRules && rules && (
        <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4">
          <p className="text-yellow-400 text-sm font-medium mb-2">New community rules have been posted!</p>
          <p className="text-dark-300 text-xs mb-3">Please read and acknowledge the rules below.</p>
          <button onClick={handleAcknowledge} className="btn-primary text-xs px-4">I've Read the Rules</button>
        </motion.div>
      )}

      {editing ? (
        <div className="space-y-3">
          <textarea value={editText} onChange={(e) => setEditText(e.target.value)} className="input-field text-sm w-full resize-none" rows={8} placeholder="Write your community rules here... (supports plain text)" maxLength={5000} />
          <div className="flex gap-2">
            <button onClick={handleSave} disabled={saving} className="btn-primary text-xs px-4 flex items-center gap-1">
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Save Rules
            </button>
            <button onClick={() => setEditing(false)} className="btn-secondary text-xs px-4">Cancel</button>
          </div>
        </div>
      ) : rules ? (
        <div className="bg-white/[0.03] border border-white/5 rounded-xl p-4">
          <pre className="text-dark-300 text-sm whitespace-pre-wrap font-sans">{rules}</pre>
        </div>
      ) : (
        <p className="text-dark-500 text-sm text-center py-4">No rules set yet.{isAdmin ? ' Click Edit to add rules.' : ''}</p>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   POLLS & VOTING PANEL
   ═══════════════════════════════════════════════════ */
const PollsPanel = ({ community }) => {
  const { user } = useAuthStore();
  const [polls, setPolls] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [question, setQuestion] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [isMultiple, setIsMultiple] = useState(false);
  const [creating, setCreating] = useState(false);
  const isAdminOrMod = community.myRole === 'admin' || community.myRole === 'moderator';

  const fetchPolls = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/communities/${community.id}/polls`);
      setPolls(data.data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchPolls(); }, [community.id]);

  const handleCreate = async () => {
    if (!question.trim()) { toast.error('Question required.'); return; }
    const validOpts = options.filter(o => o.trim());
    if (validOpts.length < 2) { toast.error('At least 2 options.'); return; }
    setCreating(true);
    try {
      await api.post(`/communities/${community.id}/polls`, {
        question: question.trim(), options: validOpts, is_multiple_choice: isMultiple,
      });
      toast.success('Poll created!');
      setQuestion(''); setOptions(['', '']); setShowCreate(false);
      fetchPolls();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed.'); }
    finally { setCreating(false); }
  };

  const handleVote = async (pollId, optionId) => {
    try {
      await api.post(`/communities/${community.id}/polls/${pollId}/vote`, { optionId });
      fetchPolls();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed.'); }
  };

  const handleClose = async (pollId) => {
    try {
      await api.put(`/communities/${community.id}/polls/${pollId}/close`);
      fetchPolls();
    } catch { /* silent */ }
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-primary-400 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-white text-sm font-semibold flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-purple-400" /> Polls ({polls.length})
        </h4>
        {isAdminOrMod && (
          <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1">
            <PlusCircle className="w-3.5 h-3.5" /> New Poll
          </button>
        )}
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-white/[0.03] border border-white/10 rounded-xl p-4 space-y-3">
            <input type="text" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Ask a question..." className="input-field text-sm w-full" maxLength={500} />
            {options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2">
                <input type="text" value={opt} onChange={(e) => { const newOpts = [...options]; newOpts[i] = e.target.value; setOptions(newOpts); }} placeholder={`Option ${i + 1}`} className="input-field text-sm flex-1" maxLength={300} />
                {options.length > 2 && (
                  <button onClick={() => setOptions(options.filter((_, j) => j !== i))} className="text-dark-500 hover:text-red-400 p-1"><X className="w-3.5 h-3.5" /></button>
                )}
              </div>
            ))}
            {options.length < 6 && (
              <button onClick={() => setOptions([...options, ''])} className="text-primary-400 text-xs flex items-center gap-1 hover:text-primary-300">
                <Plus className="w-3 h-3" /> Add option
              </button>
            )}
            <label className="flex items-center gap-2 text-dark-300 text-xs cursor-pointer">
              <input type="checkbox" checked={isMultiple} onChange={(e) => setIsMultiple(e.target.checked)} className="accent-primary-500" />
              Allow multiple choices
            </label>
            <div className="flex gap-2">
              <button onClick={handleCreate} disabled={creating} className="btn-primary text-xs px-4 flex items-center gap-1">
                {creating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />} Create Poll
              </button>
              <button onClick={() => setShowCreate(false)} className="btn-secondary text-xs px-4">Cancel</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {polls.length === 0 ? (
        <p className="text-dark-500 text-sm text-center py-4">No polls yet.</p>
      ) : (
        <div className="space-y-3">
          {polls.map((poll) => {
            const maxVotes = Math.max(...poll.options.map(o => o.vote_count), 1);
            return (
              <div key={poll.id} className={`bg-white/[0.03] border rounded-xl p-4 ${poll.is_active ? 'border-white/5' : 'border-white/5 opacity-70'}`}>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <p className="text-white text-sm font-medium">{poll.question}</p>
                    <span className="text-dark-500 text-[10px]">by {poll.creator?.name} · {poll.total_votes} vote{poll.total_votes !== 1 ? 's' : ''} {!poll.is_active && '· Closed'}</span>
                  </div>
                  {isAdminOrMod && (
                    <button onClick={() => handleClose(poll.id)} className="text-dark-500 hover:text-white text-xs px-2 py-1 rounded hover:bg-white/5">
                      {poll.is_active ? 'Close' : 'Reopen'}
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {poll.options.map((opt) => {
                    const pct = poll.total_votes > 0 ? Math.round((opt.vote_count / poll.total_votes) * 100) : 0;
                    return (
                      <button
                        key={opt.id}
                        onClick={() => poll.is_active && handleVote(poll.id, opt.id)}
                        disabled={!poll.is_active}
                        className={`w-full text-left rounded-lg p-2.5 relative overflow-hidden transition-colors ${opt.voted ? 'border border-primary-500/30 bg-primary-500/5' : 'border border-white/5 hover:border-white/10 bg-white/[0.02]'}`}
                      >
                        <div className="absolute inset-y-0 left-0 bg-primary-500/10 transition-all" style={{ width: `${pct}%` }} />
                        <div className="relative flex items-center justify-between">
                          <span className={`text-xs ${opt.voted ? 'text-primary-400 font-medium' : 'text-dark-300'}`}>
                            {opt.voted && <Check className="w-3 h-3 inline mr-1" />}{opt.text}
                          </span>
                          <span className="text-dark-500 text-[10px]">{pct}%</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   STUDY SESSIONS PANEL
   ═══════════════════════════════════════════════════ */
const SessionsPanel = ({ community }) => {
  const { user } = useAuthStore();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [duration, setDuration] = useState(60);
  const [maxPart, setMaxPart] = useState('');
  const [creating, setCreating] = useState(false);

  const fetchSessions = async () => {
    try {
      setLoading(true);
      const { data } = await api.get(`/communities/${community.id}/sessions`);
      setSessions(data.data);
    } catch { /* silent */ }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchSessions(); }, [community.id]);

  const handleCreate = async () => {
    if (!title.trim()) { toast.error('Title required.'); return; }
    if (!scheduledAt) { toast.error('Date/time required.'); return; }
    setCreating(true);
    try {
      await api.post(`/communities/${community.id}/sessions`, {
        title: title.trim(), description: description.trim() || null,
        scheduled_at: scheduledAt, duration_minutes: duration,
        max_participants: maxPart ? parseInt(maxPart) : null,
      });
      toast.success('Session scheduled!');
      setTitle(''); setDescription(''); setScheduledAt(''); setDuration(60); setMaxPart('');
      setShowCreate(false); fetchSessions();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed.'); }
    finally { setCreating(false); }
  };

  const handleRsvp = async (sessionId, status) => {
    try {
      await api.post(`/communities/${community.id}/sessions/${sessionId}/rsvp`, { status });
      toast.success(`RSVP: ${status.replace('_', ' ')}`);
      fetchSessions();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed.'); }
  };

  const handleDelete = async (sessionId) => {
    if (!confirm('Delete this session?')) return;
    try {
      await api.delete(`/communities/${community.id}/sessions/${sessionId}`);
      toast.success('Session deleted.');
      fetchSessions();
    } catch { toast.error('Failed.'); }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'upcoming': return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'in_progress': return 'bg-green-500/10 text-green-400 border-green-500/20';
      case 'completed': return 'bg-dark-600/50 text-dark-400 border-white/5';
      case 'cancelled': return 'bg-red-500/10 text-red-400 border-red-500/20';
      default: return 'bg-white/5 text-dark-400 border-white/10';
    }
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-primary-400 animate-spin" /></div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-white text-sm font-semibold flex items-center gap-2">
          <Calendar className="w-4 h-4 text-cyan-400" /> Study Sessions ({sessions.length})
        </h4>
        <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-xs px-3 py-1.5 flex items-center gap-1">
          <PlusCircle className="w-3.5 h-3.5" /> Schedule
        </button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="bg-white/[0.03] border border-white/10 rounded-xl p-4 space-y-3">
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Session title" className="input-field text-sm w-full" maxLength={255} />
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Description (optional)" className="input-field text-sm w-full resize-none" rows={2} />
            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="text-dark-400 text-[10px] block mb-1">Date & Time</label>
                <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="input-field text-sm w-full" />
              </div>
              <div>
                <label className="text-dark-400 text-[10px] block mb-1">Duration (min)</label>
                <input type="number" value={duration} onChange={(e) => setDuration(parseInt(e.target.value) || 60)} className="input-field text-sm w-full" min={15} max={480} />
              </div>
              <div>
                <label className="text-dark-400 text-[10px] block mb-1">Max Participants</label>
                <input type="number" value={maxPart} onChange={(e) => setMaxPart(e.target.value)} className="input-field text-sm w-full" placeholder="Unlimited" min={2} />
              </div>
            </div>
            <div className="flex gap-2">
              <button onClick={handleCreate} disabled={creating} className="btn-primary text-xs px-4 flex items-center gap-1">
                {creating ? <Loader2 className="w-3 h-3 animate-spin" /> : <Calendar className="w-3 h-3" />} Schedule Session
              </button>
              <button onClick={() => setShowCreate(false)} className="btn-secondary text-xs px-4">Cancel</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {sessions.length === 0 ? (
        <p className="text-dark-500 text-sm text-center py-4">No study sessions scheduled.</p>
      ) : (
        <div className="space-y-3">
          {sessions.map((sess) => {
            const isUpcoming = sess.status === 'upcoming';
            const isPast = sess.status === 'completed' || sess.status === 'cancelled';
            const isOrganizer = sess.created_by === user?.id;
            const dt = new Date(sess.scheduled_at);

            return (
              <div key={sess.id} className={`bg-white/[0.03] border border-white/5 rounded-xl p-4 ${isPast ? 'opacity-60' : ''}`}>
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <p className="text-white text-sm font-medium">{sess.title}</p>
                    {sess.description && <p className="text-dark-500 text-xs mt-0.5">{sess.description}</p>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[10px] px-2 py-0.5 rounded-full border ${getStatusBadge(sess.status)}`}>
                      {sess.status.replace('_', ' ')}
                    </span>
                    {isOrganizer && isUpcoming && (
                      <button onClick={() => handleDelete(sess.id)} className="text-dark-500 hover:text-red-400 p-1"><Trash2 className="w-3.5 h-3.5" /></button>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4 text-dark-400 text-xs mb-3">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {dt.toLocaleDateString()}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {sess.duration_minutes}min</span>
                  <span className="flex items-center gap-1"><Users className="w-3 h-3" /> {sess.attendee_count}{sess.max_participants ? `/${sess.max_participants}` : ''}</span>
                </div>

                {/* Attendee avatars */}
                {sess.attendees?.length > 0 && (
                  <div className="flex items-center gap-1 mb-3">
                    {sess.attendees.filter(a => a.status === 'going').slice(0, 5).map((a) => (
                      <div key={a.id} className="w-6 h-6 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-[9px] font-bold" title={a.attendee?.name}>
                        {a.attendee?.name?.charAt(0)?.toUpperCase() || '?'}
                      </div>
                    ))}
                    {sess.attendees.filter(a => a.status === 'going').length > 5 && (
                      <span className="text-dark-500 text-[10px]">+{sess.attendees.filter(a => a.status === 'going').length - 5}</span>
                    )}
                  </div>
                )}

                {/* RSVP buttons */}
                {isUpcoming && (
                  <div className="flex items-center gap-2">
                    <button onClick={() => handleRsvp(sess.id, 'going')} className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors ${sess.my_rsvp === 'going' ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-white/5 text-dark-300 border border-white/10 hover:bg-white/10'}`}>
                      <CheckCircle className="w-3 h-3" /> Going
                    </button>
                    <button onClick={() => handleRsvp(sess.id, 'maybe')} className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors ${sess.my_rsvp === 'maybe' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' : 'bg-white/5 text-dark-300 border border-white/10 hover:bg-white/10'}`}>
                      <HelpCircle className="w-3 h-3" /> Maybe
                    </button>
                    <button onClick={() => handleRsvp(sess.id, 'not_going')} className={`text-xs px-3 py-1.5 rounded-lg flex items-center gap-1 transition-colors ${sess.my_rsvp === 'not_going' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 'bg-white/5 text-dark-300 border border-white/10 hover:bg-white/10'}`}>
                      <XCircle className="w-3 h-3" /> Can't Make It
                    </button>
                  </div>
                )}

                <div className="text-dark-600 text-[10px] mt-2">Organized by {sess.organizer?.name}</div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   LEADERBOARD & ACTIVITY PANEL
   ═══════════════════════════════════════════════════ */
const LeaderboardPanel = ({ community }) => {
  const { user } = useAuthStore();
  const [leaderboard, setLeaderboard] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        const [lb, st] = await Promise.all([
          api.get(`/communities/${community.id}/leaderboard`),
          api.get(`/communities/${community.id}/stats`),
        ]);
        setLeaderboard(lb.data.data);
        setStats(st.data.data);
      } catch { /* silent */ }
      finally { setLoading(false); }
    };
    fetchData();
  }, [community.id]);

  const getRankIcon = (rank) => {
    if (rank === 1) return <Trophy className="w-4 h-4 text-yellow-400" />;
    if (rank === 2) return <Trophy className="w-4 h-4 text-gray-300" />;
    if (rank === 3) return <Trophy className="w-4 h-4 text-amber-600" />;
    return <span className="text-dark-500 text-xs font-mono w-4 text-center">{rank}</span>;
  };

  if (loading) return <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 text-primary-400 animate-spin" /></div>;

  return (
    <div className="space-y-6">
      {/* Community Stats */}
      {stats && (
        <div>
          <h4 className="text-white text-sm font-semibold flex items-center gap-2 mb-3">
            <BarChart3 className="w-4 h-4 text-emerald-400" /> Community Stats
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {[
              { label: 'Members', value: stats.member_count, icon: Users, color: 'text-primary-400' },
              { label: 'Messages', value: stats.total_messages, icon: MessageSquare, color: 'text-blue-400' },
              { label: 'Resources', value: stats.total_resources, icon: Link2, color: 'text-green-400' },
              { label: 'Sessions', value: stats.total_sessions, icon: Calendar, color: 'text-cyan-400' },
              { label: 'Active Polls', value: stats.active_polls, icon: BarChart3, color: 'text-purple-400' },
            ].map((s) => (
              <div key={s.label} className="bg-white/[0.03] border border-white/5 rounded-xl p-3 text-center">
                <s.icon className={`w-4 h-4 ${s.color} mx-auto mb-1`} />
                <div className="text-white font-bold text-lg">{s.value}</div>
                <div className="text-dark-500 text-[10px]">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Leaderboard */}
      <div>
        <h4 className="text-white text-sm font-semibold flex items-center gap-2 mb-3">
          <Trophy className="w-4 h-4 text-yellow-400" /> Leaderboard
        </h4>
        {leaderboard.length === 0 ? (
          <p className="text-dark-500 text-sm text-center py-4">No activity yet.</p>
        ) : (
          <div className="space-y-2">
            {leaderboard.map((mem) => {
              const isMe = mem.user_id === user?.id;
              return (
                <div key={mem.user_id} className={`bg-white/[0.03] border rounded-xl p-3 flex items-center gap-3 ${isMe ? 'border-primary-500/20' : 'border-white/5'} ${mem.rank <= 3 ? 'bg-white/[0.05]' : ''}`}>
                  <div className="w-6 flex justify-center">{getRankIcon(mem.rank)}</div>
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-500 to-accent-500 flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                    {mem.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <span className="text-white text-sm font-medium truncate block">{mem.name} {isMe && <span className="text-dark-500 text-xs">(you)</span>}</span>
                    <div className="flex items-center gap-3 text-[10px] text-dark-500">
                      <span>{mem.messages_count} msgs</span>
                      <span>{mem.materials_count} materials</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-yellow-400">
                    <Star className="w-3.5 h-3.5" />
                    <span className="text-sm font-bold">{mem.points}</span>
                    <span className="text-dark-500 text-[10px]">pts</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   MAIN COMMUNITIES PAGE
   ═══════════════════════════════════════════════════ */
const CommunitiesPage = () => {
  const { user } = useAuthStore();
  const [communities, setCommunities] = useState([]);
  const [publicCommunities, setPublicCommunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showDiscover, setShowDiscover] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joining, setJoining] = useState(false);
  const [creating, setCreating] = useState(false);

  const [selectedCommunity, setSelectedCommunity] = useState(null);
  const [detailTab, setDetailTab] = useState('overview');
  const [communityMaterials, setCommunityMaterials] = useState([]);
  const [loadingMaterials, setLoadingMaterials] = useState(false);
  const [chatCommunity, setChatCommunity] = useState(null);

  const [createName, setCreateName] = useState('');
  const [createDesc, setCreateDesc] = useState('');
  const [createPrivate, setCreatePrivate] = useState(true);

  const fetchMyCommunities = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/communities');
      setCommunities(data.data);
    } catch (err) {
      toast.error('Failed to load communities.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPublicCommunities = async () => {
    try {
      const { data } = await api.get('/communities/discover');
      setPublicCommunities(data.data);
    } catch { /* silent */ }
  };

  useEffect(() => { fetchMyCommunities(); }, []);

  const handleCreate = async () => {
    if (!createName.trim()) { toast.error('Community name is required.'); return; }
    setCreating(true);
    try {
      await api.post('/communities', { name: createName.trim(), description: createDesc.trim() || null, is_private: createPrivate });
      toast.success('Community created!');
      setShowCreate(false);
      setCreateName('');
      setCreateDesc('');
      setCreatePrivate(true);
      fetchMyCommunities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to create community.');
    } finally {
      setCreating(false);
    }
  };

  const handleJoinByCode = async () => {
    if (!joinCode.trim()) { toast.error('Enter an invite code.'); return; }
    setJoining(true);
    try {
      const { data } = await api.post('/communities/join', { invite_code: joinCode.trim() });
      toast.success(data.message);
      setJoinCode('');
      fetchMyCommunities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid invite code.');
    } finally {
      setJoining(false);
    }
  };

  const handleJoinPublic = async (communityId) => {
    try {
      await api.post(`/communities/${communityId}/join`);
      toast.success('Joined!');
      fetchMyCommunities();
      fetchPublicCommunities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to join.');
    }
  };

  const handleLeave = async (communityId) => {
    if (!confirm('Leave this community?')) return;
    try {
      await api.post(`/communities/${communityId}/leave`);
      toast.success('Left the community.');
      setSelectedCommunity(null);
      fetchMyCommunities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to leave.');
    }
  };

  const handleDelete = async (communityId) => {
    if (!confirm('Delete this community? This cannot be undone.')) return;
    try {
      await api.delete(`/communities/${communityId}`);
      toast.success('Community deleted.');
      setSelectedCommunity(null);
      fetchMyCommunities();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete.');
    }
  };

  const copyInvite = (code) => { navigator.clipboard.writeText(code); toast.success('Invite code copied!'); };

  const openCommunityDetail = async (comm) => {
    setSelectedCommunity(comm);
    setDetailTab('overview');
    setLoadingMaterials(true);
    try {
      const { data } = await api.get(`/communities/${comm.id}/materials`);
      setCommunityMaterials(data.data);
    } catch { setCommunityMaterials([]); }
    finally { setLoadingMaterials(false); }
  };

  const refreshSelected = async () => {
    if (!selectedCommunity) return;
    try {
      const { data } = await api.get('/communities');
      setCommunities(data.data);
      const updated = data.data.find(c => c.id === selectedCommunity.id);
      if (updated) setSelectedCommunity(updated);
    } catch { /* silent */ }
  };

  // ── Chat view ──────────────────
  if (chatCommunity) {
    return (
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="glass-card overflow-hidden">
        <CommunityChat community={chatCommunity} onBack={() => setChatCommunity(null)} />
      </motion.div>
    );
  }

  // ── Detail view ────────────────
  if (selectedCommunity) {
    const isAdmin = selectedCommunity.myRole === 'admin';
    const isCreator = selectedCommunity.creator_id === user?.id;
    const tabs = [
      { key: 'overview', label: 'Overview', icon: Eye },
      { key: 'members', label: 'Members', icon: Users },
      { key: 'resources', label: 'Resources', icon: Link2 },
      { key: 'sessions', label: 'Sessions', icon: Calendar },
      { key: 'polls', label: 'Polls', icon: BarChart3 },
      { key: 'rules', label: 'Rules', icon: ScrollText },
      { key: 'leaderboard', label: 'Leaderboard', icon: Trophy },
      ...(isAdmin ? [{ key: 'settings', label: 'Settings', icon: Settings }] : []),
    ];

    return (
      <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.08 } } }} className="space-y-6">
        <motion.div variants={fadeUp} className="flex items-center gap-4">
          <button onClick={() => setSelectedCommunity(null)} className="text-dark-400 hover:text-white p-2 rounded-xl hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3 flex-1">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-400 flex items-center justify-center text-white font-bold text-lg">
              {selectedCommunity.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 className="text-xl font-display font-bold text-white">{selectedCommunity.name}</h1>
              <div className="flex items-center gap-3 text-dark-400 text-xs mt-0.5">
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {selectedCommunity.member_count} members</span>
                {selectedCommunity.is_private ? (
                  <span className="flex items-center gap-1 text-yellow-400"><Lock className="w-3 h-3" /> Private</span>
                ) : (
                  <span className="flex items-center gap-1 text-green-400"><Globe className="w-3 h-3" /> Public</span>
                )}
                {isAdmin && <span className="text-primary-400">Admin</span>}
              </div>
            </div>
          </div>
          <button onClick={() => setChatCommunity(selectedCommunity)} className="btn-primary text-sm flex items-center gap-2">
            <Send className="w-4 h-4" /> Open Chat
          </button>
        </motion.div>

        <motion.div variants={fadeUp} className="flex gap-1 bg-white/[0.02] border border-white/5 rounded-xl p-1 overflow-x-auto scrollbar-thin">
          {tabs.map((tab) => (
            <button key={tab.key} onClick={() => setDetailTab(tab.key)} className={`flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${detailTab === tab.key ? 'bg-primary-500/20 text-primary-400' : 'text-dark-400 hover:text-white hover:bg-white/5'}`}>
              <tab.icon className="w-3.5 h-3.5" /> {tab.label}
            </button>
          ))}
        </motion.div>

        <motion.div variants={fadeUp} className="glass-card p-6">
          {detailTab === 'overview' && (
            <div className="space-y-6">
              {selectedCommunity.description && (
                <div>
                  <h4 className="text-dark-400 text-xs uppercase tracking-wider mb-2">About</h4>
                  <p className="text-dark-300 text-sm">{selectedCommunity.description}</p>
                </div>
              )}

              {selectedCommunity.invite_code && (
                <div>
                  <h4 className="text-dark-400 text-xs uppercase tracking-wider mb-2">Invite Code</h4>
                  <div className="bg-white/[0.03] border border-white/10 rounded-xl p-3 flex items-center justify-between">
                    <div className="text-white font-mono font-bold text-lg tracking-wider">{selectedCommunity.invite_code}</div>
                    <button onClick={() => copyInvite(selectedCommunity.invite_code)} className="text-dark-300 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors">
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}

              <div>
                <h4 className="text-dark-400 text-xs uppercase tracking-wider mb-2 flex items-center gap-2">
                  <BookOpen className="w-3.5 h-3.5" /> Member Materials
                </h4>
                {loadingMaterials ? (
                  <div className="flex items-center gap-2 text-dark-400 text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Loading...</div>
                ) : communityMaterials.length === 0 ? (
                  <p className="text-dark-500 text-sm">No materials shared yet.</p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {communityMaterials.map((mat) => (
                      <div key={mat.id} className="bg-white/[0.03] border border-white/5 rounded-lg p-3 flex items-center justify-between">
                        <div>
                          <div className="text-white text-sm font-medium">{mat.title}</div>
                          <div className="text-dark-500 text-xs">by {mat.author?.name || 'Unknown'}</div>
                        </div>
                        <span className="text-xs text-dark-400 uppercase bg-white/5 px-2 py-0.5 rounded">{mat.file_type}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="border-t border-white/5 pt-4">
                {isCreator ? (
                  <p className="text-dark-500 text-xs">You are the owner. Use Settings to manage or delete.</p>
                ) : (
                  <button onClick={() => handleLeave(selectedCommunity.id)} className="text-orange-400 hover:text-orange-300 text-sm flex items-center gap-2 transition-colors">
                    <LogOut className="w-4 h-4" /> Leave Community
                  </button>
                )}
              </div>
            </div>
          )}

          {detailTab === 'members' && (
            <MembersPanel community={selectedCommunity} myRole={selectedCommunity.myRole} onRefresh={refreshSelected} />
          )}

          {detailTab === 'resources' && (
            <ResourcesPanel community={selectedCommunity} />
          )}

          {detailTab === 'sessions' && (
            <SessionsPanel community={selectedCommunity} />
          )}

          {detailTab === 'polls' && (
            <PollsPanel community={selectedCommunity} />
          )}

          {detailTab === 'rules' && (
            <RulesPanel community={selectedCommunity} />
          )}

          {detailTab === 'leaderboard' && (
            <LeaderboardPanel community={selectedCommunity} />
          )}

          {detailTab === 'settings' && isAdmin && (
            <SettingsPanel community={selectedCommunity} onRefresh={refreshSelected} onDelete={() => handleDelete(selectedCommunity.id)} />
          )}
        </motion.div>
      </motion.div>
    );
  }

  // ── Community List view ────────
  return (
    <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.08 } } }} className="space-y-8">
      <motion.div variants={fadeUp} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Communities</h1>
          <p className="text-dark-400 text-sm mt-1">Join or create study groups with real-time chat</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <input type="text" placeholder="Enter invite code" value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} onKeyDown={(e) => e.key === 'Enter' && handleJoinByCode()} className="input-field text-sm w-40" maxLength={10} />
            <button onClick={handleJoinByCode} disabled={joining} className="btn-secondary text-sm px-4 py-3">
              {joining ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Join'}
            </button>
          </div>
          <button onClick={() => { setShowDiscover(!showDiscover); if (!showDiscover) fetchPublicCommunities(); }} className="btn-secondary text-sm flex items-center gap-2">
            <Search className="w-4 h-4" /> Discover
          </button>
          <button onClick={() => setShowCreate(!showCreate)} className="btn-primary text-sm flex items-center gap-2">
            <Plus className="w-4 h-4" /> Create
          </button>
        </div>
      </motion.div>

      <AnimatePresence>
        {showCreate && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="glass-card p-6">
            <h3 className="text-white font-semibold mb-4">Create New Community</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input type="text" placeholder="Community name" value={createName} onChange={(e) => setCreateName(e.target.value)} className="input-field text-sm" maxLength={150} />
              <input type="text" placeholder="Description (optional)" value={createDesc} onChange={(e) => setCreateDesc(e.target.value)} className="input-field text-sm" />
            </div>
            <div className="flex items-center gap-4 mt-4">
              <label className="flex items-center gap-2 text-dark-300 text-sm cursor-pointer">
                <input type="checkbox" className="accent-primary-500" checked={createPrivate} onChange={(e) => setCreatePrivate(e.target.checked)} />
                Private (invite-only)
              </label>
              <button onClick={handleCreate} disabled={creating} className="btn-primary text-sm px-6 flex items-center gap-2">
                {creating && <Loader2 className="w-4 h-4 animate-spin" />}
                Create Community
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {showDiscover && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="glass-card p-6">
            <h3 className="text-white font-semibold mb-4">Discover Public Communities</h3>
            {publicCommunities.length === 0 ? (
              <p className="text-dark-400 text-sm">No public communities to discover right now.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {publicCommunities.map((comm) => (
                  <div key={comm.id} className="bg-white/[0.03] border border-white/5 rounded-xl p-4 flex items-center justify-between">
                    <div>
                      <div className="text-white text-sm font-medium">{comm.name}</div>
                      <div className="text-dark-400 text-xs mt-1"><Users className="w-3 h-3 inline mr-1" />{comm.member_count} members</div>
                    </div>
                    <button onClick={() => handleJoinPublic(comm.id)} className="btn-primary text-xs px-3 py-1.5">Join</button>
                  </div>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {loading ? (
        <div className="text-center py-12">
          <Loader2 className="w-8 h-8 animate-spin text-primary-400 mx-auto mb-3" />
          <p className="text-dark-400 text-sm">Loading communities...</p>
        </div>
      ) : communities.length === 0 ? (
        <motion.div variants={fadeUp} className="glass-card p-10 text-center">
          <Users className="w-12 h-12 text-dark-500 mx-auto mb-3" />
          <h3 className="text-white font-semibold mb-1">No communities yet</h3>
          <p className="text-dark-400 text-sm mb-4">Create your own study group or join one using an invite code.</p>
          <button onClick={() => setShowCreate(true)} className="btn-primary text-sm"><Plus className="w-4 h-4 inline mr-1" /> Create Your First Community</button>
        </motion.div>
      ) : (
        <motion.div variants={{ visible: { transition: { staggerChildren: 0.06 } } }} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {communities.map((comm, i) => (
            <motion.div key={comm.id} variants={fadeUp} custom={i} className="glass-card p-6 cursor-pointer hover:border-white/10 transition-colors" onClick={() => openCommunityDetail(comm)}>
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-emerald-400 flex items-center justify-center text-white font-bold text-lg">
                  {comm.name.charAt(0).toUpperCase()}
                </div>
                <div className="flex items-center gap-2">
                  {comm.myRole === 'admin' && <span className="text-xs text-primary-400 bg-primary-500/10 px-2 py-0.5 rounded-full">Admin</span>}
                  {comm.myRole === 'moderator' && <span className="text-xs text-blue-400 bg-blue-500/10 px-2 py-0.5 rounded-full">Mod</span>}
                  {comm.is_private ? (
                    <span className="flex items-center gap-1 text-xs text-yellow-400 bg-yellow-500/10 px-2 py-1 rounded-full"><Lock className="w-3 h-3" /> Private</span>
                  ) : (
                    <span className="flex items-center gap-1 text-xs text-green-400 bg-green-500/10 px-2 py-1 rounded-full"><Globe className="w-3 h-3" /> Public</span>
                  )}
                </div>
              </div>
              <h3 className="text-white font-semibold text-sm mb-1">{comm.name}</h3>
              {comm.description && <p className="text-dark-500 text-xs mb-2 line-clamp-2">{comm.description}</p>}
              <div className="flex items-center gap-4 text-dark-400 text-xs mb-4">
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {comm.member_count} members</span>
                {comm.creator && <span className="text-dark-500">by {comm.creator.name}</span>}
              </div>
              <div className="flex items-center gap-2 pt-3 border-t border-white/5">
                <button onClick={(e) => { e.stopPropagation(); setChatCommunity(comm); }} className="btn-primary text-xs flex items-center justify-center gap-1.5 py-2 px-3">
                  <Send className="w-3.5 h-3.5" /> Chat
                </button>
                <button onClick={(e) => { e.stopPropagation(); openCommunityDetail(comm); }} className="btn-secondary text-xs flex-1 flex items-center justify-center gap-1.5 py-2">
                  <Eye className="w-3.5 h-3.5" /> Details
                </button>
                {comm.invite_code && (
                  <button onClick={(e) => { e.stopPropagation(); copyInvite(comm.invite_code); }} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-dark-300 hover:text-white text-xs transition-colors">
                    <Copy className="w-3.5 h-3.5" /> {comm.invite_code}
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      )}
    </motion.div>
  );
};

export default CommunitiesPage;
