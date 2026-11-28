import { getStore } from '../models/store.js';

export interface StatisticsFilterParams {
  district?: string;
  category?: string;
  year?: number;
  month?: number;
}

const MONTH_NAMES = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export function getCrimeStatistics(filters: StatisticsFilterParams) {
  const store = getStore();
  const districtFilter = filters.district?.trim().toLowerCase() ?? '';
  const categoryFilter = filters.category?.trim().toLowerCase() ?? '';

  const filtered = store.crimeStatistics.filter((row) => {
    if (districtFilter && row.district.toLowerCase() !== districtFilter) return false;
    if (
      categoryFilter &&
      row.categorySlug.toLowerCase() !== categoryFilter &&
      row.categoryId.toLowerCase() !== categoryFilter
    ) {
      return false;
    }
    if (filters.year !== undefined && row.year !== filters.year) return false;
    if (filters.month !== undefined && row.month !== filters.month) return false;
    return true;
  });

  const totals = filtered.reduce(
    (acc, row) => {
      acc.reportedIncidents += row.reportedIncidents;
      acc.victimsCount += row.victimsCount;
      acc.arrestsCount += row.arrestsCount;
      acc.pendingCases += row.pendingCases;
      acc.convictionsCount += row.convictionsCount;
      return acc;
    },
    {
      reportedIncidents: 0,
      victimsCount: 0,
      arrestsCount: 0,
      pendingCases: 0,
      convictionsCount: 0,
    }
  );

  // Category-wise summary (always lists all 6 core categories cleanly)
  const categoryMap = new Map<
    string,
    {
      categorySlug: string;
      categoryName: string;
      reportedIncidents: number;
      victimsCount: number;
      arrestsCount: number;
      pendingCases: number;
      convictionsCount: number;
    }
  >();

  for (const cat of store.categories) {
    categoryMap.set(cat.slug, {
      categorySlug: cat.slug,
      categoryName: cat.name,
      reportedIncidents: 0,
      victimsCount: 0,
      arrestsCount: 0,
      pendingCases: 0,
      convictionsCount: 0,
    });
  }

  for (const row of filtered) {
    const entry = categoryMap.get(row.categorySlug);
    if (entry) {
      entry.reportedIncidents += row.reportedIncidents;
      entry.victimsCount += row.victimsCount;
      entry.arrestsCount += row.arrestsCount;
      entry.pendingCases += row.pendingCases;
      entry.convictionsCount += row.convictionsCount;
    }
  }

  // District comparison
  const districtMap = new Map<
    string,
    {
      district: string;
      reportedIncidents: number;
      victimsCount: number;
      arrestsCount: number;
      pendingCases: number;
      convictionsCount: number;
    }
  >();

  for (const row of filtered) {
    const existing = districtMap.get(row.district) ?? {
      district: row.district,
      reportedIncidents: 0,
      victimsCount: 0,
      arrestsCount: 0,
      pendingCases: 0,
      convictionsCount: 0,
    };
    existing.reportedIncidents += row.reportedIncidents;
    existing.victimsCount += row.victimsCount;
    existing.arrestsCount += row.arrestsCount;
    existing.pendingCases += row.pendingCases;
    existing.convictionsCount += row.convictionsCount;
    districtMap.set(row.district, existing);
  }

  // Monthly trend
  const monthlyMap = new Map<
    string,
    {
      period: string;
      label: string;
      reportedIncidents: number;
      victimsCount: number;
      arrestsCount: number;
      pendingCases: number;
      convictionsCount: number;
    }
  >();

  for (const row of filtered) {
    const paddedMonth = String(row.month).padStart(2, '0');
    const period = `${row.year}-${paddedMonth}`;
    const label = `${MONTH_NAMES[row.month - 1] ?? paddedMonth} ${row.year}`;
    const existing = monthlyMap.get(period) ?? {
      period,
      label,
      reportedIncidents: 0,
      victimsCount: 0,
      arrestsCount: 0,
      pendingCases: 0,
      convictionsCount: 0,
    };
    existing.reportedIncidents += row.reportedIncidents;
    existing.victimsCount += row.victimsCount;
    existing.arrestsCount += row.arrestsCount;
    existing.pendingCases += row.pendingCases;
    existing.convictionsCount += row.convictionsCount;
    monthlyMap.set(period, existing);
  }

  // Yearly trend
  const yearlyMap = new Map<
    number,
    {
      year: number;
      reportedIncidents: number;
      victimsCount: number;
      arrestsCount: number;
      pendingCases: number;
      convictionsCount: number;
    }
  >();

  for (const row of filtered) {
    const existing = yearlyMap.get(row.year) ?? {
      year: row.year,
      reportedIncidents: 0,
      victimsCount: 0,
      arrestsCount: 0,
      pendingCases: 0,
      convictionsCount: 0,
    };
    existing.reportedIncidents += row.reportedIncidents;
    existing.victimsCount += row.victimsCount;
    existing.arrestsCount += row.arrestsCount;
    existing.pendingCases += row.pendingCases;
    existing.convictionsCount += row.convictionsCount;
    yearlyMap.set(row.year, existing);
  }

  const allDistricts = Array.from(new Set(store.locations.map((l) => l.district))).sort();
  const availableYears = Array.from(new Set(store.crimeStatistics.map((s) => s.year))).sort(
    (a, b) => b - a
  );

  return {
    hasData: filtered.length > 0,
    totals,
    categoryBreakdown: Array.from(categoryMap.values()),
    districtComparison: Array.from(districtMap.values()).sort(
      (a, b) => b.reportedIncidents - a.reportedIncidents
    ),
    monthlyTrends: Array.from(monthlyMap.values()).sort((a, b) => a.period.localeCompare(b.period)),
    yearlyTrends: Array.from(yearlyMap.values()).sort((a, b) => a.year - b.year),
    records: [...filtered].sort(
      (a, b) => b.year - a.year || b.month - a.month || a.district.localeCompare(b.district)
    ),
    filterOptions: {
      districts: allDistricts,
      years: availableYears,
      months: MONTH_NAMES.map((name, idx) => ({ value: idx + 1, label: name })),
      categories: store.categories,
    },
    meta: {
      isDemonstration: true,
      dataSource: 'Demonstration Dataset (Strictly Separated Official-Schema Metrics)',
      lastUpdated: '2026-11-20',
      note: 'Reported incidents, victims, arrests, pending cases, and convictions represent distinct legal/statistical stages and are never combined.',
    },
  };
}
