import crypto from 'node:crypto';
import { getStore, saveStore } from '../models/store.js';
import { buildDuplicateHash, findDuplicateNewsCandidates } from './newsService.js';
import { findPossibleIncidentDuplicates } from './incidentService.js';

export function getAdminDashboardOverview() {
  const store = getStore();
  return {
    counts: {
      pendingIncidents: store.incidents.filter((i) => i.verificationStatus === 'pending').length,
      verifiedIncidents: store.incidents.filter((i) => i.verificationStatus === 'verified').length,
      unverifiedNews: store.newsArticles.filter((n) => n.verificationStatus === 'unverified').length,
      totalNews: store.newsArticles.length,
      totalStatisticsRows: store.crimeStatistics.length,
      totalNetworkSamples: store.networkMeasurements.length,
      totalLocations: store.locations.length,
      totalUsers: store.users.length,
      totalAuditLogs: store.auditLogs.length,
    },
  };
}

export function listAllIncidentsForAdmin() {
  const store = getStore();
  return [...store.incidents]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((inc) => ({
      ...inc,
      potentialDuplicates: findPossibleIncidentDuplicates(inc, store.incidents),
    }));
}

export function verifyIncidentAsAdmin(
  incidentId: string,
  adminUserId: string,
  input: { status: 'verified' | 'rejected' | 'duplicate'; duplicateOfId?: string | null; reviewNotes?: string }
) {
  const store = getStore();
  const incident = store.incidents.find((i) => i.id === incidentId);
  if (!incident) return { error: 'Incident report not found.' as const, status: 404 as const };

  const previousStatus = incident.verificationStatus;
  const now = new Date().toISOString();

  incident.verificationStatus = input.status;
  if (input.status === 'verified') {
    incident.recordOrigin = 'admin_verified';
    incident.dataSource = incident.isDemonstration
      ? 'Demonstration Community Report (Admin Reviewed)'
      : 'Community Submission (Administrator Verified)';
  } else if (input.status === 'duplicate') {
    incident.duplicateOfId = input.duplicateOfId ?? null;
  }
  incident.updatedAt = now;

  store.verificationLogs.unshift({
    id: `vlog-${crypto.randomUUID().slice(0, 8)}`,
    entityType: 'incident',
    entityId: incident.id,
    previousStatus,
    newStatus: input.status,
    reviewedByUserId: adminUserId,
    reviewNotes: input.reviewNotes ?? '',
    createdAt: now,
  });

  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: adminUserId,
    actorRole: 'admin',
    action: 'INCIDENT_VERIFICATION_UPDATED',
    targetType: 'incident',
    targetId: incident.id,
    metadata: { previousStatus, newStatus: input.status, duplicateOfId: incident.duplicateOfId },
    createdAt: now,
  });

  saveStore();
  return { incident };
}

export function listAllNewsForAdmin() {
  const store = getStore();
  return [...store.newsArticles]
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .map((n) => ({
      ...n,
      possibleDuplicates: findDuplicateNewsCandidates(n, store.newsArticles),
    }));
}

export function createNewsCandidateAsAdmin(
  adminUserId: string,
  input: {
    headline: string;
    sourceName: string;
    publishedAt: string;
    reportedLocation: string;
    district: string;
    categorySlug: string;
    articleUrl: string;
    summary: string;
    isDemonstration: boolean;
  }
) {
  const store = getStore();
  const category = store.categories.find(
    (c) => c.slug === input.categorySlug || c.id === input.categorySlug
  );
  if (!category) return { error: 'Category not found.' as const, status: 400 as const };

  const location = store.locations.find(
    (l) => l.district.toLowerCase() === input.district.toLowerCase()
  );
  const now = new Date().toISOString();

  const article = {
    id: `news-${crypto.randomUUID().slice(0, 8)}`,
    headline: input.headline,
    sourceName: input.sourceName,
    publishedAt: input.publishedAt,
    reportedLocation: input.reportedLocation,
    district: input.district,
    locationId: location?.id ?? null,
    categoryId: category.id,
    categoryName: category.name,
    articleUrl: input.articleUrl,
    summary: input.summary,
    verificationStatus: 'unverified' as const, // Never auto-verified
    duplicateGroupHash: buildDuplicateHash(input.district, input.publishedAt, input.headline),
    isDemonstration: input.isDemonstration,
    createdAt: now,
    updatedAt: now,
  };

  store.newsArticles.unshift(article);
  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: adminUserId,
    actorRole: 'admin',
    action: 'NEWS_ARTICLE_ADDED',
    targetType: 'news_article',
    targetId: article.id,
    metadata: { district: article.district, verificationStatus: 'unverified' },
    createdAt: now,
  });

  saveStore();
  return { article };
}

export function reviewNewsAsAdmin(
  newsId: string,
  adminUserId: string,
  input: {
    verificationStatus: 'reviewed' | 'linked_to_incident' | 'dismissed';
    linkIncidentId?: string | null;
    reviewNotes?: string;
  }
) {
  const store = getStore();
  const article = store.newsArticles.find((n) => n.id === newsId);
  if (!article) return { error: 'News article not found.' as const, status: 404 as const };

  const previousStatus = article.verificationStatus;
  const now = new Date().toISOString();

  if (input.verificationStatus === 'linked_to_incident' && input.linkIncidentId) {
    const incidentExists = store.incidents.some((i) => i.id === input.linkIncidentId);
    if (!incidentExists) {
      return { error: 'Target incident ID for linking was not found.' as const, status: 400 as const };
    }
    const alreadyLinked = store.newsIncidentLinks.some(
      (l) => l.newsArticleId === article.id && l.incidentId === input.linkIncidentId
    );
    if (!alreadyLinked) {
      store.newsIncidentLinks.push({
        id: `link-${crypto.randomUUID().slice(0, 8)}`,
        newsArticleId: article.id,
        incidentId: input.linkIncidentId,
        linkedByUserId: adminUserId,
        linkReason: input.reviewNotes || 'Linked during admin news review',
        createdAt: now,
      });
    }
  }

  article.verificationStatus = input.verificationStatus;
  article.updatedAt = now;

  store.verificationLogs.unshift({
    id: `vlog-${crypto.randomUUID().slice(0, 8)}`,
    entityType: 'news_article',
    entityId: article.id,
    previousStatus,
    newStatus: input.verificationStatus,
    reviewedByUserId: adminUserId,
    reviewNotes: input.reviewNotes ?? '',
    createdAt: now,
  });

  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: adminUserId,
    actorRole: 'admin',
    action: 'NEWS_REVIEW_UPDATED',
    targetType: 'news_article',
    targetId: article.id,
    metadata: { previousStatus, newStatus: input.verificationStatus },
    createdAt: now,
  });

  saveStore();
  return { article };
}

export function createCrimeStatAsAdmin(
  adminUserId: string,
  input: {
    district: string;
    categorySlug: string;
    year: number;
    month: number;
    reportedIncidents: number;
    victimsCount: number;
    arrestsCount: number;
    pendingCases: number;
    convictionsCount: number;
    dataSource: string;
    sourcePublishedAt: string;
    geographicCoverage: string;
    isDemonstration: boolean;
  }
) {
  const store = getStore();
  const category = store.categories.find(
    (c) => c.slug === input.categorySlug || c.id === input.categorySlug
  );
  if (!category) return { error: 'Incident category not found.' as const, status: 400 as const };

  const now = new Date().toISOString();
  const row = {
    id: `stat-${crypto.randomUUID().slice(0, 8)}`,
    locationId: null,
    district: input.district,
    categoryId: category.id,
    categorySlug: category.slug,
    categoryName: category.name,
    year: input.year,
    month: input.month,
    reportedIncidents: input.reportedIncidents,
    victimsCount: input.victimsCount,
    arrestsCount: input.arrestsCount,
    pendingCases: input.pendingCases,
    convictionsCount: input.convictionsCount,
    dataSource: input.dataSource,
    sourcePublishedAt: input.sourcePublishedAt,
    geographicCoverage: input.geographicCoverage,
    isDemonstration: input.isDemonstration,
    createdAt: now,
    updatedAt: now,
  };

  store.crimeStatistics.unshift(row);
  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: adminUserId,
    actorRole: 'admin',
    action: 'CRIME_STATISTIC_ADDED',
    targetType: 'crime_statistic',
    targetId: row.id,
    metadata: { district: row.district, year: row.year, month: row.month },
    createdAt: now,
  });

  saveStore();
  return { stat: row };
}

export function deleteNetworkMeasurementAsAdmin(measurementId: string, adminUserId: string) {
  const store = getStore();
  const idx = store.networkMeasurements.findIndex((m) => m.id === measurementId);
  if (idx === -1) return { error: 'Network measurement not found.' as const, status: 404 as const };

  const [removed] = store.networkMeasurements.splice(idx, 1);
  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: adminUserId,
    actorRole: 'admin',
    action: 'NETWORK_MEASUREMENT_REMOVED',
    targetType: 'network_measurement',
    targetId: removed.id,
    metadata: { district: removed.district, operatorCode: removed.operatorCode },
    createdAt: new Date().toISOString(),
  });
  saveStore();
  return { deletedId: removed.id };
}

export function createLocationAsAdmin(
  adminUserId: string,
  input: {
    division: string;
    district: string;
    upazila: string;
    areaName: string;
    latitude: number;
    longitude: number;
    populationDensity: 'urban' | 'semi-urban' | 'rural';
    dataSource: string;
  }
) {
  const store = getStore();
  const now = new Date().toISOString();
  const loc = {
    id: `loc-${crypto.randomUUID().slice(0, 8)}`,
    ...input,
    createdAt: now,
    updatedAt: now,
  };

  store.locations.push(loc);
  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: adminUserId,
    actorRole: 'admin',
    action: 'LOCATION_ADDED',
    targetType: 'location',
    targetId: loc.id,
    metadata: { areaName: loc.areaName, district: loc.district },
    createdAt: now,
  });
  saveStore();
  return { location: loc };
}

export function listUsersForAdmin() {
  return getStore().users.map((u) => ({
    id: u.id,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    isActive: u.isActive,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  }));
}

export function updateUserRoleAsAdmin(
  targetUserId: string,
  actorAdminId: string,
  input: { role: 'user' | 'admin'; isActive?: boolean }
) {
  const store = getStore();
  if (targetUserId === actorAdminId && (input.role !== 'admin' || input.isActive === false)) {
    return {
      error: 'Administrators cannot demote or deactivate their own active account.' as const,
      status: 400 as const,
    };
  }

  const user = store.users.find((u) => u.id === targetUserId);
  if (!user) return { error: 'User not found.' as const, status: 404 as const };

  const previousRole = user.role;
  user.role = input.role;
  if (input.isActive !== undefined) {
    user.isActive = input.isActive;
  }
  user.updatedAt = new Date().toISOString();

  store.auditLogs.unshift({
    id: `audit-${crypto.randomUUID().slice(0, 8)}`,
    actorUserId: actorAdminId,
    actorRole: 'admin',
    action: 'USER_ROLE_UPDATED',
    targetType: 'user',
    targetId: user.id,
    metadata: { previousRole, newRole: user.role, isActive: user.isActive },
    createdAt: user.updatedAt,
  });

  saveStore();
  return {
    user: {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      updatedAt: user.updatedAt,
    },
  };
}

export function listAuditAndVerificationLogs() {
  const store = getStore();
  return {
    auditLogs: store.auditLogs.slice(0, 100),
    verificationLogs: store.verificationLogs.slice(0, 100),
  };
}
