import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Brain, RotateCcw, ThumbsDown, Minus, ThumbsUp, Sparkles, Loader2, BookOpen } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.5 } },
};

const FlashcardsPage = () => {
  const [cards, setCards] = useState([]);
  const [stats, setStats] = useState({ total: 0, dueToday: 0, mastered: 0, learning: 0 });
  const [currentIndex, setCurrentIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rating, setRating] = useState(false); // tracks if a rate request is in-flight

  const currentCard = cards[currentIndex];

  // ── Fetch due cards + stats ────────────────────────────
  const fetchData = useCallback(async () => {
    try {
      const [reviewRes, statsRes] = await Promise.all([
        api.get('/flashcards/review'),
        api.get('/flashcards/stats'),
      ]);
      setCards(reviewRes.data.data || []);
      setStats(statsRes.data.data || stats);
      setCurrentIndex(0);
      setFlipped(false);
      setCompleted(false);
    } catch (err) {
      console.error('Failed to fetch flashcards:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ── Rate a flashcard ────────────────────────────────────
  const handleRate = async (ratingValue) => {
    if (!currentCard || rating) return;
    setRating(true);

    try {
      await api.post(`/flashcards/${currentCard.id}/rate`, { rating: ratingValue });

      setFlipped(false);

      if (currentIndex < cards.length - 1) {
        setTimeout(() => setCurrentIndex((prev) => prev + 1), 200);
      } else {
        setCompleted(true);
      }

      // Refresh stats quietly
      const { data } = await api.get('/flashcards/stats');
      setStats(data.data || stats);
    } catch (err) {
      toast.error('Failed to rate flashcard.');
    } finally {
      setRating(false);
    }
  };

  const handleRestart = () => {
    setLoading(true);
    fetchData();
  };

  // ── Render ─────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
      </div>
    );
  }

  return (
    <motion.div initial="hidden" animate="visible" variants={{ visible: { transition: { staggerChildren: 0.08 } } }} className="space-y-8">
      {/* Stats Bar */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Total Cards', value: stats.total, color: 'text-primary-400' },
          { label: 'Due Today', value: stats.dueToday, color: 'text-yellow-400' },
          { label: 'Mastered', value: stats.mastered, color: 'text-green-400' },
          { label: 'Learning', value: stats.learning, color: 'text-blue-400' },
        ].map((stat) => (
          <div key={stat.label} className="glass-card p-4 text-center">
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            <p className="text-xs text-gray-500 mt-1">{stat.label}</p>
          </div>
        ))}
      </motion.div>

      {/* Header */}
      <motion.div variants={fadeUp} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Flashcards Review</h1>
          <p className="text-dark-400 text-sm mt-1">
            {cards.length === 0
              ? 'No cards due for review!'
              : completed
              ? 'Session complete!'
              : `Card ${currentIndex + 1} of ${cards.length}`}
          </p>
        </div>
        {cards.length > 0 && (
          <div className="flex items-center gap-2">
            {cards.map((_, i) => (
              <div
                key={i}
                className={`w-2.5 h-2.5 rounded-full transition-colors ${
                  i < currentIndex ? 'bg-green-500' : i === currentIndex ? 'bg-primary-500' : 'bg-dark-700'
                }`}
              />
            ))}
          </div>
        )}
      </motion.div>

      {/* Flashcard */}
      <motion.div variants={fadeUp} className="max-w-2xl mx-auto">
        {cards.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="p-4 rounded-2xl bg-green-500/10 inline-block mb-4">
              <BookOpen className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-xl font-bold text-white mb-2">All caught up! 🎉</h2>
            <p className="text-gray-400 text-sm">
              No flashcards due for review right now. Upload more materials to generate new cards.
            </p>
          </div>
        ) : completed ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="glass-card p-12 text-center"
          >
            <div className="w-20 h-20 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-6">
              <Sparkles className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-2xl font-display font-bold text-white mb-2">Session Complete! 🎉</h2>
            <p className="text-dark-400 mb-6">You reviewed all {cards.length} cards. Great job!</p>
            <button onClick={handleRestart} className="btn-primary inline-flex items-center gap-2">
              <RotateCcw className="w-4 h-4" /> Review Again
            </button>
          </motion.div>
        ) : (
          <div className="space-y-6">
            {/* Card */}
            <div
              onClick={() => setFlipped(!flipped)}
              className="glass-card p-10 min-h-[280px] flex items-center justify-center cursor-pointer group relative overflow-hidden"
            >
              <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-purple-500/5 opacity-0 group-hover:opacity-100 transition-opacity" />
              <AnimatePresence mode="wait">
                <motion.div
                  key={flipped ? 'back' : 'front'}
                  initial={{ opacity: 0, rotateY: 90 }}
                  animate={{ opacity: 1, rotateY: 0 }}
                  exit={{ opacity: 0, rotateY: -90 }}
                  transition={{ duration: 0.3 }}
                  className="text-center relative z-10"
                >
                  <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-4 ${
                    flipped ? 'bg-green-500/10 text-green-400' : 'bg-primary-500/10 text-primary-400'
                  }`}>
                    <Brain className="w-3 h-3" />
                    {flipped ? 'Answer' : 'Question'}
                  </div>
                  <p className="text-white text-lg font-medium leading-relaxed">
                    {flipped ? currentCard.back : currentCard.front}
                  </p>
                  {!flipped && (
                    <p className="text-dark-500 text-sm mt-4">Click to reveal answer</p>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Rating Buttons (only visible when flipped) */}
            {flipped && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center justify-center gap-4"
              >
                <button
                  onClick={() => handleRate(1)}
                  disabled={rating}
                  className="flex flex-col items-center gap-1.5 px-6 py-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400 hover:bg-red-500/20 transition-all disabled:opacity-50"
                >
                  <ThumbsDown className="w-5 h-5" />
                  <span className="text-xs font-medium">Hard</span>
                </button>
                <button
                  onClick={() => handleRate(2)}
                  disabled={rating}
                  className="flex flex-col items-center gap-1.5 px-6 py-3 rounded-xl bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 hover:bg-yellow-500/20 transition-all disabled:opacity-50"
                >
                  <Minus className="w-5 h-5" />
                  <span className="text-xs font-medium">Good</span>
                </button>
                <button
                  onClick={() => handleRate(3)}
                  disabled={rating}
                  className="flex flex-col items-center gap-1.5 px-6 py-3 rounded-xl bg-green-500/10 border border-green-500/20 text-green-400 hover:bg-green-500/20 transition-all disabled:opacity-50"
                >
                  <ThumbsUp className="w-5 h-5" />
                  <span className="text-xs font-medium">Easy</span>
                </button>
              </motion.div>
            )}
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

export default FlashcardsPage;
