import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  INITIAL_SERVICES,
  INITIAL_JOGLO_MENUS,
  INITIAL_BUNDLES,
  INITIAL_BOOKINGS,
  INITIAL_FAQS,
  INITIAL_TESTIMONIALS
} from '../data/mockData';
import { generateRecommendations } from '../services/recommendationEngine';

const CateringContext = createContext();

export function CateringProvider({ children }) {
  // 1. Catalog State
  const [services, setServices] = useState(() => {
    const saved = localStorage.getItem('rc_services');
    return saved ? JSON.parse(saved) : INITIAL_SERVICES;
  });

  const [jogloMenus, setJogloMenus] = useState(() => {
    const saved = localStorage.getItem('rc_joglo_menus');
    return saved ? JSON.parse(saved) : INITIAL_JOGLO_MENUS;
  });

  const [bundles, setBundles] = useState(() => {
    const saved = localStorage.getItem('rc_bundles');
    return saved ? JSON.parse(saved) : INITIAL_BUNDLES;
  });

  // 2. Bookings State
  const [bookings, setBookings] = useState(() => {
    const saved = localStorage.getItem('rc_bookings');
    return saved ? JSON.parse(saved) : INITIAL_BOOKINGS;
  });

  // 3. Active Recommendation & Draft
  const [recommendationResult, setRecommendationResult] = useState(() => {
    const saved = localStorage.getItem('rc_active_recommendation');
    return saved ? JSON.parse(saved) : null;
  });

  const [selectedConfig, setSelectedConfig] = useState(() => {
    const saved = localStorage.getItem('rc_selected_config');
    return saved ? JSON.parse(saved) : null;
  });

  // 4. Admin Auth State (Customer is full guest)
  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('rc_admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('rc_services', JSON.stringify(services));
  }, [services]);

  useEffect(() => {
    localStorage.setItem('rc_joglo_menus', JSON.stringify(jogloMenus));
  }, [jogloMenus]);

  useEffect(() => {
    localStorage.setItem('rc_bundles', JSON.stringify(bundles));
  }, [bundles]);

  useEffect(() => {
    localStorage.setItem('rc_bookings', JSON.stringify(bookings));
  }, [bookings]);

  useEffect(() => {
    if (recommendationResult) {
      localStorage.setItem('rc_active_recommendation', JSON.stringify(recommendationResult));
    }
  }, [recommendationResult]);

  useEffect(() => {
    if (selectedConfig) {
      localStorage.setItem('rc_selected_config', JSON.stringify(selectedConfig));
    }
  }, [selectedConfig]);

  // Capacity check per date (PRD 3.6: Max 3 confirmed per date)
  const checkDateAvailability = (dateString) => {
    if (!dateString) return { confirmedCount: 0, isAvailable: true, remainingSlots: 3 };

    const confirmed = bookings.filter(
      (b) => b.event_date === dateString && b.booking_status === 'confirmed'
    );
    const confirmedCount = confirmed.length;
    const isAvailable = confirmedCount < 3;
    const remainingSlots = Math.max(0, 3 - confirmedCount);

    return {
      date: dateString,
      confirmedCount,
      isAvailable,
      remainingSlots,
      status: !isAvailable ? 'full' : remainingSlots <= 1 ? 'limited' : 'available'
    };
  };

  // Run Recommendation Calculation
  const runRecommendation = (inputParams) => {
    const result = generateRecommendations(inputParams, services, jogloMenus, bundles);
    setRecommendationResult(result);
    return result;
  };

  // Create New Booking (Customer submission)
  const submitBooking = (bookingData) => {
    // Generate official ID: RC-YYYYMM-XXX
    const now = new Date();
    const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const id = `RC-${yearMonth}-${String(bookings.length + 1).padStart(3, '0')}`;

    const newBooking = {
      id,
      ...bookingData,
      payment_status: 'pending',
      booking_status: 'pending', // Starts as pending, requires admin confirmation
      created_at: now.toISOString()
    };

    const updated = [newBooking, ...bookings];
    setBookings(updated);
    return newBooking;
  };

  // Admin Actions
  const updateBookingStatus = (id, newStatus) => {
    setBookings((prev) =>
      prev.map((b) => (b.id === id ? { ...b, booking_status: newStatus } : b))
    );
  };

  const verifyPayment = (id) => {
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id ? { ...b, payment_status: 'verified', booking_status: 'confirmed' } : b
      )
    );
  };

  const updateServicePrice = (id, newPrice) => {
    setServices((prev) =>
      prev.map((s) => (s.id === id ? { ...s, price_per_portion: Number(newPrice) } : s))
    );
  };

  const updateMenuItem = (id, updatedFields) => {
    setJogloMenus((prev) =>
      prev.map((m) => (m.id === id ? { ...m, ...updatedFields } : m))
    );
  };

  const addMenuItem = (item) => {
    setJogloMenus((prev) => [...prev, { ...item, id: `joglo-${Date.now()}` }]);
  };

  const deleteMenuItem = (id) => {
    setJogloMenus((prev) => prev.filter((m) => m.id !== id));
  };

  const updateBundle = (id, updatedFields) => {
    setBundles((prev) =>
      prev.map((b) => (b.id === id ? { ...b, ...updatedFields } : b))
    );
  };

  // Admin Auth Methods
  const loginAdmin = (email, password) => {
    if (email === 'admin@rezacatering.com' && password === 'admin123') {
      const user = {
        name: 'Reza Admin Officer',
        email: 'admin@rezacatering.com',
        role: 'superadmin'
      };
      setAdminUser(user);
      localStorage.setItem('rc_admin_user', JSON.stringify(user));
      return { success: true };
    }
    return { success: false, message: 'Kombinasi email atau kata sandi admin tidak tepat.' };
  };

  const logoutAdmin = () => {
    setAdminUser(null);
    localStorage.removeItem('rc_admin_user');
  };

  return (
    <CateringContext.Provider
      value={{
        services,
        jogloMenus,
        bundles,
        bookings,
        recommendationResult,
        selectedConfig,
        adminUser,
        faqs: INITIAL_FAQS,
        testimonials: INITIAL_TESTIMONIALS,
        setSelectedConfig,
        checkDateAvailability,
        runRecommendation,
        submitBooking,
        updateBookingStatus,
        verifyPayment,
        updateServicePrice,
        updateMenuItem,
        addMenuItem,
        deleteMenuItem,
        updateBundle,
        loginAdmin,
        logoutAdmin
      }}
    >
      {children}
    </CateringContext.Provider>
  );
}

export function useCatering() {
  const context = useContext(CateringContext);
  if (!context) {
    throw new Error('useCatering must be used within a CateringProvider');
  }
  return context;
}
