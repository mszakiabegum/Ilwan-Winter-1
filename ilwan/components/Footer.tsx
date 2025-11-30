import React from 'react';
import { Facebook, Instagram, MapPin, Phone, Mail } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer id="contact" className="bg-slate-900 text-slate-300 py-10">
      <div className="container mx-auto px-4">
        
        {/* Compact 2-Column Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
          
          {/* Left Side: Contact & Address */}
          <div className="space-y-4">
             <div className="mb-4">
                <h2 className="text-2xl font-bold text-white tracking-tight">ILWAN</h2>
                <p className="text-slate-400 text-sm">Stay Warm in Style</p>
             </div>

             <ul className="space-y-3 text-sm">
                <li className="flex items-start">
                  <MapPin className="w-5 h-5 mr-3 text-brand-500 shrink-0" />
                  <span>আপন নিবাস ডি ২ বসতবাড়ি রোড, মদিনা চত্বর,<br/> মাতুয়াইল সাদ্দাম মার্কেট অপজিট, যাত্রাবাড়ী, ঢাকা</span>
                </li>
                <li className="flex items-center">
                  <Phone className="w-5 h-5 mr-3 text-brand-500 shrink-0" />
                  <a href="https://wa.me/message/KCXNKRREYJDYG1" className="hover:text-white transition-colors">
                    +880 1611-114304 (WhatsApp)
                  </a>
                </li>
                <li className="flex items-center">
                  <Mail className="w-5 h-5 mr-3 text-brand-500 shrink-0" />
                  <a href="mailto:ilwanshop632@gmail.com" className="hover:text-white transition-colors">
                    ilwanshop632@gmail.com
                  </a>
                </li>
             </ul>
          </div>

          {/* Right Side: Socials & Quick Links */}
          <div className="flex flex-col md:items-end space-y-6">
            
            {/* Social Icons */}
            <div className="flex space-x-4">
              <a 
                href="https://www.facebook.com/share/1Gk1nmKGXW/" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 bg-slate-800 rounded-full hover:bg-[#1877F2] hover:text-white transition-all duration-300 text-slate-400"
                title="Facebook"
              >
                <Facebook size={20} />
              </a>
              <a 
                href="https://www.instagram.com/ilwanshop?igsh=d3o1YXVzNTk2bzdl" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 bg-slate-800 rounded-full hover:bg-[#E4405F] hover:text-white transition-all duration-300 text-slate-400"
                title="Instagram"
              >
                <Instagram size={20} />
              </a>
              <a 
                href="https://wa.me/message/KCXNKRREYJDYG1" 
                target="_blank" 
                rel="noopener noreferrer"
                className="p-3 bg-slate-800 rounded-full hover:bg-[#25D366] hover:text-white transition-all duration-300 text-slate-400"
                title="WhatsApp"
              >
                <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M3 21l1.65-3.8a9 9 0 1 1 3.4 2.9L3 21" />
                </svg>
              </a>
            </div>

            {/* Inline Quick Links */}
            <div className="flex flex-wrap gap-4 text-sm font-medium">
                <a href="#" className="hover:text-brand-400 transition-colors">Home</a>
                <span className="text-slate-700">|</span>
                <a href="#products" className="hover:text-brand-400 transition-colors">Collection</a>
                <span className="text-slate-700">|</span>
                <a href="#" className="hover:text-brand-400 transition-colors">Delivery Policy</a>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-slate-800 mt-8 pt-6 text-center text-xs text-slate-500">
          <p>&copy; {new Date().getFullYear()} ILWAN. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};