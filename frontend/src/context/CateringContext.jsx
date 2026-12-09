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
import { getAccessToken, clearAuthTokens, getApiErrorMessage } from '../services/api';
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
  getLocalMenuImageMap,
  saveLocalMenuImage,
} from '../services/cateringApi';
import {
  fetchAdminDashboard,
  fetchAdminBookings,
  updateAdminBookingStatus,
  verifyAdminPayment,
  fetchAdminServices,
  createAdminService,
  updateAdminService,
  deleteAdminService,
  fetchAdminMenus,
  createAdminMenu,
  updateAdminMenu,
  deleteAdminMenu,
  fetchAdminBundles,
  createAdminBundle,
  updateAdminBundle,
  deleteAdminBundle,
  fetchAdminRules,
  createAdminRule,
  updateAdminRule,
  deleteAdminRule,
} from '../services/adminApi';

const CateringContext = createContext();

export function CateringProvider({ children }) {
  // 1. Public Catalog State (hydrated from backend API, with local fallback)
  const [services, setServices] = useState(INITIAL_SERVICES);
  const [jogloMenus, setJogloMenus] = useState(INITIAL_JOGLO_MENUS);
  const [bundles, setBundles] = useState(INITIAL_BUNDLES);
  const [availabilityMap, setAvailabilityMap] = useState({});
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);

  // 2. Customer Bookings State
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

  // 4. Auth State (Hybrid Customer + Backend Admin)
  const [customerUser, setCustomerUser] = useState(() => {
    const saved = localStorage.getItem('rc_customer_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [adminUser, setAdminUser] = useState(() => {
    const saved = localStorage.getItem('rc_admin_user');
    return saved ? JSON.parse(saved) : null;
  });

  // 5. Admin Backend Dataset
  const [adminDashboardStats, setAdminDashboardStats] = useState({
    bookings_by_status: {},
    payments_by_status: {},
    total_verified_revenue: 0,
  });
  const [adminBookings, setAdminBookings] = useState([]);
  const [adminServices, setAdminServices] = useState([]);
  const [adminMenus, setAdminMenus] = useState([]);
  const [adminBundles, setAdminBundles] = useState([]);
  const [adminRules, setAdminRules] = useState([]);
  const [adminLoading, setAdminLoading] = useState(false);

  // Load public catalog & availability from backend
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

  // Load all Admin data from /api/admin/*
  const refreshAdminData = useCallback(async () => {
    if (!getAccessToken()) return;
    setAdminLoading(true);
    try {
      const [dashboard, bookingsRes, svcs, mns, bndls, rls] = await Promise.all([
        fetchAdminDashboard(),
        fetchAdminBookings({ limit: 100 }),
        fetchAdminServices(),
        fetchAdminMenus(),
        fetchAdminBundles(),
        fetchAdminRules(),
      ]);

      const localImages = getLocalMenuImageMap();
      setAdminDashboardStats(dashboard);
      setAdminBookings(bookingsRes.bookings);
      setAdminServices(svcs);
      setAdminMenus(
        mns.map((m) => ({
          ...m,
          image_url: m.image_url || localImages[String(m.id)] || null,
        }))
      );
      setAdminBundles(bndls);
      setAdminRules(rls);
      setBackendConnected(true);
    } catch {
      // Handled per-page or via auth interceptor
    } finally {
      setAdminLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshCatalogAndAvailability();
  }, [refreshCatalogAndAvailability]);

  // Restore authenticated user session if access_token exists
  useEffect(() => {
    const restoreSession = async () => {
      if (!getAccessToken()) {
        setAdminUser(null);
        localStorage.removeItem('rc_admin_user');
        return;
      }
      try {
        const user = await fetchCurrentUser();
        if (user?.role === 'admin') {
          setAdminUser(user);
          setCustomerUser(null);
          localStorage.setItem('rc_admin_user', JSON.stringify(user));
          localStorage.removeItem('rc_customer_user');
          await refreshAdminData();
        } else if (user) {
          setCustomerUser(user);
          setAdminUser(null);
          localStorage.setItem('rc_customer_user', JSON.stringify(user));
          localStorage.removeItem('rc_admin_user');
          await refreshMyBookings();
        }
      } catch {
        clearAuthTokens();
        setAdminUser(null);
        setCustomerUser(null);
        localStorage.removeItem('rc_admin_user');
        localStorage.removeItem('rc_customer_user');
      }
    };
    restoreSession();
  }, [refreshMyBookings, refreshAdminData]);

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
      setAdminUser(null);
      localStorage.setItem('rc_customer_user', JSON.stringify(user));
      localStorage.removeItem('rc_admin_user');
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
      setAdminUser(null);
      localStorage.setItem('rc_customer_user', JSON.stringify(user));
      localStorage.removeItem('rc_admin_user');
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
      const rawType = bookingData.event_type || 'wedding';
      const backendPayload = {
        event_type: rawType === 'non-wedding' ? 'non_wedding' : rawType,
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

  // --- Admin Auth Methods (strictly authenticated against backend /api/auth/login) ---
  const loginAdmin = async (email, password) => {
    try {
      const payload = await loginWithEmail(email, password);
      if (payload?.user?.role !== 'admin') {
        await logoutAccount();
        return { success: false, message: 'Akses ditolak: akun ini bukan akun Admin.' };
      }
      setAdminUser(payload.user);
      setCustomerUser(null);
      localStorage.setItem('rc_admin_user', JSON.stringify(payload.user));
      localStorage.removeItem('rc_customer_user');
      await refreshAdminData();
      return { success: true, user: payload.user };
    } catch (err) {
      return {
        success: false,
        message: getApiErrorMessage(err, 'Kombinasi email atau kata sandi admin tidak tepat.'),
      };
    }
  };

  const logoutAdmin = async () => {
    await logoutAccount();
    setAdminUser(null);
    setAdminBookings([]);
    localStorage.removeItem('rc_admin_user');
  };

  // --- Admin Backend Actions ---
  const adminChangeBookingStatus = async (bookingBackendId, newStatus) => {
    await updateAdminBookingStatus(bookingBackendId, newStatus);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminHandlePaymentVerification = async (paymentId, verification_status, rejection_reason = null) => {
    await verifyAdminPayment(paymentId, { verification_status, rejection_reason });
    await refreshAdminData();
  };

  const adminConfirmBookingWithPayments = async (booking) => {
    // 1. Lock date quota & confirm booking first (throws 409 DATE_FULLY_BOOKED if date already has 3 confirmed)
    await updateAdminBookingStatus(booking.backend_id, 'confirmed');
    // 2. Verify any pending payments attached to this booking
    const pendingPayments = (booking.payments || []).filter(
      (p) => p.verification_status === 'pending'
    );
    for (const p of pendingPayments) {
      await verifyAdminPayment(p.id, { verification_status: 'verified' });
    }
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminAddService = async (payload) => {
    await createAdminService(payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminEditService = async (id, payload) => {
    await updateAdminService(id, payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminRemoveService = async (id) => {
    await deleteAdminService(id);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminAddMenu = async (payload) => {
    const created = await createAdminMenu(payload);
    if (created?.id && payload.image_url !== undefined) {
      saveLocalMenuImage(created.id, payload.image_url);
    }
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminEditMenu = async (id, payload) => {
    await updateAdminMenu(id, payload);
    if (payload.image_url !== undefined) {
      saveLocalMenuImage(id, payload.image_url);
    }
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminRemoveMenu = async (id) => {
    await deleteAdminMenu(id);
    saveLocalMenuImage(id, null);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminAddBundle = async (payload) => {
    await createAdminBundle(payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminEditBundle = async (id, payload) => {
    await updateAdminBundle(id, payload);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminRemoveBundle = async (id) => {
    await deleteAdminBundle(id);
    await Promise.all([refreshAdminData(), refreshCatalogAndAvailability()]);
  };

  const adminAddRule = async (payload) => {
    await createAdminRule(payload);
    await refreshAdminData();
  };

  const adminEditRule = async (id, payload) => {
    await updateAdminRule(id, payload);
    await refreshAdminData();
  };

  const adminRemoveRule = async (id) => {
    await deleteAdminRule(id);
    await refreshAdminData();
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
        // Admin Auth & Data
        loginAdmin,
        logoutAdmin,
        adminLoading,
        adminDashboardStats,
        adminBookings,
        adminServices,
        adminMenus,
        adminBundles,
        adminRules,
        refreshAdminData,
        adminChangeBookingStatus,
        adminHandlePaymentVerification,
        adminConfirmBookingWithPayments,
        adminAddService,
        adminEditService,
        adminRemoveService,
        adminAddMenu,
        adminEditMenu,
        adminRemoveMenu,
        adminAddBundle,
        adminEditBundle,
        adminRemoveBundle,
        adminAddRule,
        adminEditRule,
        adminRemoveRule,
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
