import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  INITIAL_SERVICES,
  INITIAL_JOGLO_MENUS,
  INITIAL_BUNDLES,
  INITIAL_BOOKINGS,
  INITIAL_FAQS,
  INITIAL_TESTIMONIALS,
} from '../data/mockData';
import { generateRecommendations } from '../services/recommendationEngine';
import { getAccessToken, getApiErrorMessage } from '../services/api';
import {
  fetchCatalogData,
  fetchAvailabilityMap,
  fetchRecommendations,
  loginWithEmail,
  registerCustomerAccount,
  fetchCurrentUser,
  logoutAccount,
  createBackendBooking,
  submitBookingPayment,
  fetchMyBackendBookings,
  mapBackendBooking,
} from '../services/cateringApi';

const CateringContext = createContext();

export function CateringProvider({ children }) {
  // 1. Catalog State (hydrated from backend API, with local fallback)
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [jogloMenus, setJogloMenus] = useState(INITIAL_JOGLO_MENUS);
  const [bundles, setBundles] = useState(INITIAL_BUNDLES);
  const [availabilityMap, setAvailabilityMap] = useState({});
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);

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

  // 4. Auth State (Hybrid Customer + Admin)
  const [customerUser, setCustomerUser] = useState(() => {
    const saved = localStorage.getItem('rc_customer_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('rc_admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  // Load catalog & availability from backend on mount
  const refreshCatalogAndAvailability = useCallback(async () => {
    setCatalogLoading(true);
    try {
      const [catalog, availMap] = await Promise.all([
        fetchCatalogData(),
        fetchAvailabilityMap(),
      ]);

      if (catalog.services.length > 0) setServices(catalog.services);
      if (catalog.jogloMenus.length > 0) setJogloMenus(catalog.jogloMenus);
      if (catalog.bundles.length > 0) setBundles(catalog.bundles);
      setAvailabilityMap(availMap);
      setBackendConnected(true);
    } catch {
      // Keep mock fallback if backend is not reachable
      setBackendConnected(false);
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshMyBookings = useCallback(async () => {
    if (!getAccessToken()) return;
    try {
      const myList = await fetchMyBackendBookings();
      setBookings(myList);
    } catch {
      // Keep existing bookings state if fetch fails
    }
  }, []);

  useEffect(() => {
    refreshCatalogAndAvailability();
  }, [refreshCatalogAndAvailability]);

  // Restore authenticated user session if access_token exists
  useEffect(() => {
    const restoreSession = async () => {
      if (!getAccessToken()) return;
      try {
        const user = await fetchCurrentUser();
        if (user?.role === 'admin') {
          setAdminUser(user);
          localStorage.setItem('rc_admin_user', JSON.stringify(user));
        } else if (user) {
          setCustomerUser(user);
          localStorage.setItem('rc_customer_user', JSON.stringify(user));
          await refreshMyBookings();
        }
      } catch {
        // Token expired/invalid and refresh failed
      }
    };
    restoreSession();
  }, [refreshMyBookings]);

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

  // Capacity check per date (Max 3 confirmed per date)
  const checkDateAvailability = (dateString) => {
    if (!dateString) return { confirmedCount: 0, isAvailable: true, remainingSlots: 3, status: 'available' };

    if (availabilityMap[dateString]) {
      return availabilityMap[dateString];
    }

    if (backendConnected) {
      return {
        date: dateString,
        confirmedCount: 0,
        isAvailable: true,
        remainingSlots: 3,
        status: 'available',
      };
    }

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
      status: !isAvailable ? 'full' : remainingSlots <= 1 ? 'limited' : 'available',
    };
  };

  // Run Recommendation Calculation (Backend API first, fallback to local engine)
  const runRecommendation = async (inputParams) => {
    try {
      const result = await fetchRecommendations(inputParams);
      setRecommendationResult(result);
      return result;
    } catch (err) {
      // Fallback to local engine if backend unreachable, otherwise surface backend validation error
      if (err?.response?.data?.message) {
        return { success: false, error: err.response.data.message };
      }
      const localResult = generateRecommendations(inputParams, services, jogloMenus, bundles);
      setRecommendationResult(localResult);
      return localResult;
    }
  };

  // Customer Hybrid Auth Actions
  const loginCustomer = async (email, password) => {
    try {
      const payload = await loginWithEmail(email, password);
      const user = payload.user;
      setCustomerUser(user);
      localStorage.setItem('rc_customer_user', JSON.stringify(user));
      await refreshMyBookings();
      return { success: true, user };
    } catch (err) {
      return { success: false, message: getApiErrorMessage(err, 'Email atau kata sandi salah.') };
    }
  };

  const registerCustomer = async ({ name, email, password, phone }) => {
    try {
      const payload = await registerCustomerAccount({ name, email, password, phone });
      const user = payload.user;
      setCustomerUser(user);
      localStorage.setItem('rc_customer_user', JSON.stringify(user));
      setBookings([]);
      return { success: true, user };
    } catch (err) {
      return { success: false, message: getApiErrorMessage(err, 'Pendaftaran akun gagal.') };
    }
  };

  const logoutCustomer = async () => {
    await logoutAccount();
    setCustomerUser(null);
    setBookings([]);
    localStorage.removeItem('rc_customer_user');
    localStorage.removeItem('rc_bookings');
  };

  // Create New Booking + Upload DP Payment (Backend API when authenticated)
  const submitBooking = async (bookingData) => {
    if (backendConnected && getAccessToken()) {
      const backendPayload = {
        event_type: bookingData.event_type || 'wedding',
        event_date: bookingData.event_date,
        event_time: bookingData.event_time || '11:00 WIB',
        location: bookingData.venue_address,
        invitation_quantity: Number(bookingData.invitation_quantity),
        budget: Number(bookingData.budget || bookingData.total_cost),
        configuration_type: bookingData.configuration_type === 'bundle' ? 'bundle' : 'custom',
        bundle_id: bookingData.bundle_id || undefined,
        items: bookingData.configuration_type === 'bundle' ? undefined : bookingData.items,
        client_total_amount: Number(bookingData.total_cost),
        notes: bookingData.notes || undefined,
      };

      const created = await createBackendBooking(backendPayload);

      // Submit initial DP payment record
      if (bookingData.dp_amount >= 1000000) {
        await submitBookingPayment(created.id, {
          amount: Number(bookingData.dp_amount),
          payment_type: 'dp',
          proof_url: bookingData.proof_url,
        });
      }

      const mapped = mapBackendBooking({
        ...created,
        payments: [
          {
            amount: bookingData.dp_amount,
            verification_status: 'pending',
            proof_url: bookingData.proof_url,
          },
        ],
      });

      setBookings((prev) => [mapped, ...prev]);
      refreshCatalogAndAvailability();
      return mapped;
    }

    // Fallback local mock submission
    const now = new Date();
    const yearMonth = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
    const id = `RC-${yearMonth}-${String(bookings.length + 1).padStart(3, '0')}`;

    const newBooking = {
      id,
      ...bookingData,
      payment_status: 'pending',
      booking_status: 'pending',
      created_at: now.toISOString(),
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

  // Admin Auth Methods (tries backend API first, keeps demo fallback if offline)
  const loginAdmin = async (email, password) => {
    try {
      const payload = await loginWithEmail(email, password);
      if (payload?.user?.role !== 'admin') {
        return { success: false, message: 'Akun ini bukan akun admin.' };
      }
      setAdminUser(payload.user);
      localStorage.setItem('rc_admin_user', JSON.stringify(payload.user));
      return { success: true };
    } catch (err) {
      if (err?.code === 'ERR_NETWORK' && email === 'admin@rezacatering.com' && password === 'admin123') {
        const user = {
          name: 'Reza Admin Officer',
          email: 'admin@rezacatering.com',
          role: 'admin',
        };
        setAdminUser(user);
        localStorage.setItem('rc_admin_user', JSON.stringify(user));
        return { success: true };
      }
      return {
        success: false,
        message: getApiErrorMessage(err, 'Kombinasi email atau kata sandi admin tidak tepat.'),
      };
    }
  };

  const logoutAdmin = async () => {
    await logoutAccount();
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
        customerUser,
        adminUser,
        catalogLoading,
        backendConnected,
        faqs: INITIAL_FAQS,
        testimonials: INITIAL_TESTIMONIALS,
        setSelectedConfig,
        checkDateAvailability,
        runRecommendation,
        submitBooking,
        loginCustomer,
        registerCustomer,
        logoutCustomer,
        refreshMyBookings,
        refreshCatalogAndAvailability,
        updateBookingStatus,
        verifyPayment,
        updateServicePrice,
        updateMenuItem,
        addMenuItem,
        deleteMenuItem,
        updateBundle,
        loginAdmin,
        logoutAdmin,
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
