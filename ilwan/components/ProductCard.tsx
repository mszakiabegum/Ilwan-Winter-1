import React from 'react';
import { ShoppingCart, Zap } from 'lucide-react';
import { Product } from '../types';

interface ProductCardProps {
  product: Product;
  onAddToCart: (product: Product) => void;
  onOrderNow: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product, onAddToCart, onOrderNow }) => {
  return (
    <div className="bg-white rounded-xl shadow-sm hover:shadow-xl transition-shadow duration-300 overflow-hidden group border border-slate-100 flex flex-col h-full">
      {/* Image Container - Aspect Ratio 4:5 */}
      <div className="relative aspect-[4/5] overflow-hidden bg-slate-100">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
          loading="lazy"
          referrerPolicy="no-referrer"
        />
        {product.isNew && (
          <span className="absolute top-2 left-2 md:top-3 md:left-3 bg-brand-600 text-white text-[10px] md:text-xs font-bold px-2 py-1 md:px-3 md:py-1.5 rounded-full uppercase tracking-wide shadow-md">
            New
          </span>
        )}
      </div>

      {/* Content */}
      <div className="p-3 md:p-4 flex flex-col flex-grow">
        <div className="flex-grow">
          <p className="text-[10px] md:text-xs text-slate-500 font-semibold uppercase tracking-wider mb-1">{product.category} Shawl</p>
          <h3 className="font-semibold text-slate-800 text-sm md:text-lg leading-tight mb-2 group-hover:text-brand-600 transition-colors line-clamp-2">
            {product.name}
          </h3>
          <div className="flex flex-col sm:flex-row sm:items-center sm:space-x-2 mb-3 md:mb-4">
             <div className="flex items-baseline gap-1.5 md:gap-2">
                <span className="text-base md:text-xl font-bold text-brand-700">৳{product.price}</span>
                <span className="text-xs md:text-sm text-slate-400 line-through">৳{product.regularPrice}</span>
             </div>
          </div>
        </div>

        {/* Buttons - Always Side by Side (grid-cols-2) */}
        <div className="grid grid-cols-2 gap-2 mt-auto">
          <button
            onClick={() => onOrderNow(product)}
            className="flex items-center justify-center px-1 py-2 md:px-4 md:py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-[10px] md:text-sm font-bold rounded-lg transition-all shadow-sm active:scale-95 whitespace-nowrap"
          >
            <Zap className="w-3 h-3 md:w-4 md:h-4 mr-1" />
            Order Now
          </button>
          <button
            onClick={() => onAddToCart(product)}
            className="flex items-center justify-center px-1 py-2 md:px-4 md:py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-[10px] md:text-sm font-medium rounded-lg transition-colors active:scale-95 whitespace-nowrap"
          >
            <ShoppingCart className="w-3 h-3 md:w-4 md:h-4 mr-1" />
            Add Cart
          </button>
        </div>
      </div>
    </div>
  );
};