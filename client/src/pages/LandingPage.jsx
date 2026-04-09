import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  Sparkles, Upload, Brain, Users, Video, CreditCard,
  ArrowRight, Zap, BookOpen, CheckCircle2, Star,
  FileText, Headphones, Trophy
} from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import Footer from '../components/layout/Footer';

/* ─── Animation Variants ───────────────────── */
const fadeUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (i = 0) => ({
    opacity: 1, y: 0,
    transition: { delay: i * 0.1, duration: 0.6, ease: 'easeOut' },
  }),
};

const stagger = {
  visible: { transition: { staggerChildren: 0.12 } },
};

/* ─── Feature Data ─────────────────────────── */
const features = [
  {
    icon: <Upload className="w-6 h-6" />,
    title: 'Upload Anything',
    desc: 'Drop your PDF textbooks or lecture audio files. We handle the rest.',
    color: 'from-blue-500 to-cyan-400',
  },
  {
    icon: <Brain className="w-6 h-6" />,
    title: 'AI Flashcards & Quizzes',
    desc: 'Gemini AI reads your material and generates targeted flashcards with spaced repetition.',
    color: 'from-purple-500 to-pink-400',
  },
  {
    icon: <Users className="w-6 h-6" />,
    title: 'Peer Communities',
    desc: 'Create private study groups. Share notes, chat in real-time, and study together.',
    color: 'from-green-500 to-emerald-400',
  },
  {
    icon: <Video className="w-6 h-6" />,
    title: 'Live Video & Streaming',
    desc: 'Host group study sessions or broadcast lectures live to your peer group.',
    color: 'from-orange-500 to-yellow-400',
  },
  {
    icon: <CreditCard className="w-6 h-6" />,
    title: 'Sell Your Notes (UPI)',
    desc: 'Publish study guides on the marketplace. Get paid directly via UPI to your bank.',
    color: 'from-pink-500 to-rose-400',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'Spaced Repetition Engine',
    desc: 'Our SM-2 algorithm ensures you review cards at the perfect interval to never forget.',
    color: 'from-primary-500 to-violet-400',
  },
];

const steps = [
  { num: '01', title: 'Upload', desc: 'Drop your PDF or audio lecture file.', icon: <FileText className="w-8 h-8" /> },
  { num: '02', title: 'AI Generates', desc: 'Gemini AI creates flashcards & summaries.', icon: <Sparkles className="w-8 h-8" /> },
  { num: '03', title: 'Study Smart', desc: 'Review with spaced repetition daily.', icon: <Headphones className="w-8 h-8" /> },
  { num: '04', title: 'Ace Exams', desc: 'Score higher with less effort.', icon: <Trophy className="w-8 h-8" /> },
];

const testimonials = [
  { name: 'Priya Sharma', college: 'IIT Delhi', text: 'This tool saved my semester. I uploaded 6 lecture recordings and had complete flashcard decks in minutes.', avatar: 'PS' },
  { name: 'Rahul Verma', college: 'BITS Pilani', text: 'The peer communities feature is incredible. Our study group does live sessions every night before exams.', avatar: 'RV' },
  { name: 'Ananya Gupta', college: 'NIT Trichy', text: 'I started selling my notes on the marketplace and earned ₹12,000 last month. UPI payouts are instant!', avatar: 'AG' },
];

/* ─── Page Component ───────────────────────── */
const LandingPage = () => {
  return (
    <div className="min-h-screen bg-dark-950 overflow-hidden">
      <Navbar />

      {/* ─── Hero Section ─────────────────────── */}
      <section className="relative pt-32 pb-20 px-4 sm:px-6 lg:px-8">
        {/* Background Glow Effects */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-primary-500/10 rounded-full blur-[128px] pointer-events-none" />
        <div className="absolute top-40 right-0 w-[400px] h-[400px] bg-purple-500/10 rounded-full blur-[100px] pointer-events-none" />

        <div className="relative max-w-7xl mx-auto text-center">
          {/* Badge */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-medium mb-8"
          >
            <Sparkles className="w-4 h-4" />
            AI-Powered Study Engine for India
          </motion.div>

          {/* Heading */}
          <motion.h1
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={1}
            className="text-4xl sm:text-5xl md:text-7xl font-display font-extrabold text-white leading-tight max-w-4xl mx-auto"
          >
            Upload Lectures.{' '}
            <span className="gradient-text">Get Flashcards.</span>{' '}
            Ace Exams.
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={2}
            className="mt-6 text-lg sm:text-xl text-dark-300 max-w-2xl mx-auto leading-relaxed"
          >
            Transform your boring PDFs and 2-hour lecture recordings into AI-generated
            flashcards, quizzes, and summaries — then study with peers in real-time.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={3}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4"
          >
            <Link to="/register" className="btn-primary text-base px-8 py-4 flex items-center gap-2">
              Start Studying Free
              <ArrowRight className="w-5 h-5" />
            </Link>
            <a href="#how-it-works" className="btn-secondary text-base px-8 py-4">
              See How it Works
            </a>
          </motion.div>

          {/* Trust Badges */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={4}
            className="mt-12 flex flex-wrap items-center justify-center gap-6 text-dark-400 text-sm"
          >
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-500" /> No credit card required</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-500" /> 100% free to start</span>
            <span className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-green-500" /> UPI payments support</span>
          </motion.div>

          {/* Hero Mock UI */}
          <motion.div
            variants={fadeUp}
            initial="hidden"
            animate="visible"
            custom={5}
            className="mt-16 mx-auto max-w-5xl"
          >
            <div className="glass-card p-2 gradient-border">
              <div className="rounded-xl bg-dark-900/80 p-6 sm:p-8">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {/* Stat Card 1 */}
                  <div className="glass-card p-5 text-center">
                    <div className="text-3xl font-bold gradient-text">50K+</div>
                    <div className="text-dark-400 text-sm mt-1">Flashcards Generated</div>
                  </div>
                  {/* Stat Card 2 */}
                  <div className="glass-card p-5 text-center">
                    <div className="text-3xl font-bold gradient-text">2K+</div>
                    <div className="text-dark-400 text-sm mt-1">Active Students</div>
                  </div>
                  {/* Stat Card 3 */}
                  <div className="glass-card p-5 text-center">
                    <div className="text-3xl font-bold gradient-text">95%</div>
                    <div className="text-dark-400 text-sm mt-1">Exam Score Improvement</div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* ─── Features Section ─────────────────── */}
      <section id="features" className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="text-center mb-16"
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500/10 border border-primary-500/20 text-primary-400 text-sm font-medium mb-4">
              <Zap className="w-4 h-4" /> Features
            </motion.div>
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-white">
              Everything You Need to{' '}
              <span className="gradient-text">Study Smarter</span>
            </motion.h2>
            <motion.p variants={fadeUp} className="mt-4 text-dark-300 text-lg max-w-2xl mx-auto">
              From AI-powered flashcards to live video study sessions — one platform to rule your exam prep.
            </motion.p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          >
            {features.map((feature, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                custom={i}
                className="glass-card p-6 group cursor-default"
              >
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center text-white mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                  {feature.icon}
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{feature.title}</h3>
                <p className="text-dark-400 text-sm leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── How It Works ─────────────────────── */}
      <section id="how-it-works" className="py-24 px-4 sm:px-6 lg:px-8 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary-500/[0.03] to-transparent pointer-events-none" />

        <div className="relative max-w-7xl mx-auto">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="text-center mb-16"
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-green-500/10 border border-green-500/20 text-green-400 text-sm font-medium mb-4">
              <BookOpen className="w-4 h-4" /> How It Works
            </motion.div>
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-white">
              Four Steps to{' '}
              <span className="gradient-text">Better Grades</span>
            </motion.h2>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6"
          >
            {steps.map((step, i) => (
              <motion.div
                key={i}
                variants={fadeUp}
                custom={i}
                className="glass-card p-6 text-center relative group"
              >
                <div className="text-5xl font-display font-extrabold text-white/5 absolute top-4 right-4">
                  {step.num}
                </div>
                <div className="w-14 h-14 rounded-xl bg-primary-500/10 border border-primary-500/20 flex items-center justify-center text-primary-400 mx-auto mb-4 group-hover:scale-110 transition-transform">
                  {step.icon}
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{step.title}</h3>
                <p className="text-dark-400 text-sm">{step.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── Testimonials ─────────────────────── */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="text-center mb-16"
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-yellow-500/10 border border-yellow-500/20 text-yellow-400 text-sm font-medium mb-4">
              <Star className="w-4 h-4" /> Testimonials
            </motion.div>
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-white">
              Loved by{' '}
              <span className="gradient-text">Students Across India</span>
            </motion.h2>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {testimonials.map((t, i) => (
              <motion.div key={i} variants={fadeUp} custom={i} className="glass-card p-6">
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, j) => (
                    <Star key={j} className="w-4 h-4 text-yellow-400 fill-yellow-400" />
                  ))}
                </div>
                <p className="text-dark-200 text-sm leading-relaxed mb-6">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center text-white font-bold text-sm">
                    {t.avatar}
                  </div>
                  <div>
                    <div className="text-white font-medium text-sm">{t.name}</div>
                    <div className="text-dark-400 text-xs">{t.college}</div>
                  </div>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* ─── Pricing Section ──────────────────── */}
      <section id="pricing" className="py-24 px-4 sm:px-6 lg:px-8 relative">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary-500/[0.03] to-transparent pointer-events-none" />

        <div className="relative max-w-7xl mx-auto">
          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="text-center mb-16"
          >
            <motion.div variants={fadeUp} className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400 text-sm font-medium mb-4">
              <CreditCard className="w-4 h-4" /> Pricing
            </motion.div>
            <motion.h2 variants={fadeUp} className="text-3xl sm:text-4xl md:text-5xl font-display font-extrabold text-white">
              Simple, <span className="gradient-text">Student-Friendly</span> Pricing
            </motion.h2>
            <motion.p variants={fadeUp} className="mt-4 text-dark-400 text-lg">Pay via UPI. Cancel anytime.</motion.p>
          </motion.div>

          <motion.div
            variants={stagger}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-100px' }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto"
          >
            {/* Free Plan */}
            <motion.div variants={fadeUp} className="glass-card p-8">
              <h3 className="text-white font-semibold text-lg">Free</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-display font-extrabold text-white">₹0</span>
                <span className="text-dark-400 text-sm">/month</span>
              </div>
              <ul className="mt-6 space-y-3">
                {['5 uploads / month', 'AI flashcards & summaries', 'Join 2 communities', 'Basic spaced repetition'].map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-dark-300 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn-secondary w-full text-center mt-8 block">Get Started</Link>
            </motion.div>

            {/* Pro Plan (Highlighted) */}
            <motion.div variants={fadeUp} custom={1} className="glass-card p-8 border-primary-500/30 relative">
              <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-gradient-to-r from-primary-500 to-purple-500 text-white text-xs font-semibold">
                Most Popular
              </div>
              <h3 className="text-white font-semibold text-lg">Pro</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-display font-extrabold gradient-text">₹199</span>
                <span className="text-dark-400 text-sm">/month</span>
              </div>
              <ul className="mt-6 space-y-3">
                {['Unlimited uploads', 'AI flashcards, quizzes & summaries', 'Unlimited communities', 'Live video study rooms', 'Sell notes on marketplace', 'Priority AI processing'].map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-dark-300 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-primary-400 flex-shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn-primary w-full text-center mt-8 block">Upgrade to Pro</Link>
            </motion.div>

            {/* Team Plan */}
            <motion.div variants={fadeUp} custom={2} className="glass-card p-8">
              <h3 className="text-white font-semibold text-lg">Team</h3>
              <div className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-display font-extrabold text-white">₹499</span>
                <span className="text-dark-400 text-sm">/month</span>
              </div>
              <ul className="mt-6 space-y-3">
                {['Everything in Pro', 'Up to 50 team members', 'Live streaming to 500+', 'Admin dashboard & analytics', 'Dedicated support'].map((f, i) => (
                  <li key={i} className="flex items-center gap-2 text-dark-300 text-sm">
                    <CheckCircle2 className="w-4 h-4 text-green-500 flex-shrink-0" /> {f}
                  </li>
                ))}
              </ul>
              <Link to="/register" className="btn-secondary w-full text-center mt-8 block">Contact Us</Link>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* ─── Final CTA ────────────────────────── */}
      <section className="py-24 px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto glass-card p-12 text-center relative overflow-hidden"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-primary-500/10 via-purple-500/10 to-pink-500/10 pointer-events-none" />
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl font-display font-extrabold text-white">
              Ready to Transform How You Study?
            </h2>
            <p className="mt-4 text-dark-300 text-lg max-w-xl mx-auto">
              Join thousands of Indian students who are already acing their exams with AI-powered study tools.
            </p>
            <Link to="/register" className="btn-primary text-base px-8 py-4 mt-8 inline-flex items-center gap-2">
              Get Started — It's Free
              <ArrowRight className="w-5 h-5" />
            </Link>
          </div>
        </motion.div>
      </section>

      <Footer />
    </div>
  );
};

export default LandingPage;
