import React, { useState } from 'react';
import { 
  X, 
  ShoppingBag, 
  Trash2, 
  Plus, 
  Minus, 
  Building2, 
  Phone, 
  Truck, 
  ShieldCheck, 
  ArrowRight, 
  AlertCircle, 
  CheckCircle2 
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import apiClient from '../api/client';

interface CartDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenCustomerLogin: () => void;
  onNavigateOrders?: () => void;
}

export const CartDrawer: React.FC<CartDrawerProps> = ({
  isOpen,
  onClose,
  onOpenCustomerLogin,
  onNavigateOrders,
}) => {
  const { cart, removeFromCart, updateQuantity, clearCart, totalItems, totalAmount, pharmacyNameInCart, pharmacyIdInCart } = useCart();
  const { user, isAuthenticated } = useAuth();

  const [fulfillmentType, setFulfillmentType] = useState<'PICKUP' | 'HOME_DELIVERY'>('PICKUP');
  const [confirmedPhone, setConfirmedPhone] = useState<string>(user?.phone_number || '');
  const [deliveryAddress, setDeliveryAddress] = useState<string>(user?.address || '');
  const [deliveryCity, setDeliveryCity] = useState<string>(user?.city || 'Mianwali');
  const [customerNotes, setCustomerNotes] = useState<string>('');
  
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [orderError, setOrderError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<any | null>(null);

  // Sync phone if user logs in while drawer is open
  React.useEffect(() => {
    if (user?.phone_number && !confirmedPhone) {
      setConfirmedPhone(user.phone_number);
    }
    if (user?.city && !deliveryCity) {
      setDeliveryCity(user.city);
    }
  }, [user]);

  if (!isOpen) return null;

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setOrderError(null);

    if (!pharmacyIdInCart) {
      setOrderError('No items in cart to order.');
      return;
    }

    const cleanPhone = confirmedPhone.trim();
    if (cleanPhone.length < 7) {
      setOrderError('Please provide a valid, reachable phone number for the pharmacy confirmation call.');
      return;
    }

    if (fulfillmentType === 'HOME_DELIVERY' && !deliveryAddress.trim()) {
      setOrderError('Please provide your street address for Cash on Delivery.');
      return;
    }

    if (!user?.is_email_verified) {
      setOrderError('Please verify your email address via OTP before placing orders.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        pharmacy_id: pharmacyIdInCart,
        fulfillment_type: fulfillmentType,
        contact_phone: cleanPhone,
        delivery_address: fulfillmentType === 'HOME_DELIVERY' ? deliveryAddress.trim() : '',
        delivery_city: fulfillmentType === 'HOME_DELIVERY' ? deliveryCity.trim() : '',
        customer_notes: customerNotes.trim(),
        items: cart.map((item) => ({
          batch_id: item.batchId,
          quantity: item.quantity,
        })),
      };

      const res = await apiClient.post('/orders/', payload);
      setPlacedOrder(res.data);
      clearCart();
    } catch (err: any) {
      const detail = err.response?.data?.detail;
      const errorMsg = typeof detail === 'string' ? detail : 'Failed to place order. Please check available stock.';
      setOrderError(errorMsg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-slate-900/60 backdrop-blur-xs flex justify-end animate-in fade-in duration-200">
      <div className="w-full max-w-lg bg-white h-full shadow-2xl flex flex-col justify-between overflow-hidden">
        
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div className="flex items-center space-x-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#159B72]/10 text-[#159B72] flex items-center justify-center font-bold">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-base text-[#172B35]">Your Shopping Cart</h3>
              <p className="text-[11px] text-[#718096]">
                {totalItems} item{totalItems === 1 ? '' : 's'} {pharmacyNameInCart ? `from ${pharmacyNameInCart}` : ''}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {placedOrder ? (
            /* ORDER SUCCESS SCREEN */
            <div className="py-6 text-center space-y-4">
              <div className="w-16 h-16 mx-auto rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center animate-bounce">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div className="space-y-1">
                <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Order Submitted</span>
                <h4 className="text-xl font-black text-[#172B35]">Order #{placedOrder.order_number}</h4>
                <p className="text-xs text-[#718096] max-w-sm mx-auto">
                  Thank you! Your order has been placed in <strong className="text-[#172B35]">Pending Phone Confirmation</strong> status.
                </p>
              </div>

              {/* Call Confirmation Notice Card */}
              <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-left space-y-2 text-xs text-amber-900">
                <div className="flex items-center space-x-2 font-bold text-amber-950">
                  <Phone className="w-4 h-4 text-amber-600" />
                  <span>Expect a Verification Call Shortly</span>
                </div>
                <p className="text-[11px] leading-relaxed">
                  Pharmacy staff from <strong className="font-semibold">{placedOrder.pharmacy_name}</strong> will call your confirmed number:
                </p>
                <div className="p-2 rounded-xl bg-white font-mono font-bold text-center text-sm text-[#172B35] border border-amber-200/80">
                  {placedOrder.contact_phone}
                </div>
                <p className="text-[10px] text-amber-800 italic">
                  * As per DRAP and DispensaryCare safety standards, stock is reserved once phone confirmation is completed.
                </p>
              </div>

              {/* Order Summary Snapshot */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 text-left space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Fulfillment:</span>
                  <span className="font-bold text-[#172B35]">
                    {placedOrder.fulfillment_type === 'HOME_DELIVERY' ? 'Cash on Delivery (COD)' : 'In-Store Counter Pickup'}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Total Amount (Cash on Handover):</span>
                  <span className="font-black text-sm text-[#159B72]">PKR {placedOrder.total_amount}</span>
                </div>
              </div>

              <div className="space-y-2 pt-2">
                <button
                  onClick={() => {
                    onClose();
                    if (onNavigateOrders) onNavigateOrders();
                  }}
                  className="w-full py-3 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold shadow-md shadow-[#159B72]/20 transition flex items-center justify-center space-x-1.5"
                >
                  <span>Track Order in Customer Portal</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setPlacedOrder(null);
                    onClose();
                  }}
                  className="w-full py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
                >
                  Continue Shopping
                </button>
              </div>
            </div>
          ) : cart.length === 0 ? (
            /* EMPTY CART */
            <div className="py-16 text-center space-y-3">
              <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400">
                <ShoppingBag className="w-7 h-7" />
              </div>
              <h4 className="font-bold text-base text-[#172B35]">Your Cart is Empty</h4>
              <p className="text-xs text-[#718096] max-w-xs mx-auto">
                Explore our guest marketplace, compare medicine prices across verified pharmacies, and add medicines to your cart.
              </p>
            </div>
          ) : (
            /* CART ITEMS & CHECKOUT FORM */
            <>
              {/* Fulfilled Pharmacy Banner */}
              <div className="p-3.5 rounded-2xl bg-[#159B72]/5 border border-[#159B72]/20 flex items-center justify-between">
                <div className="flex items-center space-x-2.5">
                  <Building2 className="w-4 h-4 text-[#159B72]" />
                  <div>
                    <span className="text-[10px] uppercase font-bold text-[#087653] tracking-wide block">Fulfilling Pharmacy</span>
                    <span className="font-bold text-xs text-[#172B35]">{pharmacyNameInCart}</span>
                  </div>
                </div>
                <button
                  onClick={clearCart}
                  className="text-[11px] text-rose-600 hover:text-rose-700 font-semibold"
                >
                  Clear Cart
                </button>
              </div>

              {/* Items List */}
              <div className="space-y-2.5">
                {cart.map((item) => (
                  <div
                    key={item.batchId}
                    className="p-3 rounded-2xl border border-slate-200/90 bg-white hover:border-slate-300 transition space-y-2"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-bold text-xs text-[#172B35]">{item.medicineName}</h4>
                        <span className="text-[10px] text-[#718096]">
                          {item.genericName || item.brand} {item.strength ? `• ${item.strength}` : ''}
                        </span>
                      </div>
                      <button
                        onClick={() => removeFromCart(item.batchId)}
                        className="text-slate-400 hover:text-rose-600 transition p-1"
                        title="Remove"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      {/* Quantity Controls */}
                      <div className="flex items-center space-x-2 bg-slate-100 rounded-xl p-0.5">
                        <button
                          onClick={() => updateQuantity(item.batchId, item.quantity - 1)}
                          className="w-6 h-6 rounded-lg bg-white shadow-2xs flex items-center justify-center text-slate-600 hover:bg-slate-50 transition"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="text-xs font-bold text-[#172B35] px-1">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.batchId, item.quantity + 1)}
                          disabled={item.quantity >= item.maxStock}
                          className="w-6 h-6 rounded-lg bg-white shadow-2xs flex items-center justify-center text-slate-600 hover:bg-slate-50 transition disabled:opacity-40"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="text-right">
                        <div className="text-xs font-bold text-[#159B72]">
                          PKR {(item.price * item.quantity).toFixed(2)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          PKR {item.price.toFixed(2)} each
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Checkout Form or Login Prompt */}
              {isAuthenticated ? (
                <form onSubmit={handlePlaceOrder} className="pt-2 border-t border-slate-100 space-y-4">
                  <h4 className="font-bold text-xs text-[#172B35] uppercase tracking-wider flex items-center space-x-1.5">
                    <ShieldCheck className="w-4 h-4 text-[#159B72]" />
                    <span>Order Confirmation Details</span>
                  </h4>

                  {orderError && (
                    <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-start space-x-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{orderError}</span>
                    </div>
                  )}

                  {/* Mandatory Reachable Phone Input */}
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1">
                      Confirmed Contact Phone Number <span className="text-rose-500">*</span>
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                        <Phone className="w-4 h-4" />
                      </div>
                      <input
                        type="tel"
                        required
                        value={confirmedPhone}
                        onChange={(e) => setConfirmedPhone(e.target.value)}
                        placeholder="e.g. 03001234567"
                        className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold focus:ring-2 focus:ring-[#159B72] outline-hidden"
                      />
                    </div>
                    <span className="text-[10px] text-[#718096] mt-1 block">
                      Pharmacy staff will call this exact number before confirming and dispensing your order.
                    </span>
                  </div>

                  {/* Fulfillment Type */}
                  <div>
                    <label className="block text-xs font-bold text-[#172B35] mb-1.5">
                      Fulfillment Method
                    </label>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <button
                        type="button"
                        onClick={() => setFulfillmentType('PICKUP')}
                        className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition ${
                          fulfillmentType === 'PICKUP'
                            ? 'bg-[#159B72]/10 border-[#159B72] text-[#087653] font-bold'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Building2 className="w-4 h-4 mb-1 text-[#159B72]" />
                        <span>Counter Pickup</span>
                        <span className="text-[10px] font-normal text-slate-500">Pay cash at chemist counter</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setFulfillmentType('HOME_DELIVERY')}
                        className={`p-2.5 rounded-xl border text-left flex flex-col justify-between transition ${
                          fulfillmentType === 'HOME_DELIVERY'
                            ? 'bg-[#159B72]/10 border-[#159B72] text-[#087653] font-bold'
                            : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <Truck className="w-4 h-4 mb-1 text-[#159B72]" />
                        <span>Cash on Delivery</span>
                        <span className="text-[10px] font-normal text-slate-500">Pay cash upon home arrival</span>
                      </button>
                    </div>
                  </div>

                  {/* Delivery Address (If COD) */}
                  {fulfillmentType === 'HOME_DELIVERY' && (
                    <div className="space-y-2 p-3 rounded-2xl bg-slate-50 border border-slate-200/80 animate-in fade-in duration-150">
                      <div>
                        <label className="block text-[11px] font-bold text-[#172B35] mb-1">
                          Delivery Street Address *
                        </label>
                        <input
                          type="text"
                          required
                          value={deliveryAddress}
                          onChange={(e) => setDeliveryAddress(e.target.value)}
                          placeholder="House / Street / Area / Landmark"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#159B72] outline-hidden bg-white"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-[#172B35] mb-1">
                          City
                        </label>
                        <input
                          type="text"
                          required
                          value={deliveryCity}
                          onChange={(e) => setDeliveryCity(e.target.value)}
                          placeholder="e.g. Mianwali"
                          className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#159B72] outline-hidden bg-white"
                        />
                      </div>
                    </div>
                  )}

                  {/* Customer Notes */}
                  <div>
                    <label className="block text-xs font-semibold text-[#172B35] mb-1">
                      Notes for Pharmacy (Optional)
                    </label>
                    <textarea
                      rows={2}
                      value={customerNotes}
                      onChange={(e) => setCustomerNotes(e.target.value)}
                      placeholder="e.g. Please bring exact change for Rs 1000"
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#159B72] outline-hidden"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full py-3.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold shadow-md shadow-[#159B72]/25 transition flex items-center justify-center space-x-2 disabled:opacity-50"
                  >
                    {submitting ? (
                      <span>Placing Order...</span>
                    ) : (
                      <>
                        <span>Place Order (PKR {totalAmount.toFixed(2)})</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                </form>
              ) : (
                /* GUEST CHECKOUT PROMPT */
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-1">
                    <span className="font-bold block">Guest Checkout</span>
                    <p className="text-[11px] text-amber-800">
                      Sign in or create a customer account to confirm your phone number and complete your medicine order. Your cart items will remain saved!
                    </p>
                  </div>

                  <button
                    onClick={() => {
                      onClose();
                      onOpenCustomerLogin();
                    }}
                    className="w-full py-3.5 rounded-xl bg-[#159B72] hover:bg-[#087653] text-white text-xs font-bold shadow-md shadow-[#159B72]/20 transition flex items-center justify-center space-x-2"
                  >
                    <span>Sign In or Register to Checkout</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer Subtotal Bar */}
        {!placedOrder && cart.length > 0 && (
          <div className="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs">
            <div>
              <span className="text-[#718096] block text-[10px]">Payment Method:</span>
              <span className="font-bold text-[#172B35]">Cash on Handover</span>
            </div>
            <div className="text-right">
              <span className="text-[#718096] block text-[10px]">Total Order Amount:</span>
              <span className="font-black text-base text-[#159B72]">PKR {totalAmount.toFixed(2)}</span>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
