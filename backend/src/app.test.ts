import { beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.NODE_ENV = 'test';
const { createApp } = await import('./app.js');
const { getStore, resetStoreForTests } = await import('./models/store.js');

describe('NariSafe Bangladesh API', () => {
  const app = createApp();

  beforeEach(() => {
    resetStoreForTests();
  });

  it('GET /api/health returns service status and dbMode', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.service, 'NariSafe Bangladesh API');
    assert.ok(['local', 'postgres'].includes(res.body.dbMode));
  });

  it('GET /api/unknown returns 404 JSON error', async () => {
    const res = await request(app).get('/api/unknown');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });

  it('GET /api/overview returns separated stats, news, network preview, and featured locations', async () => {
    const res = await request(app).get('/api/overview');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.statsPreview.reportedIncidents > 0);
    assert.equal(typeof res.body.data.statsPreview.victimsCount, 'number');
    assert.equal(typeof res.body.data.statsPreview.arrestsCount, 'number');
    assert.equal(typeof res.body.data.statsPreview.pendingCases, 'number');
    assert.equal(typeof res.body.data.statsPreview.convictionsCount, 'number');
    assert.equal(res.body.data.statsPreview.isDemonstration, true);
    assert.ok(res.body.data.featuredLocations.length >= 6);
    assert.ok(res.body.data.networkPreview.length === 4);
  });

  it('GET /api/locations/search filters by division, district, or query', async () => {
    const res = await request(app).get('/api/locations/search?q=Dhanmondi');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.some((loc: { district: string }) => loc.district === 'Dhaka'));
  });

  it('GET /api/categories returns incident categories', async () => {
    const res = await request(app).get('/api/categories');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.length >= 6);
  });

  it('GET /api/map returns verified-only incidents without PII and supports filters', async () => {
    const res = await request(app).get('/api/map');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.ok(res.body.data.locations.length >= 10);
    // inc-demo-003 is pending and must NOT be exposed on public map
    const hasPending = res.body.data.incidents.some((i: { id: string }) => i.id === 'inc-demo-003');
    assert.equal(hasPending, false);
    // Ensure reporter user id is never exposed publicly
    for (const inc of res.body.data.incidents) {
      assert.equal('reportedByUserId' in inc, false);
    }

    const filtered = await request(app).get('/api/map?division=Dhaka&category=sexual-harassment&fromDate=2026-10-01&toDate=2026-10-31');
    assert.equal(filtered.status, 200);
    assert.ok(filtered.body.data.locations.every((l: { division: string }) => l.division === 'Dhaka'));
    assert.ok(filtered.body.data.incidents.every((i: { categorySlug: string }) => i.categorySlug === 'sexual-harassment'));
  });

  it('GET /api/map/locations/:id returns Insufficient Data when telemetry is absent', async () => {
    const res = await request(app).get('/api/map/locations/loc-rng-kotwali');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.concernCategory, 'Insufficient Data');
    assert.equal(res.body.data.networkMeasurements.length, 0);
  });

  it('GET /api/statistics returns separated metrics and supports district/year/category filters', async () => {
    const res = await request(app).get('/api/statistics?district=Dhaka&year=2026');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.hasData, true);
    assert.ok(res.body.data.totals.reportedIncidents > 0);
    assert.ok(res.body.data.records.every((r: { district: string; year: number }) => r.district === 'Dhaka' && r.year === 2026));

    const empty = await request(app).get('/api/statistics?district=Rangpur');
    assert.equal(empty.status, 200);
    assert.equal(empty.body.data.hasData, false);
    assert.equal(empty.body.data.totals.reportedIncidents, 0);
  });

  it('GET /api/statistics rejects invalid month filter', async () => {
    const res = await request(app).get('/api/statistics?month=15');
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('GET /api/news returns monitored articles with verification status and supports filters', async () => {
    const res = await request(app).get('/api/news');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.hasData, true);
    assert.ok(res.body.data.articles.length >= 3);

    const unverified = await request(app).get('/api/news?status=unverified');
    assert.equal(unverified.status, 200);
    assert.ok(unverified.body.data.articles.every((a: { verificationStatus: string }) => a.verificationStatus === 'unverified'));

    const badStatus = await request(app).get('/api/news?status=invalid_status');
    assert.equal(badStatus.status, 400);
  });

  it('POST /api/incidents validates consent, stores pending report, redacts PII, and hides from public map', async () => {
    const noConsent = await request(app).post('/api/incidents').send({
      categorySlug: 'sexual-harassment',
      district: 'Dhaka',
      approximateArea: 'Farmgate Overbridge',
      incidentDate: '2026-11-10',
      description: 'Harassment reported near evening bus stop.',
      consentGiven: false,
    });
    assert.equal(noConsent.status, 400);

    const valid = await request(app).post('/api/incidents').send({
      categorySlug: 'sexual-harassment',
      district: 'Dhaka',
      approximateArea: 'Farmgate Footover Vicinity',
      incidentDate: '2026-11-10',
      timeOfDay: 'evening',
      description: 'Evening verbal harassment near bus stop. Call 01712345678 or test@example.com.',
      consentGiven: true,
    });
    assert.equal(valid.status, 201);
    assert.equal(valid.body.data.verificationStatus, 'pending');

    const submittedId = valid.body.data.id;
    const stored = getStore().incidents.find((i) => i.id === submittedId);
    assert.ok(stored);
    assert.equal(stored.description.includes('01712345678'), false);
    assert.equal(stored.description.includes('test@example.com'), false);
    assert.ok(stored.description.includes('[phone-redacted]'));
    assert.ok(stored.description.includes('[email-redacted]'));

    const publicList = await request(app).get('/api/incidents/public');
    assert.equal(publicList.status, 200);
    assert.equal(
      publicList.body.data.some((i: { id: string }) => i.id === submittedId),
      false
    );
  });

  it('GET /api/network filters by district/operator and POST /api/network/measurements requires consent', async () => {
    const res = await request(app).get('/api/network?district=Dhaka&operator=GP');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.hasData, true);
    assert.ok(res.body.data.measurements.every((m: { district: string; operatorCode: string }) => m.district === 'Dhaka' && m.operatorCode === 'GP'));

    const missingData = await request(app).get('/api/network?district=Rangpur');
    assert.equal(missingData.status, 200);
    assert.equal(missingData.body.data.hasData, false);

    const noConsent = await request(app).post('/api/network/measurements').send({
      operatorCode: 'GP',
      locationId: 'loc-rng-kotwali',
      has4g: true,
      signalStrengthDbm: -80,
      downloadMbps: 18,
      uploadMbps: 6,
      callQualityScore: 4,
      availabilityPct: 92,
      measuredAt: '2026-11-20',
      consentRecorded: false,
    });
    assert.equal(noConsent.status, 400);

    const consented = await request(app).post('/api/network/measurements').send({
      operatorCode: 'GP',
      locationId: 'loc-rng-kotwali',
      has4g: true,
      signalStrengthDbm: -80,
      downloadMbps: 18,
      uploadMbps: 6,
      callQualityScore: 4,
      availabilityPct: 92,
      measuredAt: '2026-11-20',
      consentRecorded: true,
    });
    assert.equal(consented.status, 201);
    assert.equal(consented.body.data.consentRecorded, true);
    assert.equal(consented.body.data.district, 'Rangpur');
  });

  it('GET /api/trends returns transparent rule-based indicators and Insufficient Data for sparse areas', async () => {
    const res = await request(app).get('/api/trends');
    assert.equal(res.status, 200);
    assert.equal(res.body.data.hasData, true);
    const rangpur = res.body.data.indicators.find((i: { district: string }) => i.district === 'Rangpur');
    assert.ok(rangpur);
    assert.equal(rangpur.concernCategory, 'Insufficient Data');
    assert.equal(rangpur.ruleScore, null);
  });

  it('POST /api/routes/compare compares two corridors and never labels any route guaranteed safe', async () => {
    const sameLoc = await request(app).post('/api/routes/compare').send({
      originLocationId: 'loc-dhk-dhanmondi',
      destinationLocationId: 'loc-dhk-dhanmondi',
      transportType: 'walking',
    });
    assert.equal(sameLoc.status, 400);

    const res = await request(app).post('/api/routes/compare').send({
      originLocationId: 'loc-dhk-dhanmondi',
      destinationLocationId: 'loc-dhk-mirpur',
      transportType: 'rickshaw',
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.data.routes.length, 2);
    for (const r of res.body.data.routes) {
      assert.ok(
        [
          'Lower Reported Concern',
          'Moderate Reported Concern',
          'Higher Reported Concern',
          'Insufficient Data',
        ].includes(r.concernCategory)
      );
      assert.ok(r.explanationReasons.length > 0);
    }
  });

  it('GET /api/emergency returns verified national helplines and facilities', async () => {
    const res = await request(app).get('/api/emergency?district=Dhaka');
    assert.equal(res.status, 200);
    assert.ok(res.body.data.nationalHelplines.some((h: { phoneNumber: string }) => h.phoneNumber === '999'));
    assert.ok(res.body.data.nationalHelplines.some((h: { phoneNumber: string }) => h.phoneNumber === '109'));
    assert.ok(res.body.data.facilities.every((f: { district: string }) => f.district === 'Dhaka'));
  });

  it('Auth & Admin RBAC: enforces password hashing, JWT login, 401/403 protection, report verification, and audit logs', async () => {
    // Unauthenticated admin request -> 401
    const unauth = await request(app).get('/api/admin/overview');
    assert.equal(unauth.status, 401);

    // Register a new user -> always assigned role 'user'
    const reg = await request(app).post('/api/auth/register').send({
      fullName: 'Test Citizen',
      email: 'citizen@example.org',
      password: 'StrongPassword#123',
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.data.user.role, 'user');
    const userToken = reg.body.data.token as string;

    // Standard user hitting admin route -> 403
    const forbidden = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${userToken}`);
    assert.equal(forbidden.status, 403);

    // Login as seeded admin
    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@narisafe.demo',
      password: 'NariAdmin#2026',
    });
    assert.equal(adminLogin.status, 200);
    const adminToken = adminLogin.body.data.token as string;

    // Verify pending incident inc-demo-003 -> makes it visible on public map
    const verifyRes = await request(app)
      .patch('/api/admin/incidents/inc-demo-003/verify')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'verified', reviewNotes: 'Verified in test' });
    assert.equal(verifyRes.status, 200);
    assert.equal(verifyRes.body.data.verificationStatus, 'verified');

    const mapAfter = await request(app).get('/api/map');
    assert.ok(mapAfter.body.data.incidents.some((i: { id: string }) => i.id === 'inc-demo-003'));

    // Check audit logs recorded verification
    const logsRes = await request(app)
      .get('/api/admin/audit-logs')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(logsRes.status, 200);
    assert.ok(
      logsRes.body.data.auditLogs.some(
        (l: { action: string; targetId: string }) =>
          l.action === 'INCIDENT_VERIFICATION_UPDATED' && l.targetId === 'inc-demo-003'
      )
    );
  });

  it('Admin duplicate detection, news linking, user role guard, and invalid JWT handling', async () => {
    // Invalid JWT rejected with 401
    const badToken = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badToken.status, 401);

    // Submit two similar reports in same district/category/date window -> triggers duplicate hint
    const r1 = await request(app).post('/api/incidents').send({
      categorySlug: 'assault',
      district: 'Sylhet',
      approximateArea: 'Bandar Bazar Crossing',
      incidentDate: '2026-11-15',
      description: 'Reported physical intimidation near evening market crossing.',
      consentGiven: true,
    });
    const r2 = await request(app).post('/api/incidents').send({
      categorySlug: 'assault',
      district: 'Sylhet',
      approximateArea: 'Bandar Bazar Main Road',
      incidentDate: '2026-11-16',
      description: 'Second report of physical intimidation near Bandar Bazar road.',
      consentGiven: true,
    });
    assert.equal(r1.status, 201);
    assert.equal(r2.status, 201);

    const adminLogin = await request(app).post('/api/auth/login').send({
      email: 'admin@narisafe.demo',
      password: 'NariAdmin#2026',
    });
    const adminToken = adminLogin.body.data.token as string;

    const adminIncidents = await request(app)
      .get('/api/admin/incidents')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminIncidents.status, 200);
    const secondReport = adminIncidents.body.data.find((i: { id: string }) => i.id === r2.body.data.id);
    assert.ok(secondReport.potentialDuplicates.some((d: { id: string }) => d.id === r1.body.data.id));

    // Mark r2 as duplicate of r1
    const markDup = await request(app)
      .patch(`/api/admin/incidents/${r2.body.data.id}/verify`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'duplicate', duplicateOfId: r1.body.data.id });
    assert.equal(markDup.status, 200);
    assert.equal(markDup.body.data.verificationStatus, 'duplicate');
    assert.equal(markDup.body.data.duplicateOfId, r1.body.data.id);

    // Admin adds unverified news & links to verified incident
    const newsRes = await request(app)
      .post('/api/admin/news')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        headline: 'Evening Transit Patrols Expanded Around Major Dhaka Bus Interchanges',
        sourceName: 'Dhaka Civic News',
        publishedAt: '2026-11-14',
        reportedLocation: 'Mirpur 10',
        district: 'Dhaka',
        categorySlug: 'sexual-harassment',
        articleUrl: 'https://example.org/news-test',
        summary: 'Test news candidate added by admin.',
      });
    assert.equal(newsRes.status, 201);
    assert.equal(newsRes.body.data.verificationStatus, 'unverified');

    const linkNews = await request(app)
      .patch(`/api/admin/news/${newsRes.body.data.id}/review`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ verificationStatus: 'linked_to_incident', linkIncidentId: 'inc-demo-001' });
    assert.equal(linkNews.status, 200);
    assert.equal(linkNews.body.data.verificationStatus, 'linked_to_incident');

    // Admin cannot demote themselves -> 400
    const selfDemote = await request(app)
      .patch('/api/admin/users/usr-admin-001/role')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'user' });
    assert.equal(selfDemote.status, 400);

    // Admin can promote demo user -> 200
    const promoteUser = await request(app)
      .patch('/api/admin/users/usr-demo-001/role')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'admin' });
    assert.equal(promoteUser.status, 200);
    assert.equal(promoteUser.body.data.role, 'admin');
  });

  it('Companion Wrapper & SOS Check-In: aggregates location details, adapts safety message, and logs consented check-in', async () => {
    const summaryRes = await request(app).get(
      '/api/companion/summary?lat=23.807&lng=90.369&userStatus=might_be_in_danger'
    );
    assert.equal(summaryRes.status, 200);
    assert.equal(summaryRes.body.data.matchedLocation.district, 'Dhaka');
    assert.ok(summaryRes.body.data.safetyMessage.headline.length > 0);
    assert.ok(summaryRes.body.data.sosMessageTemplate.includes('999'));
    assert.ok(summaryRes.body.data.nearestEmergency.length > 0);

    // Distant coordinates (> 25km from any mapped location) -> Insufficient Data
    const farRes = await request(app).get('/api/companion/summary?lat=21.4272&lng=92.0058');
    assert.equal(farRes.status, 200);
    assert.equal(farRes.body.data.safetyTrend.concernCategory, 'Insufficient Data');

    const badCheckIn = await request(app).post('/api/companion/checkin').send({
      status: 'in_danger',
      latitude: 23.807,
      longitude: 90.369,
      consentGiven: false,
    });
    assert.equal(badCheckIn.status, 400);

    const goodCheckIn = await request(app).post('/api/companion/checkin').send({
      status: 'might_be_in_danger',
      latitude: 23.807,
      longitude: 90.369,
      note: 'Poorly lit bus stop.',
      consentGiven: true,
    });
    assert.equal(goodCheckIn.status, 201);
    assert.equal(goodCheckIn.body.data.dispatchStatus, 'logged_in_narisafe_only');
  });

  it('Handles X-Forwarded-For proxy headers cleanly without express-rate-limit 500 error', async () => {
    const res = await request(app)
      .get('/api/overview')
      .set('X-Forwarded-For', '203.0.113.45');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
  });
});
