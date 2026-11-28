import crypto from 'node:crypto';
import { getStore } from '../models/store.js';
import { NewsArticleRecord, NewsVerificationStatus } from '../models/types.js';

export interface NewsFilterParams {
  q?: string;
  district?: string;
  category?: string;
  status?: NewsVerificationStatus;
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'in', 'on', 'at', 'of', 'for', 'and', 'to', 'near', 'demo', 'report',
]);

function tokenizeHeadline(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((t) => t.length > 2 && !STOP_WORDS.has(t))
  );
}

export function computeHeadlineSimilarity(a: string, b: string): number {
  const tokensA = tokenizeHeadline(a);
  const tokensB = tokenizeHeadline(b);
  if (tokensA.size === 0 || tokensB.size === 0) return 0;

  let intersection = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) intersection++;
  }
  const union = tokensA.size + tokensB.size - intersection;
  return union === 0 ? 0 : Number((intersection / union).toFixed(2));
}

export function buildDuplicateHash(district: string, publishedAt: string, headline: string): string {
  const tokens = Array.from(tokenizeHeadline(headline)).sort().slice(0, 5).join('-');
  const raw = `${district.toLowerCase()}|${publishedAt.slice(0, 7)}|${tokens}`;
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

export function findDuplicateNewsCandidates(
  candidate: Pick<NewsArticleRecord, 'id' | 'headline' | 'district' | 'publishedAt' | 'duplicateGroupHash'>,
  pool: NewsArticleRecord[]
) {
  return pool
    .filter((other) => other.id !== candidate.id)
    .map((other) => {
      const sameHash = other.duplicateGroupHash === candidate.duplicateGroupHash;
      const sameDistrict = other.district.toLowerCase() === candidate.district.toLowerCase();
      const similarity = computeHeadlineSimilarity(candidate.headline, other.headline);
      const isPotentialDuplicate = sameHash || (sameDistrict && similarity >= 0.4);
      return { other, isPotentialDuplicate, similarity };
    })
    .filter((entry) => entry.isPotentialDuplicate)
    .map((entry) => ({
      id: entry.other.id,
      headline: entry.other.headline,
      sourceName: entry.other.sourceName,
      publishedAt: entry.other.publishedAt,
      similarity: entry.similarity,
    }));
}

export function listNewsArticles(filters: NewsFilterParams) {
  const store = getStore();
  const q = filters.q?.trim().toLowerCase() ?? '';
  const district = filters.district?.trim().toLowerCase() ?? '';
  const category = filters.category?.trim().toLowerCase() ?? '';
  const status = filters.status;

  const linksByNews = new Map<string, string[]>();
  for (const link of store.newsIncidentLinks) {
    const arr = linksByNews.get(link.newsArticleId) ?? [];
    arr.push(link.incidentId);
    linksByNews.set(link.newsArticleId, arr);
  }

  const filtered = store.newsArticles
    .filter((item) => {
      if (district && item.district.toLowerCase() !== district) return false;
      if (status && item.verificationStatus !== status) return false;
      if (category) {
        const catObj = store.categories.find(
          (c) => c.slug.toLowerCase() === category || c.id.toLowerCase() === category
        );
        if (!catObj || item.categoryId !== catObj.id) return false;
      }
      if (!q) return true;
      return (
        item.headline.toLowerCase().includes(q) ||
        item.reportedLocation.toLowerCase().includes(q) ||
        item.sourceName.toLowerCase().includes(q) ||
        item.district.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map((item) => ({
      ...item,
      linkedIncidentIds: linksByNews.get(item.id) ?? [],
      possibleDuplicates: findDuplicateNewsCandidates(item, store.newsArticles),
    }));

  const districts = Array.from(new Set(store.locations.map((l) => l.district))).sort();

  return {
    hasData: filtered.length > 0,
    articles: filtered,
    filterOptions: {
      districts,
      categories: store.categories,
      statuses: ['unverified', 'reviewed', 'linked_to_incident', 'dismissed'] as NewsVerificationStatus[],
    },
    meta: {
      isDemonstration: true,
      dataSource: 'Monitored News Signal Feed (Demonstration Dataset)',
      policyNote:
        'News reports never automatically become verified crime records. Admin review and duplicate detection are required.',
      lastUpdated: '2026-11-20',
    },
  };
}
