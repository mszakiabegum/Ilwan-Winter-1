import React, { useState, useEffect } from 'react';
import { X, CheckCircle, Package, Loader2 } from 'lucide-react';
import { Product, OrderFormData, CartItem } from '../types';

interface OrderModalProps {
  product: Product | null;
  cartItems?: CartItem[];
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: OrderFormData) => void;
}

const TELEGRAM_BOT_TOKEN = '8441752214:AAHZhs_ESPhy1kNTA7YDkfwiUuzitUTYxdE';
const PERSONAL_CHAT_ID = '5026906162';
const CHANNEL_CHAT_ID = '-1003420620637';

// --- Collage Generator Helper ---
const generateOrderCollage = async (items: CartItem[]): Promise<Blob | null> => {
  if (!items.length) return null;

  // Config
  const count = items.length;
  // Determine Grid: 1=1x1, 2=2x1, 3-4=2x2, 5-6=3x2, etc.
  const cols = count === 1 ? 1 : count <= 4 ? 2 : 3;
  const rows = Math.ceil(count / cols);
  
  const cellWidth = 400;
  const cellHeight = 500; // 4:5 Aspect Ratio
  const gap = 20;
  const padding = 20;

  const width = (cols * cellWidth) + ((cols - 1) * gap) + (padding * 2);
  const height = (rows * cellHeight) + ((rows - 1) * gap) + (padding * 2);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  // Background
  ctx.fillStyle = '#f8fafc'; // Slate-50 background
  ctx.fillRect(0, 0, width, height);

  // Load Image Helper
  const loadImage = (url: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // Required for CORS images
      img.src = url;
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Image load failed'));
    });
  };

  try {
    // Load all images in parallel
    const images = await Promise.all(items.map(i => loadImage(i.image)));

    items.forEach((item, i) => {
      const img = images[i];
      const col = i % cols;
      const row = Math.floor(i / cols);

      const x = padding + col * (cellWidth + gap);
      const y = padding + row * (cellHeight + gap);

      // Draw Image (Cover Fit)
      const scale = Math.max(cellWidth / img.width, cellHeight / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      const ox = (cellWidth - w) / 2;
      const oy = (cellHeight - h) / 2;
      
      ctx.save();
      ctx.beginPath();
      ctx.roundRect(x, y, cellWidth, cellHeight, 16); // Rounded Corners
      ctx.clip();
      ctx.drawImage(img, x + ox, y + oy, w, h);
      ctx.restore();

      // Overlay: Quantity Badge (Top Right)
      const badgeSize = 70;
      const bx = x + cellWidth - 15; // Right offset
      const by = y + 15; // Top offset

      ctx.beginPath();
      ctx.arc(bx - badgeSize/2, by + badgeSize/2, badgeSize/2, 0, Math.PI * 2);
      ctx.fillStyle = '#ef4444'; // Red-500
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 4;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 26px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${item.quantity} pc`, bx - badgeSize/2, by + badgeSize/2);
    });

    return new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.85));
  } catch (err) {
    console.error('Collage generation failed:', err);
    return null;
  }
};

export const OrderModal: React.FC<OrderModalProps> = ({ product, cartItems = [], isOpen, onClose, onSubmit }) => {
  const [formData, setFormData] = useState<OrderFormData>({
    fullName: '',
    phoneNumber: '',
    address: '',
    policeStation: '',
    district: '',
    quantity: 1
  });
  
  const [deliveryCharge, setDeliveryCharge] = useState(120); // Default outside Dhaka
  const [isSuccess, setIsSuccess] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Determine Mode: Single Product Order vs Cart Checkout
  const isCartOrder = !product && cartItems.length > 0;
  
  useEffect(() => {
    if (isOpen) {
      setIsSuccess(false);
      setError(null);
      setIsSubmitting(false);
      // Reset form data but keep previous address info if available
      setFormData(prev => ({ 
        ...prev, 
        quantity: 1
      }));
      setDeliveryCharge(120); // Reset delivery charge
      
      // LOCK BODY SCROLL
      document.body.style.overflow = 'hidden';
    } else {
      // UNLOCK BODY SCROLL
      document.body.style.overflow = 'unset';
    }

    // Cleanup on unmount
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  // Dynamic Delivery Charge Logic
  useEffect(() => {
    const dist = formData.district.toLowerCase().trim();
    if (dist.includes('dhaka') || dist === 'ঢাকা') {
      setDeliveryCharge(60);
    } else {
      setDeliveryCharge(120);
    }
  }, [formData.district]);

  if (!isOpen) return null;
  if (!product && !isCartOrder) return null; // Should not happen

  const sendToTelegram = async (chatId: string, caption: string, photo?: string | Blob) => {
    let url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendMessage`;
    const payload = new FormData();
    payload.append('chat_id', chatId);
    payload.append('parse_mode', 'HTML');

    if (photo) {
        url = `https://api.telegram.org/bot${TELEGRAM_BOT_TOKEN}/sendPhoto`;
        if (typeof photo === 'string') {
             payload.append('photo', photo);
        } else {
             // Append Blob as file
             payload.append('photo', photo, 'order_summary.jpg');
        }
        payload.append('caption', caption);
    } else {
        payload.append('text', caption);
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        body: payload,
      });
      const data = await response.json();
      if (!data.ok) {
        console.error("Telegram Response Error:", data);
        throw new Error(data.description || 'Failed to send message');
      }
      return data;
    } catch (err) {
      console.error('Telegram API Error:', err);
      throw err;
    }
  };

  const getSubtotal = () => {
    if (isCartOrder) {
        return cartItems.reduce((acc, item) => acc + (item.price * item.quantity), 0);
    }
    return product ? product.price * formData.quantity : 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Basic Validation
    if (!/^\d{11}$/.test(formData.phoneNumber)) {
        setError("Please enter a valid 11-digit phone number (e.g., 017xxxxxxxx).");
        return;
    }
    if (formData.address.length < 5) {
        setError("Please enter a complete address.");
        return;
    }

    setIsSubmitting(true);

    let caption = '';
    const subtotal = getSubtotal();
    const totalWithDelivery = subtotal + deliveryCharge;
    let photoData: string | Blob = '';

    // Construct Message based on order type
    if (isCartOrder) {
        // CART ORDER
        // Generate Collage
        try {
            const collage = await generateOrderCollage(cartItems);
            if (collage) {
                photoData = collage;
            } else {
                // Fallback to first image if collage fails
                photoData = cartItems[0].image;
            }
        } catch (e) {
            photoData = cartItems[0].image;
        }

        let itemsList = '';
        cartItems.forEach((item, index) => {
            // INCLUDE CODE HERE
            itemsList += `${index + 1}. [${item.code || 'N/A'}] ${item.name}\n   └ Qty: ${item.quantity} | Price: ৳${item.price * item.quantity}\n`;
        });

        caption = `
<b>🛒 নতুন কার্ট অর্ডার (New Cart Order)</b>
--------------------------------
<b>নাম:</b> ${formData.fullName}
<b>ফোন:</b> ${formData.phoneNumber}
<b>ঠিকানা:</b> ${formData.address}
<b>থানা:</b> ${formData.policeStation}
<b>জেলা:</b> ${formData.district}
--------------------------------
<b>অর্ডার লিস্ট:</b>
${itemsList}
--------------------------------
<b>সাবটোটাল:</b> ৳${subtotal}
<b>ডেলিভারি চার্জ:</b> ৳${deliveryCharge}
<b>সর্বমোট প্রাইস:</b> ৳${totalWithDelivery}
        `;
    } else if (product) {
        // SINGLE PRODUCT ORDER
        photoData = product.image;

        // INCLUDE CODE HERE
        caption = `
<b>🛍️ নতুন অর্ডার (New Order)</b>
--------------------------------
<b>নাম:</b> ${formData.fullName}
<b>ফোন:</b> ${formData.phoneNumber}
<b>ঠিকানা:</b> ${formData.address}
<b>থানা:</b> ${formData.policeStation}
<b>জেলা:</b> ${formData.district}
--------------------------------
<b>প্রোডাক্ট:</b> [${product.code || 'N/A'}] ${product.name}
<b>পরিমাণ:</b> ${formData.quantity}
<b>প্রাইস:</b> ৳${subtotal}
<b>ডেলিভারি চার্জ:</b> ৳${deliveryCharge}
<b>মোট প্রাইস:</b> ৳${totalWithDelivery}
        `;
    }

    try {
      // 1. Send to Personal Chat
      await sendToTelegram(PERSONAL_CHAT_ID, caption, photoData);
      
      // 2. Send to Channel
      await sendToTelegram(CHANNEL_CHAT_ID, caption, photoData);

      onSubmit(formData); // Call parent handler
      setIsSuccess(true);
      
      setTimeout(() => {
        onClose();
      }, 3000);
    } catch (err) {
      setError("Failed to place order. Please check your internet connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const subtotal = getSubtotal();
  const total = subtotal + deliveryCharge;

  return (
    <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in overscroll-contain">
      <div 
        className="bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden relative max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 p-1 bg-slate-100 hover:bg-slate-200 rounded-full transition-colors z-20"
          disabled={isSubmitting}
        >
          <X className="w-6 h-6 text-slate-500" />
        </button>

        {isSuccess ? (
          <div className="p-12 flex flex-col items-center text-center">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-6 animate-bounce-short">
              <CheckCircle className="w-10 h-10 text-green-600" />
            </div>
            <h3 className="text-2xl font-bold text-slate-800 mb-2">Order Received!</h3>
            <p className="text-slate-600">
              Thank you, <strong>{formData.fullName}</strong>.<br/>
              Your order has been placed successfully.
              We will contact you shortly at {formData.phoneNumber}.
            </p>
          </div>
        ) : (
          <div className="flex flex-col h-full overflow-hidden">
            {/* Header */}
            <div className="bg-brand-50 p-6 border-b border-brand-100 shrink-0">
              <h3 className="text-xl font-bold text-brand-900 flex items-center gap-2">
                <Package className="w-5 h-5" />
                {isCartOrder ? 'Checkout Cart' : 'Complete Your Order'}
              </h3>
              
              <div className="mt-4 bg-white p-3 rounded-lg border border-brand-100 shadow-sm">
                {isCartOrder ? (
                     // Cart Summary
                    <div className="space-y-2 max-h-32 overflow-y-auto pr-2 custom-scrollbar">
                        {cartItems.map((item, idx) => (
                             <div key={idx} className="flex justify-between items-center text-sm">
                                <div className="flex items-center gap-2">
                                    <span className="bg-brand-100 text-brand-800 text-xs font-bold px-1.5 rounded">{item.quantity}x</span>
                                    <span className="text-slate-700 font-medium truncate max-w-[150px]">{item.name}</span>
                                </div>
                                <span className="text-slate-600 font-semibold">৳{item.price * item.quantity}</span>
                            </div>
                        ))}
                    </div>
                ) : (
                    // Single Product Summary
                    <div className="flex flex-col gap-3">
                        <div className="flex gap-4">
                            <img src={product!.image} alt={product!.name} className="w-16 h-20 object-cover rounded-md" />
                            <div>
                                <p className="font-semibold text-slate-800 line-clamp-1">{product!.name}</p>
                                <p className="text-brand-600 font-bold">৳{product!.price} <span className="text-slate-400 text-xs line-through font-normal ml-1">৳{product!.regularPrice}</span></p>
                            </div>
                        </div>
                        {/* Description Section */}
                        {product?.description && (
                            <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded border border-slate-100 whitespace-pre-line leading-relaxed max-h-20 overflow-y-auto custom-scrollbar">
                                {product.description}
                            </div>
                        )}
                    </div>
                )}
              </div>
            </div>

            {/* Error Message */}
            {error && (
                <div className="mx-6 mt-4 p-3 bg-red-50 text-red-600 text-sm rounded-lg border border-red-100 shrink-0">
                    {error}
                </div>
            )}

            {/* Form - Scrollable Area */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto custom-scrollbar flex-grow overscroll-contain">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  required
                  name="fullName"
                  type="text"
                  className="w-full px-4 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all placeholder-slate-400"
                  placeholder="আপনার সম্পূর্ণ নাম"
                  value={formData.fullName}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number *</label>
                <input
                  required
                  name="phoneNumber"
                  type="tel"
                  className="w-full px-4 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all placeholder-slate-400"
                  placeholder="017xxxxxxxx"
                  value={formData.phoneNumber}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                 <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">District *</label>
                  <input
                    required
                    name="district"
                    type="text"
                    className="w-full px-4 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all placeholder-slate-400"
                    placeholder="আপনার জেলা"
                    value={formData.district}
                    onChange={handleChange}
                    disabled={isSubmitting}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Police Station *</label>
                  <input
                    required
                    name="policeStation"
                    type="text"
                    className="w-full px-4 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all placeholder-slate-400"
                    placeholder="আপনার থানা"
                    value={formData.policeStation}
                    onChange={handleChange}
                    disabled={isSubmitting}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">Full Address *</label>
                <textarea
                  required
                  name="address"
                  rows={2}
                  className="w-full px-4 py-2 bg-white text-slate-900 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none transition-all resize-none placeholder-slate-400"
                  placeholder="বাসা নং, রোড নং, এলাকা..."
                  value={formData.address}
                  onChange={handleChange}
                  disabled={isSubmitting}
                />
              </div>

              {/* Quantity Selector - Show ONLY for Single Product Orders */}
              {!isCartOrder && (
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Quantity</label>
                    <div className="flex items-center gap-3">
                        <button 
                            type="button" 
                            onClick={() => setFormData(p => ({...p, quantity: Math.max(1, p.quantity - 1)}))}
                            className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center hover:bg-slate-200 transition-colors"
                            disabled={isSubmitting}
                        >
                            -
                        </button>
                        <span className="font-semibold w-12 text-center text-lg">{formData.quantity}</span>
                        <button 
                            type="button" 
                            onClick={() => setFormData(p => ({...p, quantity: p.quantity + 1}))}
                            className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center hover:bg-slate-200 transition-colors"
                            disabled={isSubmitting}
                        >
                            +
                        </button>
                    </div>
                  </div>
              )}

              {/* Payment Summary */}
              <div className="pt-4 border-t border-slate-100 space-y-2">
                <div className="flex justify-between items-center text-sm text-slate-600">
                    <span>Subtotal:</span>
                    <span>৳{subtotal}</span>
                </div>
                <div className="flex justify-between items-center text-sm text-slate-600">
                    <span>Delivery Charge:</span>
                    <span>৳{deliveryCharge}</span>
                </div>
                <div className="flex justify-between items-center text-lg font-bold text-slate-800 pt-2 border-t border-slate-100">
                    <span>Total Amount:</span>
                    <span className="text-brand-600">৳{total}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className={`w-full py-3.5 text-white font-bold rounded-lg shadow-lg transition-all flex items-center justify-center ${
                    isSubmitting 
                    ? 'bg-slate-400 cursor-not-allowed' 
                    : 'bg-brand-600 hover:bg-brand-700 hover:shadow-xl active:scale-[0.98]'
                }`}
              >
                {isSubmitting ? (
                    <>
                        <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        Processing...
                    </>
                ) : (
                    'Confirm Order'
                )}
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
};