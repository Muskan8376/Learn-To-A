import { BookOpen, Github, Twitter, Linkedin } from 'lucide-react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="border-t border-white/5 bg-dark-950/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="md:col-span-1">
            <Link to="/" className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-purple-600 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-display font-bold text-white">
                Lecture<span className="gradient-text">-to-A</span>
              </span>
            </Link>
            <p className="text-dark-400 text-sm leading-relaxed">
              AI-powered study engine built for Indian students. Upload lectures, ace exams.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Product</h4>
            <ul className="space-y-2">
              <li><a href="#features" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">Features</a></li>
              <li><a href="#pricing" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">Pricing</a></li>
              <li><Link to="/dashboard" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">Dashboard</Link></li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Resources</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">Documentation</a></li>
              <li><a href="#" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">API Reference</a></li>
              <li><a href="#" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">Community</a></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h4 className="text-white font-semibold text-sm mb-4">Legal</h4>
            <ul className="space-y-2">
              <li><a href="#" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">Privacy Policy</a></li>
              <li><a href="#" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">Terms of Service</a></li>
              <li><a href="#" className="text-dark-400 hover:text-primary-400 text-sm transition-colors">Refund Policy</a></li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-10 pt-6 border-t border-white/5 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-dark-500 text-sm">
            &copy; {new Date().getFullYear()} Lecture-to-A. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <a href="#" className="text-dark-500 hover:text-primary-400 transition-colors"><Twitter className="w-4 h-4" /></a>
            <a href="#" className="text-dark-500 hover:text-primary-400 transition-colors"><Github className="w-4 h-4" /></a>
            <a href="#" className="text-dark-500 hover:text-primary-400 transition-colors"><Linkedin className="w-4 h-4" /></a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
