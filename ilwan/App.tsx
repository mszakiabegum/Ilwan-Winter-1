import React, { useState, useMemo, useEffect } from 'react';
import { Navbar } from './components/Navbar';
import { ProductCard } from './components/ProductCard';
import { OrderModal } from './components/OrderModal';
import { CartDrawer } from './components/CartDrawer';
import { Footer } from './components/Footer';
import { PRODUCTS as STATIC_PRODUCTS } from './constants'; 
import { Category, Product, CartItem, OrderFormData } from './types';
import { Filter } from 'lucide-react';

// API Endpoint Logic for Deployment
// FIXED: Added optional chaining (?.) and nullish coalescing (??) to prevent crash
const API_URL = (import.meta as any).env?.VITE_API_URL ?? 'http://localhost:5000';

function App() {
  // State
  const [selectedCategory, setSelectedCategory] = useState<Category>('ALL');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [orderProduct, setOrderProduct] = useState<Product | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Dynamic Data State
  const [dynamicProducts, setDynamicProducts] = useState<Product[]>([]);
  const [deletedCodes, setDeletedCodes] = useState<string[]>([]);

  // Popularity State
  const [productPopularity, setProductPopularity] = useState<Record<number, number>>(() => {
    try {
      const saved = localStorage.getItem('ilwan_product_popularity');
      return saved ? JSON.parse(saved) : {};
    } catch (e) {
      return {};
    }
  });

  // Fetch Data on Mount
  useEffect(() => {
    const fetchData = async () => {
      try {
        // 1. Get New Products
        const prodRes = await fetch(`${API_URL}/products`);
        if (prodRes.ok) {
          const newProds = await prodRes.json();
          setDynamicProducts(newProds);
        }

        // 2. Get Deleted/Blacklisted Codes
        const delRes = await fetch(`${API_URL}/deleted-products`);
        if (delRes.ok) {
          const blocked = await delRes.json();
          setDeletedCodes(blocked);
        }
      } catch (error) {
        console.log('Backend not connected or offline. Showing static products only.');
      }
    };

    fetchData();
  }, []);

  // Merge & Filter Products
  const allProducts = useMemo(() => {
    // Combine Legacy + Dynamic
    const rawList = [...STATIC_PRODUCTS, ...dynamicProducts];
    
    // Remove Deleted Products (Check against deletedCodes)
    // This allows deleting even static products via Telegram
    return rawList.filter(p => !deletedCodes.includes(p.code));
  }, [dynamicProducts, deletedCodes]);

  // Filtering & Sorting Logic
  const filteredProducts = useMemo(() => {
    // 1. Filter Category & Search
    const filtered = allProducts.filter(product => {
      let matchesCategory = false;
      if (selectedCategory === 'ALL') {
        matchesCategory = true;
      } else if (selectedCategory === 'LADIES') {
        matchesCategory = product.category === 'LADIES' || product.category === 'UNISEX';
      } else if (selectedCategory === 'GENTS') {
        matchesCategory = product.category === 'GENTS' || product.category === 'UNISEX';
      }

      const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });

    // 2. Sort by Popularity (Descending)
    return filtered.sort((a, b) => {
      const countA = productPopularity[a.id] || 0;
      const countB = productPopularity[b.id] || 0;
      if (countB !== countA) return countB - countA;
      // Fallback: Show newer items (higher ID) first
      return b.id - a.id; 
    });
  }, [selectedCategory, searchQuery, productPopularity, allProducts]);

  // --- Handlers ---
  const handleAddToCart = (product: Product) => {
    setCart(prev => {
      const existing = prev.find(item => item.id === product.id);
      if (existing) {
        return prev.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item);
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const handleRemoveFromCart = (id: number) => {
    setCart(prev => prev.filter(item => item.id !== id));
  };

  const handleOrderNow = (product: Product) => {
    setOrderProduct(product);
    setIsOrderModalOpen(true);
  };

  const handleCartCheckout = () => {
    setIsCartOpen(false);
    setOrderProduct(null); 
    setIsOrderModalOpen(true);
  };

  const updatePopularity = (itemsToUpdate: {id: number, quantity: number}[]) => {
    setProductPopularity(prev => {
      const next = { ...prev };
      itemsToUpdate.forEach(item => {
        next[item.id] = (next[item.id] || 0) + item.quantity;
      });
      localStorage.setItem('ilwan_product_popularity', JSON.stringify(next));
      return next;
    });
  };

  const handleOrderSubmit = (data: OrderFormData) => {
    if (orderProduct) {
      updatePopularity([{ id: orderProduct.id, quantity: data.quantity }]);
    } else {
      const itemsToUpdate = cart.map(item => ({ id: item.id, quantity: item.quantity }));
      updatePopularity(itemsToUpdate);
      setCart([]); 
    }
  };

  const handleSearch = (query: string) => {
    setSearchQuery(query);
    const productsSection = document.getElementById('products');
    if (productsSection) {
      const headerOffset = 80;
      const elementPosition = productsSection.getBoundingClientRect().top;
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset;
      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth'
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-slate-900 bg-slate-50">
      
      <Navbar 
        cartCount={cart.reduce((acc, item) => acc + item.quantity, 0)} 
        onCartClick={() => setIsCartOpen(true)}
        onSearch={handleSearch}
      />

      <main className="flex-grow pt-8">
        
        {/* Products Section */}
        <section id="products" className="py-8 md:py-12 container mx-auto px-4">
          
          <div className="flex flex-col md:flex-row items-center justify-between mb-8 md:mb-12">
            <div>
              <h2 className="text-2xl md:text-4xl font-bold text-slate-800 mb-2">Winter Collection</h2>
              <p className="text-slate-500 text-sm md:text-base">Discover our premium range of shawls.</p>
            </div>

            {/* Category Filters */}
            <div className="flex space-x-2 mt-6 md:mt-0 bg-white p-1 rounded-lg shadow-sm border border-slate-200 overflow-x-auto max-w-full">
              {(['ALL', 'LADIES', 'GENTS'] as Category[]).map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-4 md:px-6 py-2 rounded-md text-xs md:text-sm font-semibold transition-all duration-200 whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-brand-600 text-white shadow-md'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {cat === 'ALL' ? 'All' : cat === 'LADIES' ? 'Ladies Shawl' : 'Gents Shawl'}
                </button>
              ))}
            </div>
          </div>

          {/* Grid */}
          {filteredProducts.length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-8">
              {filteredProducts.map(product => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  onAddToCart={handleAddToCart}
                  onOrderNow={handleOrderNow}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-20 bg-white rounded-xl shadow-sm border border-slate-100">
              <Filter className="w-12 h-12 text-slate-300 mx-auto mb-4" />
              <h3 className="text-xl font-medium text-slate-600">No products found</h3>
              <button onClick={() => { setSearchQuery(''); setSelectedCategory('ALL'); }} className="mt-4 text-brand-600 hover:underline">Clear Filters</button>
            </div>
          )}

        </section>
      </main>

      <Footer />

      <CartDrawer 
        isOpen={isCartOpen} 
        onClose={() => setIsCartOpen(false)} 
        cartItems={cart}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={handleCartCheckout}
      />

      <OrderModal 
        isOpen={isOrderModalOpen} 
        onClose={() => setIsOrderModalOpen(false)} 
        product={orderProduct}
        cartItems={cart}
        onSubmit={handleOrderSubmit}
      />

    </div>
  );
}

export default App;