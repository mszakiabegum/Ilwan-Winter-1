import React, { useState } from 'react';
import { ShoppingBag, Menu, X, Search } from 'lucide-react';

interface NavbarProps {
  cartCount: number;
  onCartClick: () => void;
  onSearch: (query: string) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ cartCount, onCartClick, onSearch }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(searchQuery);
  };

  const scrollToSection = (id: string) => {
    setIsMenuOpen(false); // Close mobile menu
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const element = document.getElementById(id);
      if (element) {
        // Offset for sticky header
        const headerOffset = 80;
        const elementPosition = element.getBoundingClientRect().top;
        const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
        window.scrollTo({
          top: offsetPosition,
          behavior: 'smooth'
        });
      }
    }
  };

  // Determine if cart has items to trigger persistent signal
  const isCartActive = cartCount > 0;

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md shadow-sm border-b border-slate-100">
      <div className="container mx-auto px-4 py-4 flex items-center justify-between">
        
        {/* Logo */}
        <div 
          className="flex items-center space-x-2 cursor-pointer" 
          onClick={() => scrollToSection('home')}
        >
          <div className="text-2xl font-bold tracking-tighter text-brand-900">ILWAN</div>
          <span className="hidden sm:block text-xs text-brand-500 font-medium uppercase tracking-widest border-l pl-2 border-slate-300">
            Winter Collection
          </span>
        </div>

        {/* Desktop Menu */}
        <nav className="hidden md:flex items-center space-x-8 font-medium text-slate-600">
          <button onClick={() => scrollToSection('home')} className="hover:text-brand-600 transition-colors">Home</button>
          <button onClick={() => scrollToSection('products')} className="hover:text-brand-600 transition-colors">Products</button>
          <button onClick={() => scrollToSection('contact')} className="hover:text-brand-600 transition-colors">Contact</button>
        </nav>

        {/* Actions */}
        <div className="flex items-center space-x-3">
          
          {/* Search (Desktop) */}
          <form onSubmit={handleSearchSubmit} className="hidden md:flex relative group">
            <input 
              type="text" 
              placeholder="Search..." 
              className="pl-3 pr-8 py-1.5 rounded-full bg-slate-100 focus:bg-white border border-transparent focus:border-brand-200 focus:outline-none focus:ring-2 focus:ring-brand-100 transition-all w-32 focus:w-48 text-sm"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <Search className="w-4 h-4 absolute right-3 top-2 text-slate-400" />
          </form>

          {/* WhatsApp Button (Official Logo) */}
          <a 
            href="https://wa.me/message/KCXNKRREYJDYG1" 
            target="_blank" 
            rel="noopener noreferrer"
            className="p-2 bg-[#25D366]/10 text-[#25D366] hover:bg-[#25D366]/20 rounded-full transition-colors flex items-center justify-center"
            title="Chat on WhatsApp"
          >
            <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" className="w-6 h-6">
              <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/>
            </svg>
          </a>

          {/* Cart with Persistent Signal Animation */}
          <button 
            onClick={onCartClick} 
            className={`relative p-2 rounded-full transition-all duration-300 ${
              isCartActive 
                ? 'bg-brand-50 text-brand-600 animate-ring-pulse shadow-md' 
                : 'hover:bg-slate-100 text-slate-700'
            }`}
          >
            <ShoppingBag className={`w-6 h-6 ${isCartActive ? 'animate-wiggle' : ''}`} />
            {isCartActive && (
              <span className="absolute -top-1 -right-1 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold leading-none text-white bg-red-600 rounded-full border-2 border-white shadow-sm">
                {cartCount}
              </span>
            )}
          </button>

          {/* Mobile Menu Toggle */}
          <button 
            className="md:hidden p-2 hover:bg-slate-100 rounded-full transition-colors"
            onClick={() => setIsMenuOpen(!isMenuOpen)}
          >
            {isMenuOpen ? <X className="w-6 h-6 text-slate-700" /> : <Menu className="w-6 h-6 text-slate-700" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMenuOpen && (
        <div className="md:hidden bg-white border-t border-slate-100 animate-fade-in-down">
          <div className="px-4 py-4 space-y-4">
            <form onSubmit={handleSearchSubmit} className="relative">
              <input 
                type="text" 
                placeholder="Search products..." 
                className="w-full pl-4 pr-10 py-2 rounded-lg bg-slate-50 border border-slate-200 focus:outline-none focus:border-brand-300"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search className="w-5 h-5 absolute right-3 top-2.5 text-slate-400" />
            </form>
            <nav className="flex flex-col space-y-3 font-medium text-slate-700">
              <button onClick={() => scrollToSection('home')} className="block py-2 text-left hover:text-brand-600">Home</button>
              <button onClick={() => scrollToSection('products')} className="block py-2 text-left hover:text-brand-600">Products</button>
              <button onClick={() => scrollToSection('contact')} className="block py-2 text-left hover:text-brand-600">Contact</button>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
};