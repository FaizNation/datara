import api, { setAuthTokens, clearAuthTokens, getRefreshToken } from './api';

export const DEFAULT_MENU_FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1555244162-803834f70033?auto=format&fit=crop&w=600&q=80';

const LOCAL_MENU_IMAGES_KEY = 'rc_menu_images_override';

export function getLocalMenuImageMap() {
  try {
    const raw = localStorage.getItem(LOCAL_MENU_IMAGES_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveLocalMenuImage(menuId, imageUrl) {
  if (!menuId) return;
  const map = getLocalMenuImageMap();
  if (imageUrl) {
    map[String(menuId)] = imageUrl;
  } else {
    delete map[String(menuId)];
  }
  localStorage.setItem(LOCAL_MENU_IMAGES_KEY, JSON.stringify(map));
}

/**
 * Resolve menu photo from backend `image_url` (or local override cache while backend migration is pending),
 * with smart fallback by menu name.
 */
export function resolveMenuImage(menu) {
  const localMap = getLocalMenuImageMap();
  const localOverride = menu?.id ? localMap[String(menu.id)] : '';
  const explicit = (menu?.image_url || menu?.image || localOverride || '').trim();
  if (explicit) return explicit;

  const lower = (menu?.name || '').toLowerCase();
  if (lower.includes('sate')) {
    return 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=600&q=80';
  }
  if (lower.includes('kambing') || lower.includes('zuppa')) {
    return 'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=600&q=80';
  }
  if (lower.includes('bakso') || lower.includes('soto')) {
    return 'https://images.unsplash.com/photo-1569058242253-92a9c755a0ec?auto=format&fit=crop&w=600&q=80';
  }
  if (lower.includes('dawet') || lower.includes('es ') || lower.includes('dessert')) {
    return 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80';
  }
  if (lower.includes('siomay') || lower.includes('dimsum')) {
    return 'https://images.unsplash.com/photo-1496116218417-1a781b1c416c?auto=format&fit=crop&w=600&q=80';
  }
  return DEFAULT_MENU_FALLBACK_IMAGE;
}

/**
 * Map a backend catalog menu (service.code === 'prasmanan') to the UI buffet tier shape.
 */
function mapPrasmananService(menu) {
  const inclusions = (menu.description || '')
    .split(',')
    .map((s) => s.trim().replace(/\.$/, ''))
    .filter(Boolean);

  const localMap = getLocalMenuImageMap();
  const explicitImage = (menu.image_url || menu.image || localMap[String(menu.id)] || '').trim() || null;

  return {
    id: menu.id,
    menu_id: menu.id,
    name: menu.name,
    type: 'buffet',
    price_per_portion: Number(menu.price_per_portion),
    description: menu.description || '',
    image_url: explicitImage,
    image: explicitImage,
    min_portions: 100,
    menu_inclusions: inclusions,
    badge: menu.service_price?.label?.split('(')[0]?.trim() || 'Prasmanan',
  };
}

/**
 * Map a backend catalog menu (service.code === 'joglo') to the UI Joglo menu shape.
 */
function mapJogloMenu(menu) {
  const localMap = getLocalMenuImageMap();
  const explicitImage = (menu.image_url || menu.image || localMap[String(menu.id)] || '').trim() || null;

  return {
    id: menu.id,
    menu_id: menu.id,
    name: menu.name,
    category: menu.category?.name || 'Gubukan Spesial',
    price_per_portion: Number(menu.price_per_portion),
    description: menu.description || '',
    image_url: explicitImage,
    image: resolveMenuImage(menu),
  };
}

/**
 * Map a backend bundle package to the UI bundle shape.
 */
function mapBundle(bundle) {
  const itemLabels = (bundle.items || []).map((item) => {
    const menuName = item.menu?.name || `Menu #${item.menu_id}`;
    return item.portions ? `${menuName} (${item.portions} porsi)` : menuName;
  });

  return {
    id: bundle.id,
    bundle_id: bundle.id,
    code: bundle.code,
    name: bundle.name,
    price: Number(bundle.price),
    max_invitations: Number(bundle.capacity_invitations),
    capacity_invitations: Number(bundle.capacity_invitations),
    description: bundle.description || '',
    is_customizable: Boolean(bundle.is_customizable),
    inclusions:
      itemLabels.length > 0
        ? itemLabels
        : [
            `Kapasitas maksimal ${bundle.capacity_invitations} undangan`,
            bundle.description || 'Paket lengkap siap acara',
          ],
  };
}

/**
 * Fetch catalog menus and bundles from backend.
 */
export async function fetchCatalogData() {
  const [menusRes, bundlesRes] = await Promise.all([
    api.get('/catalog/menus', { params: { limit: 100 } }),
    api.get('/catalog/bundles', { params: { limit: 100 } }),
  ]);

  const rawMenus = menusRes.data?.data || [];
  const rawBundles = bundlesRes.data?.data || [];

  const services = rawMenus
    .filter((m) => m.service?.code === 'prasmanan')
    .map(mapPrasmananService);

  const jogloMenus = rawMenus
    .filter((m) => m.service?.code === 'joglo')
    .map(mapJogloMenu);

  const bundles = rawBundles.map(mapBundle);

  return { services, jogloMenus, bundles };
}

/**
 * Fetch date availability map from backend.
 * Returns { [YYYY-MM-DD]: { date, confirmedCount, isAvailable, remainingSlots, status } }
 */
export async function fetchAvailabilityMap() {
  const res = await api.get('/bookings/availability');
  const bookedDates = res.data?.data?.booked_dates || [];
  const maxCap = res.data?.data?.max_capacity_per_date || 3;

  const map = {};
  bookedDates.forEach((entry) => {
    const confirmedCount = Number(entry.confirmed_count || 0);
    const remainingSlots =
      entry.remaining_slots !== undefined
        ? Number(entry.remaining_slots)
        : Math.max(0, maxCap - confirmedCount);
    const isAvailable =
      entry.is_available !== undefined ? Boolean(entry.is_available) : remainingSlots > 0;

    map[entry.date] = {
      date: entry.date,
      confirmedCount,
      isAvailable,
      remainingSlots,
      status: !isAvailable ? 'full' : remainingSlots <= 1 ? 'limited' : 'available',
    };
  });

  return map;
}

/**
 * Map a backend recommendation entry to the UI RecommendationCard shape.
 */
function mapRecommendationItem(item, idx, eventSummary) {
  const isBundle = item.recommendation_type === 'bundle';
  const portions = eventSummary?.estimated_attendees || 0;

  const components = (item.price_breakdown || []).map((pb) => ({
    name: pb.item_name,
    type: isBundle ? 'Paket Bundling' : `Slot ${pb.slot_index}`,
    portions: pb.portions,
    price_per_portion: isBundle ? 0 : pb.unit_price,
    subtotal: pb.subtotal,
  }));

  const selectedItemsForBooking = (item.selected_menus || []).map((sm) => ({
    menu_id: sm.menu_id,
    slot_index: sm.slot_index,
  }));

  const primaryTitle = isBundle
    ? item.rule_name
    : item.selected_menus?.[0]?.menu_name || item.rule_name;

  return {
    id: `${item.rule_code || 'rec'}-${item.bundle_id || idx}-${item.total_price}`,
    config_type: isBundle ? 'bundle' : item.rule_code || 'custom',
    configuration_type: isBundle ? 'bundle' : 'custom',
    title: primaryTitle,
    subtitle: isBundle ? 'Paket Bundling All-In' : `Konfigurasi ${item.rule_name}`,
    total_cost: Number(item.total_price),
    portions,
    is_bundle: isBundle,
    bundle_id: item.bundle_id || null,
    items: selectedItemsForBooking,
    components,
    difference_from_budget: Math.max(0, Number(item.budget_difference || 0)),
    explanation: Array.isArray(item.explanation) ? item.explanation.join(' ') : item.explanation || '',
  };
}

/**
 * Request recommendations from backend engine.
 */
export async function fetchRecommendations({ eventType, invitations, budget, preferences }) {
  const normalizedEventType = eventType === 'non-wedding' ? 'non_wedding' : eventType;
  const res = await api.post('/recommendations', {
    event_type: normalizedEventType,
    invitation_quantity: Number(invitations),
    budget: Number(budget),
    service_preferences: preferences,
  });

  const data = res.data;
  const eventSummary = data.event_summary;
  const withinRaw = data.recommendations?.within_budget || [];
  const aboveRaw = data.recommendations?.above_budget || [];

  // Sort within_budget closest to budget (highest value within budget first),
  // and above_budget closest to budget (lowest excess first), capped at 12 cards per section.
  const withinSorted = [...withinRaw]
    .sort((a, b) => Number(b.total_price) - Number(a.total_price))
    .slice(0, 12)
    .map((item, idx) => mapRecommendationItem(item, idx, eventSummary));

  const aboveSorted = [...aboveRaw]
    .sort((a, b) => Number(a.total_price) - Number(b.total_price))
    .slice(0, 12)
    .map((item, idx) => mapRecommendationItem(item, idx, eventSummary));

  return {
    success: true,
    event_summary: eventSummary,
    recommendations: {
      within_budget: withinSorted,
      above_budget: aboveSorted,
    },
    counts: data.counts,
    message: data.message,
  };
}

/**
 * Auth API (Customer & Admin)
 */
export async function loginWithEmail(email, password) {
  const res = await api.post('/auth/login', { email, password });
  const payload = res.data?.data;
  if (payload?.access_token) {
    setAuthTokens({
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    });
  }
  return payload;
}

export async function registerCustomerAccount({ name, email, password, phone }) {
  const res = await api.post('/auth/register', { name, email, password, phone });
  const payload = res.data?.data;
  if (payload?.access_token) {
    setAuthTokens({
      accessToken: payload.access_token,
      refreshToken: payload.refresh_token,
    });
  }
  return payload;
}

export async function fetchCurrentUser() {
  const res = await api.get('/auth/me');
  return res.data?.data?.user || res.data?.data;
}

export async function logoutAccount() {
  const refreshToken = getRefreshToken();
  try {
    if (refreshToken) {
      await api.post('/auth/logout', { refresh_token: refreshToken });
    }
  } finally {
    clearAuthTokens();
  }
}

/**
 * Map backend booking record into the UI booking shape used across MyBookingsPage & BookingDetailPage.
 */
export function mapBackendBooking(b) {
  const latestPayment = b.payments?.[0];
  const paidDp = (b.payments || []).reduce((sum, p) => sum + Number(p.amount || 0), 0);

  return {
    id: b.booking_code || String(b.id),
    backend_id: b.id,
    booking_code: b.booking_code,
    customer_name: b.user?.name || b.customer_name || 'Customer',
    customer_phone: b.user?.phone || b.customer_phone || '-',
    customer_email: b.user?.email || b.customer_email || '-',
    event_type: b.event_type?.code || b.event_type || 'wedding',
    event_date: b.event_date,
    event_time: b.event_time || '11:00 WIB',
    venue_address: b.location || b.venue_address || '-',
    invitation_quantity: b.invitation_quantity,
    estimated_attendees: b.estimated_attendees,
    budget: Number(b.budget || 0),
    configuration_type: b.configuration_type,
    selected_service_name:
      b.bundle?.name ||
      b.items?.[0]?.menu?.name ||
      b.items?.[0]?.menu_name_snapshot ||
      'Konfigurasi Catering',
    selected_menus: (b.items || []).map((i) => i.menu_name_snapshot || i.menu?.name).filter(Boolean),
    total_cost: Number(b.total_amount || b.total_cost || 0),
    dp_amount: paidDp || Number(b.dp_amount || 0),
    payment_status: latestPayment?.verification_status || b.payment_status || 'pending',
    booking_status: b.status || b.booking_status || 'pending',
    proof_url: latestPayment?.proof_url || b.proof_url || '',
    notes: b.notes || '',
    created_at: b.createdAt || b.created_at,
  };
}

export async function createBackendBooking(bookingPayload) {
  const res = await api.post('/bookings', bookingPayload);
  return res.data?.data;
}

export async function submitBookingPayment(bookingBackendId, paymentPayload) {
  const res = await api.post(`/bookings/${bookingBackendId}/payments`, paymentPayload);
  return res.data?.data;
}

export async function fetchMyBackendBookings() {
  const res = await api.get('/my-bookings', { params: { limit: 50 } });
  const raw = res.data?.data || [];
  return raw.map(mapBackendBooking);
}

export async function fetchBackendBookingById(id) {
  const res = await api.get(`/bookings/${id}`);
  return mapBackendBooking(res.data?.data);
}
