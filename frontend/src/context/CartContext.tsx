import React, { createContext, useContext, useState, useEffect } from 'react';

export interface CartItem {
  medicineId: number;
  medicineName: string;
  genericName?: string;
  brand?: string;
  strength?: string;
  pharmacyId: number;
  pharmacyName: string;
  pharmacyCity?: string;
  pharmacyAddress?: string;
  pharmacyPhone?: string;
  batchId: number;
  batchNumber?: string;
  price: number;
  quantity: number;
  maxStock: number;
}

interface CartContextType {
  cart: CartItem[];
  addToCart: (item: Omit<CartItem, 'quantity'>, qty?: number) => void;
  removeFromCart: (batchId: number) => void;
  updateQuantity: (batchId: number, qty: number) => void;
  clearCart: () => void;
  totalItems: number;
  totalAmount: number;
  pharmacyIdInCart: number | null;
  pharmacyNameInCart: string | null;
}

const CART_STORAGE_KEY = 'dispensarycare_guest_cart_v1';

const CartContext = createContext<CartContextType | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(CART_STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Persist cart to localStorage whenever it changes
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (err) {
      console.warn('Failed to persist cart to localStorage:', err);
    }
  }, [cart]);

  const addToCart = (item: Omit<CartItem, 'quantity'>, qty: number = 1) => {
    setCart((prev) => {
      // DispensaryCare Multi-Tenant Rule: An order is fulfilled by ONE specific pharmacy.
      // If customer adds item from a different pharmacy, warn or reset cart.
      if (prev.length > 0 && prev[0].pharmacyId !== item.pharmacyId) {
        const confirmSwitch = window.confirm(
          `Your cart contains items from "${prev[0].pharmacyName}".\n\nDispensaryCare orders are fulfilled by a single local pharmacy. Would you like to clear your current cart and start a new order from "${item.pharmacyName}"?`
        );
        if (!confirmSwitch) return prev;
        return [{ ...item, quantity: Math.min(qty, item.maxStock) }];
      }

      const existingIndex = prev.findIndex((i) => i.batchId === item.batchId);
      if (existingIndex > -1) {
        const updated = [...prev];
        const newQty = Math.min(updated[existingIndex].quantity + qty, item.maxStock);
        updated[existingIndex] = { ...updated[existingIndex], quantity: newQty };
        return updated;
      } else {
        return [...prev, { ...item, quantity: Math.min(qty, item.maxStock) }];
      }
    });
  };

  const removeFromCart = (batchId: number) => {
    setCart((prev) => prev.filter((i) => i.batchId !== batchId));
  };

  const updateQuantity = (batchId: number, qty: number) => {
    if (qty <= 0) {
      removeFromCart(batchId);
      return;
    }
    setCart((prev) =>
      prev.map((i) => {
        if (i.batchId === batchId) {
          return { ...i, quantity: Math.min(qty, i.maxStock) };
        }
        return i;
      })
    );
  };

  const clearCart = () => {
    setCart([]);
    try {
      localStorage.removeItem(CART_STORAGE_KEY);
    } catch {
      // ignore
    }
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  const totalAmount = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const pharmacyIdInCart = cart.length > 0 ? cart[0].pharmacyId : null;
  const pharmacyNameInCart = cart.length > 0 ? cart[0].pharmacyName : null;

  return (
    <CartContext.Provider
      value={{
        cart,
        addToCart,
        removeFromCart,
        updateQuantity,
        clearCart,
        totalItems,
        totalAmount,
        pharmacyIdInCart,
        pharmacyNameInCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};
