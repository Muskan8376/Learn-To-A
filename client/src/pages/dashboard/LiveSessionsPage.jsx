import { useCallback, useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, CheckCircle, Clock, HelpCircle, Loader2, Users, Video, XCircle } from 'lucide-react';
import toast from 'react-hot-toast';
import { useNavigate } from 'react-router-dom';
import api from '../../services/api';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5 } }),
};

const LiveSessionsPage = () => {
  const navigate = useNavigate();
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingSessionId, setUpdatingSessionId] = useState(null);
  const [timeFilter, setTimeFilter] = useState('all');
  const [communityFilter, setCommunityFilter] = useState('all');
  const [nowMs, setNowMs] = useState(Date.now());

  const fetchUpcoming = useCallback(async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/communities/sessions/upcoming');
      setSessions(data?.data || []);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to load upcoming sessions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUpcoming();
    const refreshId = setInterval(fetchUpcoming, 120000);
    return () => clearInterval(refreshId);
  }, [fetchUpcoming]);

  useEffect(() => {
    const clockId = setInterval(() => setNowMs(Date.now()), 30000);
    return () => clearInterval(clockId);
  }, []);

  const handleRsvp = async (communityId, sessionId, status) => {
    try {
      setUpdatingSessionId(sessionId);
      await api.post(`/communities/${communityId}/sessions/${sessionId}/rsvp`, { status });
      setSessions((prev) => prev.map((session) => {
        if (session.id !== sessionId) return session;
        let nextCount = session.attendee_count || 0;
        if (session.my_rsvp === 'going' && status !== 'going') nextCount -= 1;
        if (session.my_rsvp !== 'going' && status === 'going') nextCount += 1;
        return {
          ...session,
          my_rsvp: status,
          attendee_count: Math.max(nextCount, 0),
        };
      }));
      toast.success(`RSVP updated to ${status.replace('_', ' ')}.`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update RSVP.');
    } finally {
      setUpdatingSessionId(null);
    }
  };

  const handleJoinNow = async (session) => {
    try {
      if (session.my_rsvp !== 'going') {
        setUpdatingSessionId(session.id);
        await api.post(`/communities/${session.community_id}/sessions/${session.id}/rsvp`, { status: 'going' });
        setSessions((prev) => prev.map((s) => (s.id === session.id ? { ...s, my_rsvp: 'going' } : s)));
      }
      toast.success('Opening community workspace for this live session.');
      navigate('/dashboard/communities');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Unable to join this session right now.');
    } finally {
      setUpdatingSessionId(null);
    }
  };

  const visibleSessions = useMemo(() => {
    const now = new Date(nowMs);
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const endOfToday = new Date(startOfToday);
    endOfToday.setDate(endOfToday.getDate() + 1);
    const endOfWeek = new Date(now);
    endOfWeek.setDate(endOfWeek.getDate() + 7);

    return sessions.filter((session) => {
      const start = new Date(session.scheduled_at);
      const duration = Number(session.duration_minutes || 60);
      const end = new Date(start.getTime() + (duration * 60 * 1000));
      const isLive = now >= start && now < end;

      if (end <= now) return false;
      if (communityFilter !== 'all' && session.community_id !== communityFilter) return false;

      if (timeFilter === 'live') return isLive;
      if (timeFilter === 'today') return start >= startOfToday && start < endOfToday;
      if (timeFilter === 'week') return start >= now && start <= endOfWeek;
      return true;
    });
  }, [sessions, timeFilter, communityFilter, nowMs]);

  const communityOptions = useMemo(() => {
    const map = new Map();
    sessions.forEach((session) => {
      if (session.community?.id && session.community?.name) {
        map.set(session.community.id, session.community.name);
      }
    });
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [sessions]);

  const stats = useMemo(() => {
    const total = visibleSessions.length;
    const going = visibleSessions.filter((s) => s.my_rsvp === 'going').length;
    const thisWeek = visibleSessions.filter((s) => {
      const dt = new Date(s.scheduled_at);
      const now = new Date();
      const inSevenDays = new Date(now);
      inSevenDays.setDate(inSevenDays.getDate() + 7);
      return dt >= now && dt <= inSevenDays;
    }).length;
    return { total, going, thisWeek };
  }, [visibleSessions]);

  return (
    <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.08 } } }} className="space-y-8">
      <motion.div variants={fadeUp} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Live Sessions</h1>
          <p className="text-dark-400 text-sm mt-1">Your upcoming community study sessions are listed here.</p>
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="glass-card p-4">
          <p className="text-dark-500 text-xs uppercase tracking-wide">Upcoming</p>
          <p className="text-white text-2xl font-display font-bold mt-1">{stats.total}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-dark-500 text-xs uppercase tracking-wide">Going</p>
          <p className="text-green-400 text-2xl font-display font-bold mt-1">{stats.going}</p>
        </div>
        <div className="glass-card p-4">
          <p className="text-dark-500 text-xs uppercase tracking-wide">This Week</p>
          <p className="text-cyan-400 text-2xl font-display font-bold mt-1">{stats.thisWeek}</p>
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="glass-card p-4 flex flex-col sm:flex-row gap-3 sm:items-center">
        <div className="flex items-center gap-2">
          <label htmlFor="time-filter" className="text-dark-400 text-xs">Time</label>
          <select
            id="time-filter"
            className="bg-white/5 border border-white/10 text-dark-200 text-sm rounded-lg px-3 py-1.5 outline-none"
            value={timeFilter}
            onChange={(e) => setTimeFilter(e.target.value)}
          >
            <option value="all">All</option>
            <option value="live">Live now</option>
            <option value="today">Today</option>
            <option value="week">This week</option>
          </select>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="community-filter" className="text-dark-400 text-xs">Community</label>
          <select
            id="community-filter"
            className="bg-white/5 border border-white/10 text-dark-200 text-sm rounded-lg px-3 py-1.5 outline-none"
            value={communityFilter}
            onChange={(e) => setCommunityFilter(e.target.value)}
          >
            <option value="all">All communities</option>
            {communityOptions.map((community) => (
              <option key={community.id} value={community.id}>{community.name}</option>
            ))}
          </select>
        </div>
      </motion.div>

      <motion.div variants={fadeUp} className="glass-card p-5 space-y-4">
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
          </div>
        ) : visibleSessions.length === 0 ? (
          <div className="text-center py-10">
            <Video className="w-12 h-12 text-dark-500 mx-auto mb-3" />
            <h2 className="text-white font-display font-bold text-lg">No Sessions Match This Filter</h2>
            <p className="text-dark-400 text-sm mt-1">Try another filter or schedule a new session from Communities.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {visibleSessions.map((session) => {
              const dt = new Date(session.scheduled_at);
              const now = new Date(nowMs);
              const end = new Date(dt.getTime() + (Number(session.duration_minutes || 60) * 60 * 1000));
              const isLive = now >= dt && now < end;
              const goingCount = session.attendees?.filter((a) => a.status === 'going').length || session.attendee_count || 0;

              return (
                <div key={session.id} className="bg-white/[0.03] border border-white/8 rounded-xl p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-white text-base font-semibold">{session.title}</p>
                      <p className="text-dark-400 text-xs mt-1">{session.community?.name} • Organized by {session.organizer?.name || 'Unknown'}</p>
                      {session.description && <p className="text-dark-500 text-sm mt-2">{session.description}</p>}
                    </div>
                    <span className={`text-[10px] px-2 py-1 rounded-full border ${isLive ? 'border-green-500/30 bg-green-500/10 text-green-300' : 'border-blue-500/20 bg-blue-500/10 text-blue-300'}`}>
                      {isLive ? 'live now' : 'upcoming'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 text-dark-300 text-xs mt-3">
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {dt.toLocaleDateString()}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                    <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {session.duration_minutes} min</span>
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {goingCount}{session.max_participants ? `/${session.max_participants}` : ''}</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 mt-4">
                    {isLive && (
                      <button
                        onClick={() => handleJoinNow(session)}
                        disabled={updatingSessionId === session.id}
                        className="text-xs px-3 py-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/20 text-emerald-200 hover:bg-emerald-500/25 transition-colors"
                      >
                        <span className="flex items-center gap-1"><Video className="w-3.5 h-3.5" /> Join now</span>
                      </button>
                    )}
                    <button
                      onClick={() => handleRsvp(session.community_id, session.id, 'going')}
                      disabled={updatingSessionId === session.id}
                      className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${session.my_rsvp === 'going' ? 'bg-green-500/20 text-green-300 border-green-500/30' : 'bg-white/5 text-dark-300 border-white/10 hover:bg-white/10'}`}
                    >
                      <span className="flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Going</span>
                    </button>
                    <button
                      onClick={() => handleRsvp(session.community_id, session.id, 'maybe')}
                      disabled={updatingSessionId === session.id}
                      className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${session.my_rsvp === 'maybe' ? 'bg-yellow-500/20 text-yellow-300 border-yellow-500/30' : 'bg-white/5 text-dark-300 border-white/10 hover:bg-white/10'}`}
                    >
                      <span className="flex items-center gap-1"><HelpCircle className="w-3.5 h-3.5" /> Maybe</span>
                    </button>
                    <button
                      onClick={() => handleRsvp(session.community_id, session.id, 'not_going')}
                      disabled={updatingSessionId === session.id}
                      className={`text-xs px-3 py-1.5 rounded-lg border transition-colors ${session.my_rsvp === 'not_going' ? 'bg-red-500/20 text-red-300 border-red-500/30' : 'bg-white/5 text-dark-300 border-white/10 hover:bg-white/10'}`}
                    >
                      <span className="flex items-center gap-1"><XCircle className="w-3.5 h-3.5" /> Can't make it</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </motion.div>

      <motion.div variants={fadeUp} className="text-dark-500 text-xs">
        Note: live video streaming is still in progress, but scheduling and RSVP for upcoming sessions is now active.
      </motion.div>
    </motion.div>
  );
};

export default LiveSessionsPage;
