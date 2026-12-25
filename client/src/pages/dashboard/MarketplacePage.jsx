import { motion, AnimatePresence } from 'framer-motion';
import {
  ShoppingBag, Star, Download, IndianRupee, Search,
  Upload, Tag, X, Store, ShoppingCart, TrendingUp,
  Package, Loader2, Eye, CheckCircle, AlertCircle,
} from 'lucide-react';
import { useState, useEffect, useCallback } from 'react';
import toast from 'react-hot-toast';
import api from '../../services/api';
import useAuthStore from '../../store/authStore';

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (i = 0) => ({ opacity: 1, y: 0, transition: { delay: i * 0.08, duration: 0.5 } }),
};

const tabs = [
  { id: 'browse', label: 'Browse', icon: Store },
  { id: 'sell', label: 'Sell', icon: Tag },
  { id: 'purchases', label: 'My Purchases', icon: ShoppingCart },
  { id: 'sales', label: 'My Sales', icon: TrendingUp },
];

/* ═══════════════════════════════════════════════════
   BROWSE TAB
   ═══════════════════════════════════════════════════ */
const BrowseTab = () => {
  const user = useAuthStore((s) => s.user);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [buyingId, setBuyingId] = useState(null);

  const fetchListings = useCallback(async () => {
    try {
      setLoading(true);
      const params = { sort: sortBy };
      if (searchQuery.trim()) params.search = searchQuery.trim();
      const { data } = await api.get('/marketplace', { params });
      setListings(data.data || []);
    } catch {
      toast.error('Failed to load marketplace');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, sortBy]);

  useEffect(() => {
    const timer = setTimeout(fetchListings, 300);
    return () => clearTimeout(timer);
  }, [fetchListings]);

  const handleBuy = async (materialId) => {
    setBuyingId(materialId);
    let modalOpened = false;
    try {
      const { data } = await api.post('/marketplace/buy/create-order', { materialId });
      if (!data.success) {
        toast.error(data.message || 'Purchase failed');
        return;
      }

      if (data.data?.free) {
        toast.success('Free material added to your library!');
        fetchListings();
        return;
      }

      if (data.data?.mock) {
        toast.success(data.message || 'Purchase successful (mock mode)!');
        fetchListings();
        return;
      }

      if (data.data?.order_id && data.data?.key_id) {
        const sdkLoaded = await loadRazorpayScript();
        if (!sdkLoaded || !window.Razorpay) {
          toast.error('Failed to load Razorpay Checkout. Check your internet connection.');
          return;
        }

        const options = {
          key: data.data.key_id,
          amount: data.data.amount,
          currency: data.data.currency || 'INR',
          name: 'Lecture-to-A',
          description: data.data.material_title || 'Study Material',
          order_id: data.data.order_id,
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
          },
          theme: {
            color: '#6366f1',
          },
          handler: async (response) => {
            try {
              const verifyRes = await api.post('/marketplace/buy/verify', {
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
              });
              if (verifyRes.data?.success) {
                toast.success(verifyRes.data.message || 'Payment verified successfully!');
                fetchListings();
              } else {
                toast.error(verifyRes.data?.message || 'Payment verification failed.');
              }
            } catch (verifyErr) {
              toast.error(verifyErr.response?.data?.message || 'Payment verification failed.');
            } finally {
              setBuyingId(null);
            }
          },
          modal: {
            ondismiss: () => {
              toast('Payment cancelled');
              setBuyingId(null);
            },
          },
        };

        const rzp = new window.Razorpay(options);
        rzp.on('payment.failed', (resp) => {
          toast.error(resp.error?.description || 'Payment failed. Please try again.');
          setBuyingId(null);
        });
        modalOpened = true;
        rzp.open();
        return;
      }

      toast.error('Unexpected payment response from server.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Purchase failed');
    } finally {
      if (!modalOpened) {
        setBuyingId(null);
      }
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Search + Sort */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
          <input
            type="text"
            placeholder="Search notes, subjects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input-field pl-10 text-sm w-full"
          />
        </div>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
          className="input-field text-sm w-full sm:w-44"
        >
          <option value="newest">Newest First</option>
          <option value="popular">Most Downloads</option>
          <option value="price_low">Price: Low → High</option>
          <option value="price_high">Price: High → Low</option>
        </select>
      </div>

      {/* Grid */}
      {listings.length > 0 ? (
        <motion.div
          variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
          initial="hidden"
          animate="visible"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {listings.map((item, i) => (
            <motion.div key={item.id} variants={fadeUp} custom={i} className="glass-card p-5 flex flex-col">
              {/* Top row */}
              <div className="flex items-center justify-between mb-3">
                <span className="px-2.5 py-1 rounded-full bg-primary-500/10 text-primary-400 text-xs font-medium uppercase">
                  {item.file_type || 'PDF'}
                </span>
                <span className="flex items-center gap-1 text-dark-400 text-xs">
                  <Download className="w-3.5 h-3.5" />
                  {item.download_count || 0}
                </span>
              </div>

              {/* Title */}
              <h3 className="text-white font-semibold text-sm leading-snug mb-1 flex-1">{item.title}</h3>

              {/* Author */}
              <p className="text-dark-500 text-xs mb-1">by {item.author?.name || 'Unknown'}</p>

              {/* Summary snippet */}
              {item.ai_summary && (
                <p className="text-dark-400 text-xs line-clamp-2 mb-4">{item.ai_summary.substring(0, 100)}...</p>
              )}

              {/* Footer */}
              <div className="flex items-center justify-between pt-3 border-t border-white/5">
                <div className="flex items-center gap-1 text-white font-bold text-lg">
                  <IndianRupee className="w-4 h-4" />
                  {parseFloat(item.price_inr) === 0 ? 'Free' : item.price_inr}
                </div>
                {item.hasPurchased ? (
                  <span className="flex items-center gap-1 text-green-400 text-xs font-medium">
                    <CheckCircle className="w-4 h-4" /> Purchased
                  </span>
                ) : (
                  <button
                    onClick={() => handleBuy(item.id)}
                    disabled={buyingId === item.id}
                    className="btn-primary text-xs px-4 py-2 disabled:opacity-50"
                  >
                    {buyingId === item.id ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : parseFloat(item.price_inr) === 0 ? (
                      'Get Free'
                    ) : (
                      'Buy Now'
                    )}
                  </button>
                )}
              </div>
            </motion.div>
          ))}
        </motion.div>
      ) : (
        <div className="glass-card p-12 text-center">
          <ShoppingBag className="w-10 h-10 text-dark-600 mx-auto mb-3" />
          <p className="text-dark-400 text-sm">No materials found. Try a different search.</p>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   SELL TAB
   ═══════════════════════════════════════════════════ */
const SellTab = () => {
  const [myMaterials, setMyMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [publishModal, setPublishModal] = useState(null); // material object
  const [price, setPrice] = useState('');
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    fetchMyMaterials();
  }, []);

  const fetchMyMaterials = async () => {
    try {
      setLoading(true);
      const { data } = await api.get('/materials');
      setMyMaterials(data.data || []);
    } catch {
      toast.error('Failed to load your materials');
    } finally {
      setLoading(false);
    }
  };

  const handlePublish = async () => {
    if (!publishModal) return;
    setPublishing(true);
    try {
      const { data } = await api.post('/marketplace/publish', {
        materialId: publishModal.id,
        priceInr: parseFloat(price) || 0,
      });
      if (data.success) {
        toast.success('Material published to marketplace!');
        setPublishModal(null);
        setPrice('');
        fetchMyMaterials();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to publish');
    } finally {
      setPublishing(false);
    }
  };

  const handleUnpublish = async (materialId) => {
    try {
      await api.post('/marketplace/unpublish', { materialId });
      toast.success('Removed from marketplace');
      fetchMyMaterials();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to unpublish');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-dark-400 text-sm">
        Publish your processed study materials to the marketplace. Set a price in ₹ (or ₹0 for free).
      </p>

      {myMaterials.length === 0 ? (
        <div className="glass-card p-12 text-center">
          <Package className="w-10 h-10 text-dark-600 mx-auto mb-3" />
          <p className="text-dark-400 text-sm">No materials yet. Upload PDFs in your Library first!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {myMaterials.map((mat) => (
            <div key={mat.id} className="glass-card p-4 flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <h3 className="text-white text-sm font-semibold truncate">{mat.title}</h3>
                <p className="text-dark-500 text-xs mt-0.5">
                  {mat.file_type?.toUpperCase()} • Status: {mat.processing_status}
                </p>
              </div>

              {mat.is_public ? (
                <div className="flex items-center gap-3">
                  <span className="text-green-400 text-xs font-medium flex items-center gap-1">
                    <CheckCircle className="w-3.5 h-3.5" /> Listed — ₹{mat.price_inr}
                  </span>
                  <button
                    onClick={() => handleUnpublish(mat.id)}
                    className="text-red-400 hover:text-red-300 text-xs underline"
                  >
                    Unpublish
                  </button>
                </div>
              ) : mat.processing_status === 'completed' ? (
                <button
                  onClick={() => {
                    setPublishModal(mat);
                    setPrice('');
                  }}
                  className="btn-primary text-xs px-4 py-2"
                >
                  Publish
                </button>
              ) : (
                <span className="text-dark-500 text-xs">Processing…</span>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Publish Modal */}
      <AnimatePresence>
        {publishModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setPublishModal(null)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="glass-card p-6 w-full max-w-md"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-white font-semibold">Publish to Marketplace</h3>
                <button onClick={() => setPublishModal(null)} className="text-dark-400 hover:text-white">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <p className="text-dark-400 text-sm mb-4 truncate">
                <strong className="text-white">{publishModal.title}</strong>
              </p>

              <label className="block text-dark-400 text-xs mb-1">Price in ₹ (enter 0 for free)</label>
              <div className="relative mb-4">
                <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-dark-400" />
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="49"
                  className="input-field pl-10 w-full"
                />
              </div>

              <p className="text-dark-500 text-xs mb-4">
                Platform fee: 20% • You earn: ₹{Math.max(0, ((parseFloat(price) || 0) * 0.8)).toFixed(0)}
              </p>

              <button
                onClick={handlePublish}
                disabled={publishing}
                className="btn-primary w-full py-2.5 text-sm disabled:opacity-50"
              >
                {publishing ? (
                  <Loader2 className="w-4 h-4 animate-spin mx-auto" />
                ) : (
                  'Publish Now'
                )}
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   MY PURCHASES TAB
   ═══════════════════════════════════════════════════ */
const PurchasesTab = () => {
  const [purchases, setPurchases] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/marketplace/purchases');
        setPurchases(data.data || []);
      } catch {
        toast.error('Failed to load purchases');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
      </div>
    );
  }

  return purchases.length > 0 ? (
    <div className="space-y-3">
      {purchases.map((txn) => (
        <div key={txn.id} className="glass-card p-4 flex items-center justify-between">
          <div>
            <h3 className="text-white text-sm font-semibold">{txn.material?.title || 'Untitled'}</h3>
            <p className="text-dark-500 text-xs mt-0.5">
              by {txn.material?.author?.name || 'Unknown'} • {new Date(txn.created_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-1 text-white font-bold">
            <IndianRupee className="w-3.5 h-3.5" />
            {parseFloat(txn.amount_inr) === 0 ? 'Free' : txn.amount_inr}
          </div>
        </div>
      ))}
    </div>
  ) : (
    <div className="glass-card p-12 text-center">
      <ShoppingCart className="w-10 h-10 text-dark-600 mx-auto mb-3" />
      <p className="text-dark-400 text-sm">No purchases yet. Browse the marketplace to get started!</p>
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   MY SALES TAB
   ═══════════════════════════════════════════════════ */
const SalesTab = () => {
  const [sales, setSales] = useState([]);
  const [meta, setMeta] = useState({ totalEarnings: '0', totalSales: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await api.get('/marketplace/sales');
        setSales(data.data || []);
        if (data.meta) setMeta(data.meta);
      } catch {
        toast.error('Failed to load sales');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-6 h-6 text-primary-400 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="glass-card p-4 text-center">
          <p className="text-dark-400 text-xs mb-1">Total Earnings</p>
          <p className="text-2xl font-bold text-green-400 flex items-center justify-center gap-1">
            <IndianRupee className="w-5 h-5" />
            {meta.totalEarnings}
          </p>
        </div>
        <div className="glass-card p-4 text-center">
          <p className="text-dark-400 text-xs mb-1">Total Sales</p>
          <p className="text-2xl font-bold text-primary-400">{meta.totalSales}</p>
        </div>
      </div>

      {/* List */}
      {sales.length > 0 ? (
        <div className="space-y-3">
          {sales.map((txn) => (
            <div key={txn.id} className="glass-card p-4 flex items-center justify-between">
              <div>
                <h3 className="text-white text-sm font-semibold">{txn.material?.title || 'Untitled'}</h3>
                <p className="text-dark-500 text-xs mt-0.5">
                  Bought by {txn.buyer?.name || 'Unknown'} • {new Date(txn.created_at).toLocaleDateString()}
                </p>
              </div>
              <div className="text-right">
                <p className="text-green-400 font-bold text-sm flex items-center gap-1 justify-end">
                  +<IndianRupee className="w-3 h-3" />
                  {(parseFloat(txn.amount_inr) - parseFloat(txn.platform_fee_inr)).toFixed(0)}
                </p>
                <p className="text-dark-500 text-[10px]">after 20% fee</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="glass-card p-12 text-center">
          <TrendingUp className="w-10 h-10 text-dark-600 mx-auto mb-3" />
          <p className="text-dark-400 text-sm">No sales yet. Publish materials to start earning!</p>
        </div>
      )}
    </div>
  );
};

/* ═══════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════ */
const MarketplacePage = () => {
  const [activeTab, setActiveTab] = useState('browse');

  const renderTab = () => {
    switch (activeTab) {
      case 'browse':    return <BrowseTab />;
      case 'sell':      return <SellTab />;
      case 'purchases': return <PurchasesTab />;
      case 'sales':     return <SalesTab />;
      default:          return <BrowseTab />;
    }
  };

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{ visible: { transition: { staggerChildren: 0.08 } } }}
      className="space-y-6"
    >
      {/* Header */}
      <motion.div variants={fadeUp}>
        <h1 className="text-2xl font-display font-bold text-white">Marketplace</h1>
        <p className="text-dark-400 text-sm mt-1">Buy & sell study materials — pay via UPI</p>
      </motion.div>

      {/* Tabs */}
      <motion.div variants={fadeUp} className="flex gap-1 bg-dark-800/50 rounded-xl p-1 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                active
                  ? 'bg-primary-500 text-white shadow-lg shadow-primary-500/25'
                  : 'text-dark-400 hover:text-white hover:bg-dark-700/50'
              }`}
            >
              <Icon className="w-4 h-4" />
              {tab.label}
            </button>
          );
        })}
      </motion.div>

      {/* Tab Content */}
      <motion.div variants={fadeUp}>
        {renderTab()}
      </motion.div>
    </motion.div>
  );
};

export default MarketplacePage;
