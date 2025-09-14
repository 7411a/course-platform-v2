import { useState, useEffect } from 'react';

// Hook ສຳລັບຈັດການ hydration-safe ການສະແດງຜົນ
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    setHydrated(true);
  }, []);

  return hydrated;
}

// Hook ສຳລັບ format ລາຄາທີ່ safe ຈາກ hydration error
export function useFormatPrice() {
  const hydrated = useHydrated();

  const formatPrice = (price: number): string => {
    if (!hydrated) {
      // Server-side ແລະ initial client render
      return `₭${price.toLocaleString('en-US')}`;
    }

    // Client-side ຫຼັງ hydration
    try {
      return new Intl.NumberFormat('lo-LA', {
        style: 'currency',
        currency: 'LAK',
        minimumFractionDigits: 0
      }).format(price);
    } catch (error) {
      // Fallback ຖ້າ locale ບໍ່ຮອງຮັບ
      return `₭${price.toLocaleString('en-US')}`;
    }
  };

  return { formatPrice, hydrated };
}
