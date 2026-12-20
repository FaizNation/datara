const { Package, Menu, Service } = require('../models');
const { validateAndEstimateEvent } = require('./pricingService');
const { formatRupiah } = require('../utils/response');

/**
 * Generates combinations with replacement of size `k` from `arr`.
 * Allows 2 Joglo slots to have different menus (AC-05) or same menu.
 */
function combinationsWithReplacement(arr, k) {
  if (k === 0) return [[]];
  if (arr.length === 0) return [];
  const results = [];

  function backtrack(startIdx, current) {
    if (current.length === k) {
      results.push([...current]);
      return;
    }
    for (let i = startIdx; i < arr.length; i += 1) {
      current.push(arr[i]);
      backtrack(i, current);
      current.pop();
    }
  }

  backtrack(0, []);
  return results;
}

/**
 * Selects up to `maxCount` representative menus while preserving any preferred menus
 * and distinct price points (min, mid, max) for scalability.
 */
function selectCandidateMenus(menus, preferredMenuIds = [], maxCount = 6) {
  if (menus.length <= maxCount) return menus;

  const preferredSet = new Set(preferredMenuIds);
  const preferred = menus.filter((m) => preferredSet.has(m.id));
  const others = menus.filter((m) => !preferredSet.has(m.id));

  const picked = [...preferred];
  const seenPrices = new Set(picked.map((m) => Number(m.price_per_portion)));

  // First pass: pick distinct price points
  for (const menu of others) {
    if (picked.length >= maxCount) break;
    const price = Number(menu.price_per_portion);
    if (!seenPrices.has(price)) {
      picked.push(menu);
      seenPrices.add(price);
    }
  }

  // Second pass: fill remaining slots if needed
  for (const menu of others) {
    if (picked.length >= maxCount) break;
    if (!picked.some((p) => p.id === menu.id)) {
      picked.push(menu);
    }
  }

  return picked.sort((a, b) => Number(a.price_per_portion) - Number(b.price_per_portion));
}

/**
 * Knowledge-Based Recommendation Engine aligned with Katalog 2027
 * (Prasmanan, Menu Tradisional, Pondok Joglo add-on, Wedding Package All-In).
 */
async function generateRecommendations({
  event_type,
  invitation_quantity,
  budget,
  service_preferences = ['buffet', 'joglo', 'bundle'],
}) {
  const { eventType, estimatedAttendees: G } = await validateAndEstimateEvent(
    event_type,
    invitation_quantity
  );

  const U = Number(invitation_quantity);
  const B = Number(budget);
  const preferences =
    Array.isArray(service_preferences) && service_preferences.length > 0
      ? service_preferences
      : ['buffet', 'joglo', 'bundle'];

  const [packages, jogloMenus] = await Promise.all([
    Package.findAll({ where: { is_active: true }, order: [['id', 'ASC']] }),
    Menu.findAll({
      where: { is_active: true },
      include: [
        {
          model: Service,
          as: 'service',
          where: { is_active: true, code: 'joglo' },
          attributes: ['id', 'code', 'name'],
        },
      ],
      order: [['price_per_portion', 'ASC']],
    }),
  ]);

  const prasmananPkgs = packages.filter(
    (p) => p.group_name === 'Paket Prasmanan' || p.group_name === 'Paket Menu Tradisional'
  );
  const weddingPkgs = packages.filter((p) => p.group_name === 'Paket Bundling');
  const sortedJoglo = jogloMenus
    .map((m) => ({
      menu_id: m.id,
      id: m.id,
      name: m.name,
      price_per_portion: Number(m.price_per_portion),
    }))
    .sort((a, b) => a.price_per_portion - b.price_per_portion);

  const rawRecommendations = [];

  // 1. Buffet / Tradisional packages from Katalog 2027
  if (preferences.includes('buffet')) {
    prasmananPkgs.forEach((pkg) => {
      const minOrder = Number(pkg.min_order || 100);
      const portions = Math.max(G, minOrder);
      const price = Number(pkg.price);
      const totalCost = price * portions;
      rawRecommendations.push({
        id: `k2027-${pkg.code}`,
        config_type: 'catalog_2027',
        configuration_type: 'custom',
        package_code: pkg.code,
        package_quantity: portions,
        addons: [],
        title: pkg.name,
        subtitle: `${pkg.group_name} (${portions} porsi)`,
        is_bundle: false,
        portions,
        components: [
          {
            name: pkg.name,
            type: pkg.group_name,
            portions,
            price_per_portion: price,
            subtotal: totalCost,
          },
        ],
        totalCost,
        explanation: `Menggunakan paket resmi Katalog 2027 ${pkg.name} (${formatRupiah(price)}/pax) untuk ${portions} porsi tamu.`,
      });
    });
  }

  // 2. Buffet + Joglo combinations from Katalog 2027
  if (
    preferences.includes('buffet') &&
    preferences.includes('joglo') &&
    prasmananPkgs.length > 0 &&
    sortedJoglo.length > 0
  ) {
    const popularJoglo =
      sortedJoglo.find((j) => j.price_per_portion === 12000) || sortedJoglo[0];
    const secondJoglo =
      sortedJoglo.find((j) => j.price_per_portion === 15000) ||
      sortedJoglo[1] ||
      popularJoglo;

    prasmananPkgs.slice(0, 3).forEach((pkg) => {
      const portions = Math.max(G, Number(pkg.min_order || 100));
      const buffetPrice = Number(pkg.price);
      const buffetSubtotal = buffetPrice * portions;
      const jogloPortions = Math.max(100, Math.round((portions * 0.5) / 50) * 50);
      const jogloSubtotal = popularJoglo.price_per_portion * jogloPortions;
      const totalCost = buffetSubtotal + jogloSubtotal;
      const baseComponents = [
        {
          name: pkg.name,
          type: pkg.group_name,
          portions,
          price_per_portion: buffetPrice,
          subtotal: buffetSubtotal,
        },
        {
          name: `${popularJoglo.name} (${jogloPortions} porsi)`,
          type: 'Menu Joglo',
          portions: jogloPortions,
          price_per_portion: popularJoglo.price_per_portion,
          subtotal: jogloSubtotal,
        },
      ];

      rawRecommendations.push({
        id: `k2027-${pkg.code}-joglo-${popularJoglo.id}`,
        config_type: 'catalog_2027',
        configuration_type: 'custom',
        package_code: pkg.code,
        package_quantity: portions,
        addons: [
          {
            menu_id: popularJoglo.menu_id,
            name: popularJoglo.name,
            qty: jogloPortions,
          },
        ],
        title: `${pkg.name} + ${popularJoglo.name}`,
        subtitle: 'Prasmanan 2027 + Pondok Joglo',
        is_bundle: false,
        portions,
        components: baseComponents,
        totalCost,
        explanation: `Kombinasi ${pkg.name} (${portions} porsi) dengan tambahan pondokan ${popularJoglo.name} (${jogloPortions} porsi).`,
      });

      if (secondJoglo && secondJoglo.name !== popularJoglo.name) {
        const secondSubtotal = secondJoglo.price_per_portion * jogloPortions;
        rawRecommendations.push({
          id: `k2027-${pkg.code}-2joglo`,
          config_type: 'catalog_2027',
          configuration_type: 'custom',
          package_code: pkg.code,
          package_quantity: portions,
          addons: [
            {
              menu_id: popularJoglo.menu_id,
              name: popularJoglo.name,
              qty: jogloPortions,
            },
            {
              menu_id: secondJoglo.menu_id,
              name: secondJoglo.name,
              qty: jogloPortions,
            },
          ],
          title: `${pkg.name} + 2 Pondok Joglo`,
          subtitle: `${popularJoglo.name} & ${secondJoglo.name}`,
          is_bundle: false,
          portions,
          components: [
            ...baseComponents,
            {
              name: `${secondJoglo.name} (${jogloPortions} porsi)`,
              type: 'Menu Joglo',
              portions: jogloPortions,
              price_per_portion: secondJoglo.price_per_portion,
              subtotal: secondSubtotal,
            },
          ],
          totalCost: totalCost + secondSubtotal,
          explanation: `Paket lengkap ${pkg.name} ditambah 2 pondokan gubokan (${popularJoglo.name} & ${secondJoglo.name}).`,
        });
      }
    });
  }

  // 3. Wedding Package All-In from Katalog 2027
  if (preferences.includes('bundle')) {
    weddingPkgs.forEach((pkg) => {
      const capPortions = pkg.code <= 'P15' ? 350 : pkg.code <= 'P17' ? 500 : 1000;
      const capInvitations = Math.round(capPortions / 1.6);
      if (U > capInvitations && capPortions < G) return;

      const totalCost = Number(pkg.price);
      rawRecommendations.push({
        id: `k2027-${pkg.code}`,
        config_type: 'catalog_2027',
        configuration_type: 'bundle',
        package_code: pkg.code,
        package_quantity: 1,
        addons: [],
        title: pkg.name,
        subtitle: `Wedding Package All-In (~${capPortions} porsi)`,
        is_bundle: true,
        portions: capPortions,
        components: [
          {
            name: `${pkg.name} (Paket Tetap All-In)`,
            type: 'Wedding Package',
            portions: capPortions,
            price_per_portion: 0,
            subtotal: totalCost,
          },
        ],
        totalCost,
        explanation: `Paket pernikahan tetap ${pkg.name} (~${capPortions} porsi tamu) sesuai brosur Katalog 2027.`,
      });
    });
  }

  const withinBudget = [];
  const aboveBudget = [];

  rawRecommendations.forEach((rec) => {
    const diff = rec.totalCost - B;
    const isWithin = rec.totalCost <= B;
    const priceBreakdown = rec.components.map((c, idx) => ({
      slot_index: idx + 1,
      item_name: c.name,
      portions: c.portions,
      unit_price: c.price_per_portion,
      subtotal: c.subtotal,
    }));
    const base = {
      recommendation_type: rec.configuration_type === 'bundle' ? 'bundle' : 'catalog_2027',
      rule_id: null,
      rule_code: rec.package_code,
      rule_name: rec.title,
      bundle_id: null,
      selected_menus: [],
      config_type: rec.config_type,
      configuration_type: rec.configuration_type,
      package_code: rec.package_code,
      package_quantity: rec.package_quantity,
      addons: rec.addons,
      title: rec.title,
      subtitle: rec.subtitle,
      is_bundle: rec.is_bundle,
      portions: rec.portions,
      components: rec.components,
      price_breakdown: priceBreakdown,
      total_cost: rec.totalCost,
      total_price: rec.totalCost,
      budget_difference: diff,
      difference_from_budget: Math.abs(diff),
      budget_status: isWithin ? 'within_budget' : 'above_budget',
    };

    if (isWithin) {
      withinBudget.push({
        ...base,
        explanation: `${rec.explanation} Sesuai budget karena total biaya (${formatRupiah(rec.totalCost)}) berada di bawah anggaran Anda (${formatRupiah(B)}).`,
      });
    } else {
      aboveBudget.push({
        ...base,
        explanation: `${rec.explanation} Alternatif di atas budget karena biaya melebihi anggaran sebesar ${formatRupiah(diff)}.`,
      });
    }
  });

  // Closest to budget first for within-budget, smallest gap first for above-budget.
  withinBudget.sort((a, b) => b.total_cost - a.total_cost);
  aboveBudget.sort((a, b) => a.difference_from_budget - b.difference_from_budget);

  const numericBudget = B;
  const message =
    withinBudget.length > 0
      ? `Ditemukan ${withinBudget.length} konfigurasi Katalog 2027 sesuai anggaran Anda dan ${aboveBudget.length} alternatif di atas budget.`
      : `Belum ada konfigurasi Katalog 2027 di bawah ${formatRupiah(numericBudget)}. Kami menampilkan alternatif terdekat.`;

  return {
    event_summary: {
      event_type: eventType.code,
      event_type_name: eventType.name,
      invitation_quantity: U,
      estimated_attendees: G,
      budget: numericBudget,
    },
    recommendations: {
      within_budget: withinBudget,
      above_budget: aboveBudget,
    },
    counts: {
      within_budget: withinBudget.length,
      above_budget: aboveBudget.length,
    },
    message,
  };
}

module.exports = {
  generateRecommendations,
  combinationsWithReplacement,
  selectCandidateMenus,
};
