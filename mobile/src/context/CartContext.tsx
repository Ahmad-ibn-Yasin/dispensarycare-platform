import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { CartItem } from '../types';

interface CartContextValue {
  items: CartItem[];
  pharmacyId: number | null;
  pharmacyName: string | null;
  totalCount: number;
  subtotal: number;
  addItem: (item: CartItem) => { ok: boolean; conflictPharmacyName?: string };
  replaceCartWithItem: (item: CartItem) => void;
  updateQuantity: (batchId: number, quantity: number) => void;
  removeItem: (batchId: number) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);

export const CartProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<CartItem[]>([]);

  const pharmacyId = items.length > 0 ? items[0].pharmacy_id : null;
  const pharmacyName = items.length > 0 ? items[0].pharmacy_name : null;

  const addItem = useCallback(
    (incoming: CartItem): { ok: boolean; conflictPharmacyName?: string } => {
      if (items.length > 0 && items[0].pharmacy_id !== incoming.pharmacy_id) {
        return { ok: false, conflictPharmacyName: items[0].pharmacy_name };
      }

      setItems((prev) => {
        const idx = prev.findIndex((i) => i.batch_id === incoming.batch_id);
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(
            updated[idx].available_stock,
            updated[idx].quantity + incoming.quantity
          );
          updated[idx] = { ...updated[idx], quantity: nextQty };
          return updated;
        }
        return [
          ...prev,
          {
            ...incoming,
            quantity: Math.min(incoming.available_stock, Math.max(1, incoming.quantity)),
          },
        ];
      });
      return { ok: true };
    },
    [items]
  );

  const replaceCartWithItem = useCallback((incoming: CartItem) => {
    setItems([
      {
        ...incoming,
        quantity: Math.min(incoming.available_stock, Math.max(1, incoming.quantity)),
      },
    ]);
  }, []);

  const updateQuantity = useCallback((batchId: number, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) {
        return prev.filter((i) => i.batch_id !== batchId);
      }
      return prev.map((i) =>
        i.batch_id === batchId
          ? { ...i, quantity: Math.min(i.available_stock, quantity) }
          : i
      );
    });
  }, []);

  const removeItem = useCallback((batchId: number) => {
    setItems((prev) => prev.filter((i) => i.batch_id !== batchId));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const totalCount = useMemo(
    () => items.reduce((sum, i) => sum + i.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () => items.reduce((sum, i) => sum + i.unit_price * i.quantity, 0),
    [items]
  );

  return (
    <CartContext.Provider
      value={{
        items,
        pharmacyId,
        pharmacyName,
        totalCount,
        subtotal,
        addItem,
        replaceCartWithItem,
        updateQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used inside a CartProvider');
  }
  return ctx;
}
