/**
 * Reza Catering — Knowledge-Based Recommendation Engine (Forward Chaining)
 * Implementation of PRD Final specifications (Sections 3.1, 3.2, 3.3, 3.4, 3.5 & 8)
 */

/**
 * Calculate estimated attendees according to PRD 3.1
 * @param {string} eventType - 'wedding' | 'non-wedding'
 * @param {number} invitations - Number of invitations (min 100)
 * @returns {number} Estimated attendees (G)
 */
export function calculateEstimatedAttendees(eventType, invitations) {
  const U = Number(invitations);
  if (isNaN(U) || U < 100) {
    return 0;
  }
  if (eventType === 'wedding') {
    // G = U * 2 * 0.8
    return Math.round(U * 2 * 0.8);
  } else {
    // G = U * 2
    return Math.round(U * 2);
  }
}

/**
 * Generate configurations and evaluate budget
 * @param {Object} params
 * @param {string} params.eventType - 'wedding' | 'non-wedding'
 * @param {number} params.invitations - invitation quantity
 * @param {number} params.budget - customer budget in IDR
 * @param {Array<string>} [params.preferences] - ['buffet', 'joglo', 'bundle']
 * @param {Array<Object>} services - available buffet services
 * @param {Array<Object>} jogloMenus - available joglo menus
 * @param {Array<Object>} bundles - available bundling packages
 */
export function generateRecommendations({
  eventType,
  invitations,
  budget,
  preferences = ['buffet', 'joglo', 'bundle']
}, services, jogloMenus, bundles) {
  const U = Number(invitations);
  const B = Number(budget);

  // RULE 1: Validate minimum 100 invitations
  if (U < 100) {
    return {
      success: false,
      error: 'Jumlah undangan minimal adalah 100 undangan.',
      event_summary: null,
      recommendations: { within_budget: [], above_budget: [] }
    };
  }

  // RULE 2: Calculate estimated attendees
  const G = calculateEstimatedAttendees(eventType, U);

  const rawRecommendations = [];

  // Sort menus for deterministic, realistic defaults
  const sortedBuffets = [...services].sort((a, b) => a.price_per_portion - b.price_per_portion);
  const sortedJoglos = [...jogloMenus].sort((a, b) => a.price_per_portion - b.price_per_portion);

  // Pick representative joglo options
  // E.g., low-mid joglo (Es Doger / Bakso) and mid-high (Sate Ayam / Zuppa / Kambing Guling)
  const affordableJoglo1 = sortedJoglos[0]; // Es Doger (6k)
  const popularJoglo1 = sortedJoglos.find(j => j.id === 'joglo-sate-ayam') || sortedJoglos[2]; // Sate Ayam (12k)
  const popularJoglo2 = sortedJoglos.find(j => j.id === 'joglo-bakso-malang') || sortedJoglos[1]; // Bakso (10k)
  const premiumJoglo = sortedJoglos.find(j => j.id === 'joglo-kambing-guling') || sortedJoglos[sortedJoglos.length - 1]; // Kambing Guling (18k)

  const wantsBuffet = preferences.includes('buffet') || preferences.length === 0;
  const wantsJoglo = preferences.includes('joglo') || preferences.length === 0;
  const wantsBundle = preferences.includes('bundle') || preferences.length === 0;

  // RULE 3 & 4: Generate valid configurations
  // 1. Konfigurasi Standar: 1 Prasmanan + 2 Joglo (for each buffet tier)
  if (wantsBuffet && wantsJoglo) {
    sortedBuffets.forEach((buffet) => {
      const buffetCost = G * buffet.price_per_portion;
      const joglo1Cost = G * popularJoglo1.price_per_portion;
      const joglo2Cost = G * popularJoglo2.price_per_portion;
      const total = buffetCost + joglo1Cost + joglo2Cost;

      rawRecommendations.push({
        id: `rec-standar-${buffet.id}`,
        config_type: 'standar',
        title: `Konfigurasi Standar — ${buffet.name}`,
        subtitle: '1 Prasmanan Utama + 2 Gubokan Joglo Pilihan',
        portions: G,
        components: [
          {
            type: 'Prasmanan',
            name: buffet.name,
            service_id: buffet.id,
            portions: G,
            price_per_portion: buffet.price_per_portion,
            subtotal: buffetCost,
            menu_inclusions: buffet.menu_inclusions
          },
          {
            type: 'Joglo Slot 1',
            name: popularJoglo1.name,
            menu_id: popularJoglo1.id,
            portions: G,
            price_per_portion: popularJoglo1.price_per_portion,
            subtotal: joglo1Cost
          },
          {
            type: 'Joglo Slot 2',
            name: popularJoglo2.name,
            menu_id: popularJoglo2.id,
            portions: G,
            price_per_portion: popularJoglo2.price_per_portion,
            subtotal: joglo2Cost
          }
        ],
        total_cost: total,
        explanation: `Konfigurasi Standar menyajikan 1 hidangan prasmanan ${buffet.name} didampingi 2 gubokan favorit (${popularJoglo1.name} & ${popularJoglo2.name}) untuk ${G} porsi tamu.`
      });
    });
  }

  // 2. Konfigurasi Hemat: 1 Prasmanan + 1 Joglo
  if (wantsBuffet && wantsJoglo) {
    // Generate for best seller buffet & economy buffet
    const selectedBuffetsForHemat = [sortedBuffets[0], sortedBuffets[1]];
    selectedBuffetsForHemat.forEach((buffet) => {
      const buffetCost = G * buffet.price_per_portion;
      const jogloCost = G * popularJoglo2.price_per_portion; // Bakso Malang (10k)
      const total = buffetCost + jogloCost;

      rawRecommendations.push({
        id: `rec-hemat-${buffet.id}`,
        config_type: 'hemat',
        title: `Konfigurasi Hemat — ${buffet.name}`,
        subtitle: '1 Prasmanan Utama + 1 Gubokan Joglo',
        portions: G,
        components: [
          {
            type: 'Prasmanan',
            name: buffet.name,
            service_id: buffet.id,
            portions: G,
            price_per_portion: buffet.price_per_portion,
            subtotal: buffetCost,
            menu_inclusions: buffet.menu_inclusions
          },
          {
            type: 'Joglo Slot 1',
            name: popularJoglo2.name,
            menu_id: popularJoglo2.id,
            portions: G,
            price_per_portion: popularJoglo2.price_per_portion,
            subtotal: jogloCost
          }
        ],
        total_cost: total,
        explanation: `Pilihan hemat bernilai tinggi memadukan menu prasmanan ${buffet.name} dengan 1 pondok gubokan ${popularJoglo2.name} untuk efisiensi biaya resepsi.`
      });
    });
  }

  // 3. Konfigurasi Joglo Only: 3 Joglo
  if (wantsJoglo) {
    const j1 = popularJoglo1; // Sate Ayam
    const j2 = popularJoglo2; // Bakso Malang
    const j3 = affordableJoglo1; // Es Doger
    const total = (G * j1.price_per_portion) + (G * j2.price_per_portion) + (G * j3.price_per_portion);

    rawRecommendations.push({
      id: 'rec-joglo-only',
      config_type: 'joglo_only',
      title: 'Konfigurasi Joglo Feast (Food Stalls Only)',
      subtitle: '3 Pondok Joglo Tradisional & Modern',
      portions: G,
      components: [
        {
          type: 'Joglo Slot 1',
          name: j1.name,
          menu_id: j1.id,
          portions: G,
          price_per_portion: j1.price_per_portion,
          subtotal: G * j1.price_per_portion
        },
        {
          type: 'Joglo Slot 2',
          name: j2.name,
          menu_id: j2.id,
          portions: G,
          price_per_portion: j2.price_per_portion,
          subtotal: G * j2.price_per_portion
        },
        {
          type: 'Joglo Slot 3',
          name: j3.name,
          menu_id: j3.id,
          portions: G,
          price_per_portion: j3.price_per_portion,
          subtotal: G * j3.price_per_portion
        }
      ],
      total_cost: total,
      explanation: `Konfigurasi tematik santai menyajikan 3 gubokan terfavorit (${j1.name}, ${j2.name}, dan ${j3.name}) tanpa buffet utama, ideal untuk resepsi semi-standing.`
    });
  }

  // 4. Bundling Catalog (fixed capacity checked against invitation quantity U per PRD 3.4)
  if (wantsBundle) {
    bundles.forEach((b) => {
      // PRD 3.4: "Kapasitas bundling dibandingkan dengan jumlah undangan, bukan estimasi kehadiran"
      const isCapacitySufficient = b.max_invitations >= U;

      rawRecommendations.push({
        id: `rec-bundle-${b.id}`,
        config_type: 'bundle',
        title: b.name,
        subtitle: `Paket All-in Tetap (Kapasitas s/d ${b.max_invitations} Undangan)`,
        portions: b.max_invitations,
        is_bundle: true,
        is_capacity_sufficient: isCapacitySufficient,
        components: b.inclusions.map((item, idx) => ({
          type: `Komponen ${idx + 1}`,
          name: item,
          portions: b.max_invitations,
          price_per_portion: 0,
          subtotal: 0
        })),
        total_cost: b.price,
        explanation: isCapacitySufficient
          ? `Paket bundling tetap berkapasitas ${b.max_invitations} undangan mencukupi kebutuhan ${U} undangan Anda dengan paket serba lengkap.`
          : `Paket bundling ini memiliki kuota kapasitas ${b.max_invitations} undangan (kebutuhan Anda: ${U} undangan). Disarankan jika kapasitas tamu disesuaikan.`
      });
    });
  }

  // RULE 7, 8, 9, 10: Budget Separation & Sorting
  const within_budget = [];
  const above_budget = [];

  rawRecommendations.forEach((rec) => {
    const diff = rec.total_cost - B;
    if (rec.total_cost <= B) {
      within_budget.push({
        ...rec,
        budget_status: 'within',
        difference_from_budget: Math.abs(diff),
        explanation: `${rec.explanation} Sesuai budget karena total biaya (Rp${rec.total_cost.toLocaleString('id-ID')}) berada di bawah anggaran Anda (Rp${B.toLocaleString('id-ID')}).`
      });
    } else {
      above_budget.push({
        ...rec,
        budget_status: 'above',
        difference_from_budget: diff,
        explanation: `${rec.explanation} Alternatif di atas budget karena biaya melebihi anggaran sebesar Rp${diff.toLocaleString('id-ID')}.`
      });
    }
  });

  // RULE 9: Sort within-budget by ascending total price
  within_budget.sort((a, b) => a.total_cost - b.total_cost);

  // RULE 10: Sort above-budget by smallest positive budget difference
  above_budget.sort((a, b) => a.difference_from_budget - b.difference_from_budget);

  return {
    success: true,
    event_summary: {
      event_type: eventType,
      invitation_quantity: U,
      estimated_attendees: G,
      budget: B
    },
    recommendations: {
      within_budget,
      above_budget
    },
    message: within_budget.length > 0
      ? `Ditemukan ${within_budget.length} konfigurasi sesuai anggaran Anda dan ${above_budget.length} alternatif pilihan terbaik.`
      : `Belum ditemukan konfigurasi yang sepenuhnya berada di bawah anggaran Rp${B.toLocaleString('id-ID')}. Kami menampilkan alternatif terdekat untuk pertimbangan Anda.`
  };
}
