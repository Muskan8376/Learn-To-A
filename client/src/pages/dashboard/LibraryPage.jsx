import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Upload,
  FileText,
  Headphones,
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Trash2,
  Eye,
  ChevronDown,
  CloudUpload,
  X,
  BookOpen,
} from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../../services/api';

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({
    opacity: 1,
    y: 0,
    transition: { delay: i * 0.08, duration: 0.5, ease: 'easeOut' },
  }),
};

// ─── Status Badge ──────────────────────────────────────────
const StatusBadge = ({ status }) => {
  const config = {
    pending: { icon: Clock, text: 'Pending', className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30' },
    processing: { icon: Loader2, text: 'Processing', className: 'bg-blue-500/20 text-blue-400 border-blue-500/30' },
    completed: { icon: CheckCircle2, text: 'Completed', className: 'bg-green-500/20 text-green-400 border-green-500/30' },
    failed: { icon: XCircle, text: 'Failed', className: 'bg-red-500/20 text-red-400 border-red-500/30' },
  };
  const { icon: Icon, text, className } = config[status] || config.pending;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${className}`}>
      <Icon className={`w-3 h-3 ${status === 'processing' ? 'animate-spin' : ''}`} />
      {text}
    </span>
  );
};

// ─── Progress Bar ──────────────────────────────────────────
const ProcessingProgress = ({ progress }) => {
  const pct = Math.max(0, Math.min(100, progress));
  return (
    <div className="w-full mt-2">
      <div className="flex justify-between text-xs text-gray-400 mb-1">
        <span>AI Processing…</span>
        <span>{pct}%</span>
      </div>
      <div className="h-1.5 w-full bg-dark-700 rounded-full overflow-hidden">
        <motion.div
          className="h-full bg-gradient-to-r from-primary-500 to-primary-400 rounded-full"
          initial={{ width: 0 }}
          animate={{ width: `${pct}%` }}
          transition={{ duration: 0.5 }}
        />
      </div>
    </div>
  );
};

// ─── Material Card ─────────────────────────────────────────
const MaterialCard = ({ material, onDelete, onViewSummary, progress }) => {
  const isProcessing = material.processing_status === 'processing' || material.processing_status === 'pending';

  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.95 }}
      className="glass-card p-5 hover:border-primary-500/30 transition-all duration-300 group"
    >
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className={`p-2.5 rounded-xl ${
            material.file_type === 'pdf'
              ? 'bg-red-500/10 text-red-400'
              : 'bg-purple-500/10 text-purple-400'
          }`}>
            {material.file_type === 'pdf' ? <FileText className="w-5 h-5" /> : <Headphones className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-white font-semibold text-sm leading-tight">{material.title}</h3>
            <p className="text-gray-500 text-xs mt-0.5">
              {material.file_type.toUpperCase()} · {new Date(material.created_at || material.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
        <StatusBadge status={material.processing_status} />
      </div>

      {/* Progress bar for active processing */}
      {isProcessing && progress > 0 && <ProcessingProgress progress={progress} />}

      {/* Completed: show flashcard count + actions */}
      {material.processing_status === 'completed' && (
        <div className="mt-3 pt-3 border-t border-white/5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4 text-xs text-gray-400">
              <span className="flex items-center gap-1">
                <BookOpen className="w-3.5 h-3.5" />
                {material.flashcard_count || 0} flashcards
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                onClick={() => onViewSummary(material)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-primary-400 hover:bg-primary-500/10 transition-colors"
                title="View Summary"
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                onClick={() => onDelete(material.id)}
                className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
                title="Delete"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Failed: retry hint */}
      {material.processing_status === 'failed' && (
        <div className="mt-3 pt-3 border-t border-white/5">
          <div className="flex items-center justify-between">
            <p className="text-xs text-red-400">Processing failed. Try re-uploading.</p>
            <button
              onClick={() => onDelete(material.id)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </motion.div>
  );
};

// ─── Summary Modal ─────────────────────────────────────────
const SummaryModal = ({ material, onClose }) => {
  if (!material) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.9, opacity: 0 }}
        className="glass-card p-6 max-w-2xl w-full max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-bold text-white">{material.title}</h2>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mb-4">
          <h3 className="text-sm font-semibold text-primary-400 uppercase tracking-wider mb-2">AI Summary</h3>
          <p className="text-gray-300 text-sm leading-relaxed whitespace-pre-wrap">
            {material.ai_summary || 'No summary available yet.'}
          </p>
        </div>

        {material.flashcards && material.flashcards.length > 0 && (
          <div>
            <h3 className="text-sm font-semibold text-primary-400 uppercase tracking-wider mb-2">
              Flashcards ({material.flashcards.length})
            </h3>
            <div className="space-y-2">
              {material.flashcards.map((fc, i) => (
                <details key={fc.id} className="glass p-3 rounded-xl cursor-pointer group/detail">
                  <summary className="text-sm text-white font-medium list-none flex items-center justify-between">
                    <span>Q{i + 1}: {fc.front}</span>
                    <ChevronDown className="w-4 h-4 text-gray-400 group-open/detail:rotate-180 transition-transform" />
                  </summary>
                  <p className="text-sm text-gray-300 mt-2 pt-2 border-t border-white/5">{fc.back}</p>
                </details>
              ))}
            </div>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};

// ═══════════════════════════════════════════════════════════
// ─── LIBRARY PAGE ──────────────────────────────────────────
// ═══════════════════════════════════════════════════════════

const LibraryPage = () => {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [title, setTitle] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [viewMaterial, setViewMaterial] = useState(null);
  const [progressMap, setProgressMap] = useState({});
  const fileInputRef = useRef(null);
  const pollIntervalRef = useRef(null);

  // ── Fetch materials ────────────────────────────────────
  const fetchMaterials = useCallback(async () => {
    try {
      const { data } = await api.get('/materials');
      setMaterials(data.data || []);
    } catch (err) {
      console.error('Failed to fetch materials:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  // ── Poll processing status for in-progress materials ───
  useEffect(() => {
    const processingMaterials = materials.filter(
      (m) => m.processing_status === 'pending' || m.processing_status === 'processing'
    );

    if (processingMaterials.length === 0) {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
        pollIntervalRef.current = null;
      }
      return;
    }

    pollIntervalRef.current = setInterval(async () => {
      let anyChanged = false;

      for (const mat of processingMaterials) {
        try {
          const { data } = await api.get(`/materials/${mat.id}/status`);
          const status = data.data;

          setProgressMap((prev) => ({ ...prev, [mat.id]: status.progress }));

          if (status.processing_status !== mat.processing_status) {
            anyChanged = true;
          }
        } catch (_) { /* ignore polling errors */ }
      }

      if (anyChanged) fetchMaterials();
    }, 3000);

    return () => {
      if (pollIntervalRef.current) clearInterval(pollIntervalRef.current);
    };
  }, [materials, fetchMaterials]);

  // ── File upload ────────────────────────────────────────
  const handleUpload = async (e) => {
    e?.preventDefault();
    if (!selectedFile || !title.trim()) {
      toast.error('Please provide a title and select a file.');
      return;
    }

    const formData = new FormData();
    formData.append('file', selectedFile);
    formData.append('title', title.trim());

    setUploading(true);
    try {
      await api.post('/materials/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      toast.success('File uploaded! AI processing started.');
      setTitle('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      fetchMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  // ── Drag & Drop ────────────────────────────────────────
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') setDragActive(true);
    if (e.type === 'dragleave') setDragActive(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      const ext = file.name.split('.').pop().toLowerCase();
      const allowed = ['pdf', 'mp3', 'wav', 'webm', 'ogg', 'm4a'];
      if (!allowed.includes(ext)) {
        toast.error('Only PDF and audio files (MP3, WAV, WEBM, OGG, M4A) are allowed.');
        return;
      }
      setSelectedFile(file);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (!title.trim()) {
        setTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  // ── Delete material ────────────────────────────────────
  const handleDelete = async (id) => {
    if (!window.confirm('Delete this material and all its flashcards?')) return;

    try {
      await api.delete(`/materials/${id}`);
      toast.success('Material deleted.');
      setMaterials((prev) => prev.filter((m) => m.id !== id));
    } catch (err) {
      toast.error('Failed to delete material.');
    }
  };

  // ── View summary ───────────────────────────────────────
  const handleViewSummary = async (material) => {
    try {
      const { data } = await api.get(`/materials/${material.id}`);
      setViewMaterial(data.data);
    } catch (err) {
      toast.error('Failed to load material details.');
    }
  };

  // ── Render ─────────────────────────────────────────────
  return (
    <div className="space-y-8">
      {/* Page Header */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp}>
        <h1 className="text-3xl font-bold text-white">My Library</h1>
        <p className="text-gray-400 mt-1">Upload lectures and let AI create flashcards for you.</p>
      </motion.div>

      {/* Upload Section */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={1}>
        <form onSubmit={handleUpload} className="glass-card p-6">
          <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-primary-400" />
            Upload Study Material
          </h2>

          {/* Title Input */}
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-300 mb-1.5">Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Data Structures — Lecture 5"
              className="input-field w-full"
              disabled={uploading}
            />
          </div>

          {/* Drop Zone */}
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            className={`relative border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all duration-300 ${
              dragActive
                ? 'border-primary-400 bg-primary-500/10'
                : selectedFile
                ? 'border-green-500/50 bg-green-500/5'
                : 'border-dark-600 hover:border-primary-500/50 hover:bg-primary-500/5'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.mp3,.wav,.webm,.ogg,.m4a"
              onChange={handleFileSelect}
              className="hidden"
              disabled={uploading}
            />

            {selectedFile ? (
              <div className="flex flex-col items-center gap-2">
                <div className="p-3 rounded-2xl bg-green-500/10">
                  {selectedFile.name.endsWith('.pdf') ? (
                    <FileText className="w-8 h-8 text-green-400" />
                  ) : (
                    <Headphones className="w-8 h-8 text-green-400" />
                  )}
                </div>
                <p className="text-sm text-white font-medium">{selectedFile.name}</p>
                <p className="text-xs text-gray-500">{(selectedFile.size / 1024 / 1024).toFixed(2)} MB</p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedFile(null);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  className="text-xs text-red-400 hover:text-red-300 mt-1"
                >
                  Remove file
                </button>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2">
                <div className="p-3 rounded-2xl bg-primary-500/10">
                  <CloudUpload className="w-8 h-8 text-primary-400" />
                </div>
                <p className="text-sm text-white font-medium">
                  Drag & drop your file here, or <span className="text-primary-400">browse</span>
                </p>
                <p className="text-xs text-gray-500">PDF or Audio (MP3, WAV, WEBM) · Max 100 MB</p>
              </div>
            )}
          </div>

          {/* Upload Button */}
          <button
            type="submit"
            disabled={uploading || !selectedFile || !title.trim()}
            className="btn-primary w-full mt-4 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {uploading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Uploading…
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Upload & Process with AI
              </>
            )}
          </button>
        </form>
      </motion.div>

      {/* Materials List */}
      <motion.div initial="hidden" animate="visible" variants={fadeUp} custom={2}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold text-white">Your Materials</h2>
          <span className="text-sm text-gray-500">{materials.length} items</span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <Loader2 className="w-8 h-8 text-primary-400 animate-spin" />
          </div>
        ) : materials.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <div className="p-4 rounded-2xl bg-primary-500/10 inline-block mb-4">
              <Upload className="w-10 h-10 text-primary-400" />
            </div>
            <h3 className="text-white font-semibold text-lg mb-1">No materials yet</h3>
            <p className="text-gray-400 text-sm">Upload your first lecture PDF or audio to get started!</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <AnimatePresence>
              {materials.map((material) => (
                <MaterialCard
                  key={material.id}
                  material={material}
                  onDelete={handleDelete}
                  onViewSummary={handleViewSummary}
                  progress={progressMap[material.id] || 0}
                />
              ))}
            </AnimatePresence>
          </div>
        )}
      </motion.div>

      {/* Summary Modal */}
      <AnimatePresence>
        {viewMaterial && <SummaryModal material={viewMaterial} onClose={() => setViewMaterial(null)} />}
      </AnimatePresence>
    </div>
  );
};

export default LibraryPage;
