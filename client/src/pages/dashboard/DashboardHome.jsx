import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Upload, BookOpen, Brain, Users, TrendingUp, Clock, FileText, Headphones } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../../services/api';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5 } }),
};

const DashboardHome = () => {
  const [stats, setStats] = useState({ materials: 0, total: 0, dueToday: 0, communities: 0 });
  const [recentMaterials, setRecentMaterials] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [materialsRes, flashcardStatsRes, communitiesRes] = await Promise.allSettled([
          api.get('/materials'),
          api.get('/flashcards/stats'),
          api.get('/communities'),
        ]);

        const materials = materialsRes.status === 'fulfilled' ? materialsRes.value.data.data : [];
        const fcStats = flashcardStatsRes.status === 'fulfilled' ? flashcardStatsRes.value.data.data : { total: 0, dueToday: 0 };
        const communities = communitiesRes.status === 'fulfilled' ? communitiesRes.value.data.data : [];

        setStats({
          materials: materials.length,
          total: fcStats.total,
          dueToday: fcStats.dueToday,
          communities: communities.length,
        });

        setRecentMaterials(materials.slice(0, 5));
      } catch (err) {
        console.error('Failed to load dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const statCards = [
    { label: 'Materials Uploaded', value: stats.materials, icon: <BookOpen className="w-5 h-5" />, color: 'from-blue-500 to-cyan-400' },
    { label: 'Flashcards Created', value: stats.total, icon: <Brain className="w-5 h-5" />, color: 'from-purple-500 to-pink-400' },
    { label: 'Cards Due Today', value: stats.dueToday, icon: <Clock className="w-5 h-5" />, color: 'from-orange-500 to-yellow-400' },
    { label: 'Communities Joined', value: stats.communities, icon: <Users className="w-5 h-5" />, color: 'from-green-500 to-emerald-400' },
  ];

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
      className="space-y-8"
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <motion.div key={i} variants={fadeUp} custom={i} className="glass-card p-5">
            <div className="flex items-center justify-between mb-3">
              <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center text-white`}>
                {stat.icon}
              </div>
              {!loading && <TrendingUp className="w-4 h-4 text-green-400" />}
            </div>
            <div className="text-2xl font-display font-bold text-white">
              {loading ? '—' : stat.value}
            </div>
            <div className="text-dark-400 text-sm mt-1">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      {/* Quick Actions */}
      <motion.div variants={fadeUp} custom={4}>
        <h3 className="text-white font-display font-semibold text-lg mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Link to="/dashboard/library" className="glass-card p-5 flex items-center gap-4 group cursor-pointer">
            <div className="w-12 h-12 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 group-hover:scale-110 transition-transform">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <div className="text-white font-medium">Upload Material</div>
              <div className="text-dark-400 text-sm">PDF or Audio file</div>
            </div>
          </Link>

          <Link to="/dashboard/flashcards" className="glass-card p-5 flex items-center gap-4 group cursor-pointer">
            <div className="w-12 h-12 rounded-xl bg-purple-500/10 border border-purple-500/20 flex items-center justify-center text-purple-400 group-hover:scale-110 transition-transform">
              <Brain className="w-6 h-6" />
            </div>
            <div>
              <div className="text-white font-medium">Review Flashcards</div>
              <div className="text-dark-400 text-sm">
                {loading ? '...' : `${stats.dueToday} cards due today`}
              </div>
            </div>
          </Link>

          <Link to="/dashboard/communities" className="glass-card p-5 flex items-center gap-4 group cursor-pointer">
            <div className="w-12 h-12 rounded-xl bg-green-500/10 border border-green-500/20 flex items-center justify-center text-green-400 group-hover:scale-110 transition-transform">
              <Users className="w-6 h-6" />
            </div>
            <div>
              <div className="text-white font-medium">Join Community</div>
              <div className="text-dark-400 text-sm">Study with peers</div>
            </div>
          </Link>
        </div>
      </motion.div>

      {/* Recent Materials */}
      <motion.div variants={fadeUp} custom={5}>
        <h3 className="text-white font-display font-semibold text-lg mb-4">Recent Uploads</h3>
        <div className="glass-card overflow-hidden">
          {loading ? (
            <div className="px-5 py-8 text-center text-dark-400 text-sm">Loading...</div>
          ) : recentMaterials.length === 0 ? (
            <div className="px-5 py-8 text-center">
              <p className="text-dark-400 text-sm">No materials yet.</p>
              <Link to="/dashboard/library" className="text-primary-400 text-sm hover:underline mt-1 inline-block">
                Upload your first file →
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {recentMaterials.map((mat) => (
                <div key={mat.id} className="flex items-center justify-between px-5 py-4 hover:bg-white/[0.02] transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold ${
                      mat.file_type === 'pdf' ? 'bg-red-500/10 text-red-400' : 'bg-blue-500/10 text-blue-400'
                    }`}>
                      {mat.file_type === 'pdf' ? <FileText className="w-4 h-4" /> : <Headphones className="w-4 h-4" />}
                    </div>
                    <div>
                      <div className="text-white text-sm font-medium">{mat.title}</div>
                      <div className="text-dark-500 text-xs">{formatDate(mat.created_at)}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    {mat.flashcard_count > 0 && (
                      <span className="text-dark-400 text-xs">{mat.flashcard_count} cards</span>
                    )}
                    <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      mat.processing_status === 'completed'
                        ? 'bg-green-500/10 text-green-400'
                        : mat.processing_status === 'failed'
                          ? 'bg-red-500/10 text-red-400'
                          : 'bg-yellow-500/10 text-yellow-400'
                    }`}>
                      {mat.processing_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
};

export default DashboardHome;
