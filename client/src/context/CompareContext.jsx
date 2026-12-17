import { createContext, useCallback, useContext, useState } from 'react';
import { useToast } from './ToastContext';

const CompareContext = createContext(null);
const COMPARE_STORAGE_KEY = 'tryon_compare_items';
const MAX_COMPARE_ITEMS = 4;

const readStoredCompare = () => {
  try {
    const raw = localStorage.getItem(COMPARE_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, MAX_COMPARE_ITEMS) : [];
  } catch {
    return [];
  }
};

const writeStoredCompare = (items) => {
  localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(items));
};

export function CompareProvider({ children }) {
  const { showToast } = useToast();
  const [compareItems, setCompareItems] = useState(() => readStoredCompare());

  const isInCompare = useCallback(
    (productId) => compareItems.some((item) => item._id === productId),
    [compareItems]
  );

  const addToCompare = useCallback(
    (product) => {
      if (!product?._id) return false;
      if (isInCompare(product._id)) {
        showToast(`"${product.name}" is already in comparison`, 'info');
        return true;
      }
      if (compareItems.length >= MAX_COMPARE_ITEMS) {
        showToast(`You can compare up to ${MAX_COMPARE_ITEMS} products at a time.`, 'error');
        return false;
      }

      const next = [...compareItems, product];
      setCompareItems(next);
      writeStoredCompare(next);
      showToast(`Added "${product.name}" to compare (${next.length}/${MAX_COMPARE_ITEMS})`);
      return true;
    },
    [compareItems, isInCompare, showToast]
  );

  const removeFromCompare = useCallback(
    (productId) => {
      const next = compareItems.filter((item) => item._id !== productId);
      setCompareItems(next);
      writeStoredCompare(next);
      showToast('Removed product from comparison', 'info');
    },
    [compareItems, showToast]
  );

  const toggleCompare = useCallback(
    (product) => {
      if (!product?._id) return false;
      if (isInCompare(product._id)) {
        removeFromCompare(product._id);
        return false;
      }
      return addToCompare(product);
    },
    [isInCompare, removeFromCompare, addToCompare]
  );

  const clearCompare = useCallback(() => {
    setCompareItems([]);
    localStorage.removeItem(COMPARE_STORAGE_KEY);
    showToast('Comparison list cleared', 'info');
  }, [showToast]);

  return (
    <CompareContext.Provider
      value={{
        compareItems,
        compareCount: compareItems.length,
        isInCompare,
        addToCompare,
        removeFromCompare,
        toggleCompare,
        clearCompare,
      }}
    >
      {children}
    </CompareContext.Provider>
  );
}

export function useCompare() {
  const ctx = useContext(CompareContext);
  if (!ctx) {
    throw new Error('useCompare must be used within a CompareProvider');
  }
  return ctx;
}
