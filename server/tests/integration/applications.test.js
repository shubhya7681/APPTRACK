import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { Application } from '../../src/models/Application.js';
import { startTestDB, clearTestDB, stopTestDB } from './setup.js';

const app = createApp();
let token;
let otherToken;

const auth = (t = token) => ({ Authorization: `Bearer ${t}` });

async function registerUser(email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email, password: 'secret123' });
  return res.body.token;
}

async function createApp_(data, t = token) {
  const res = await request(app).post('/api/applications').set(auth(t)).send(data).expect(201);
  return res.body.application;
}

beforeAll(startTestDB);
afterAll(stopTestDB);
beforeEach(async () => {
  await clearTestDB();
  token = await registerUser('me@example.com');
  otherToken = await registerUser('other@example.com');
});

describe('creating applications', () => {
  it('saves an application with defaults and an initial status history entry', async () => {
    const created = await createApp_({ company: 'Frigga Cloud', role: 'SDE Intern' });

    expect(created).toMatchObject({ company: 'Frigga Cloud', role: 'SDE Intern', status: 'applied', jobType: 'internship' });
    expect(created.statusHistory).toHaveLength(1);
    expect(created.appliedDate).toBeTruthy(); // defaulted because status is past wishlist

    const inDb = await Application.findById(created.id);
    expect(inDb.company).toBe('Frigga Cloud');
  });

  it('does not set an applied date for wishlist items', async () => {
    const created = await createApp_({ company: 'Kite', role: 'SDE', status: 'wishlist' });
    expect(created.appliedDate).toBeUndefined();
  });

  it('rejects missing fields, bad enums, bad URLs, bad dates and unknown fields', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set(auth())
      .send({ role: '', status: 'hired', jobUrl: 'ftp://x.com', deadline: 'not-a-date', salary: 5 })
      .expect(400);
    const fields = res.body.error.details.map((d) => d.field);
    expect(fields).toEqual(expect.arrayContaining(['company', 'role', 'status', 'jobUrl', 'deadline']));
    expect(await Application.countDocuments()).toBe(0);
  });

  it('requires authentication', async () => {
    await request(app).post('/api/applications').send({ company: 'X', role: 'Y' }).expect(401);
  });
});

describe('listing applications', () => {
  beforeEach(async () => {
    await createApp_({ company: 'Alpha', role: 'Backend Intern', status: 'applied' });
    await createApp_({ company: 'Beta', role: 'Frontend Intern', status: 'interview' });
    await createApp_({ company: 'Gamma', role: 'Data Intern', status: 'interview', jobType: 'full-time' });
    await createApp_({ company: 'Other user co', role: 'Hidden', status: 'applied' }, otherToken);
  });

  it("returns only the current user's applications", async () => {
    const res = await request(app).get('/api/applications').set(auth()).expect(200);
    expect(res.body.items).toHaveLength(3);
    expect(res.body.items.map((a) => a.company)).not.toContain('Other user co');
    expect(res.body.pagination).toMatchObject({ page: 1, total: 3, totalPages: 1 });
  });

  it('filters by status and job type', async () => {
    const byStatus = await request(app).get('/api/applications?status=interview').set(auth()).expect(200);
    expect(byStatus.body.items.map((a) => a.company).sort()).toEqual(['Beta', 'Gamma']);

    const both = await request(app).get('/api/applications?status=interview&jobType=full-time').set(auth());
    expect(both.body.items.map((a) => a.company)).toEqual(['Gamma']);
  });

  it('searches company and role case-insensitively, treating regex characters literally', async () => {
    const res = await request(app).get('/api/applications?search=frontend').set(auth()).expect(200);
    expect(res.body.items.map((a) => a.company)).toEqual(['Beta']);

    const regexy = await request(app).get('/api/applications?search=.*').set(auth()).expect(200);
    expect(regexy.body.items).toHaveLength(0);
  });

  it('sorts and paginates', async () => {
    const page1 = await request(app).get('/api/applications?sortBy=company&order=asc&limit=2&page=1').set(auth());
    const page2 = await request(app).get('/api/applications?sortBy=company&order=asc&limit=2&page=2').set(auth());
    expect(page1.body.items.map((a) => a.company)).toEqual(['Alpha', 'Beta']);
    expect(page2.body.items.map((a) => a.company)).toEqual(['Gamma']);
    expect(page1.body.pagination.totalPages).toBe(2);
  });

  it('returns an empty items array and the correct total for a page beyond the last', async () => {
    const res = await request(app).get('/api/applications?page=5').set(auth()).expect(200);
    expect(res.body.items).toEqual([]);
    expect(res.body.pagination).toMatchObject({ page: 5, total: 3, totalPages: 1 });
  });

  it('rejects invalid query parameters', async () => {
    await request(app).get('/api/applications?limit=500').set(auth()).expect(400);
    await request(app).get('/api/applications?sortBy=password').set(auth()).expect(400);
  });
});

describe('reading, updating and deleting', () => {
  it('gets one application by id', async () => {
    const created = await createApp_({ company: 'Alpha', role: 'Intern' });
    const res = await request(app).get(`/api/applications/${created.id}`).set(auth()).expect(200);
    expect(res.body.application.company).toBe('Alpha');
  });

  it("returns 404 for another user's application and 400 for a malformed id", async () => {
    const theirs = await createApp_({ company: 'Theirs', role: 'Intern' }, otherToken);
    await request(app).get(`/api/applications/${theirs.id}`).set(auth()).expect(404);
    await request(app).patch(`/api/applications/${theirs.id}`).set(auth()).send({ notes: 'x' }).expect(404);
    await request(app).delete(`/api/applications/${theirs.id}`).set(auth()).expect(404);
    await request(app).get('/api/applications/123').set(auth()).expect(400);
  });

  it('updates fields and clears a date with an empty string', async () => {
    const created = await createApp_({ company: 'Alpha', role: 'Intern', deadline: '2030-01-15' });
    const res = await request(app)
      .patch(`/api/applications/${created.id}`)
      .set(auth())
      .send({ notes: 'Referred by senior', deadline: '' })
      .expect(200);
    expect(res.body.application.notes).toBe('Referred by senior');
    expect(res.body.application.deadline).toBeNull();
  });

  it('rejects an empty update', async () => {
    const created = await createApp_({ company: 'Alpha', role: 'Intern' });
    await request(app).patch(`/api/applications/${created.id}`).set(auth()).send({}).expect(400);
  });

  it("returns 404 when changing another user's application status and leaves it unchanged", async () => {
    const theirs = await createApp_({ company: 'Theirs', role: 'Intern', status: 'applied' }, otherToken);
    await request(app)
      .patch(`/api/applications/${theirs.id}/status`)
      .set(auth())
      .send({ status: 'interview' })
      .expect(404);
    const inDb = await Application.findById(theirs.id);
    expect(inDb.status).toBe('applied');
  });

  it('records status changes in the history, ignoring no-op changes', async () => {
    const created = await createApp_({ company: 'Alpha', role: 'Intern', status: 'applied' });
    await request(app).patch(`/api/applications/${created.id}/status`).set(auth()).send({ status: 'oa' }).expect(200);
    await request(app).patch(`/api/applications/${created.id}/status`).set(auth()).send({ status: 'oa' }).expect(200);
    const res = await request(app)
      .patch(`/api/applications/${created.id}/status`)
      .set(auth())
      .send({ status: 'interview' })
      .expect(200);
    expect(res.body.application.statusHistory.map((h) => h.status)).toEqual(['applied', 'oa', 'interview']);
  });

  it('deletes an application', async () => {
    const created = await createApp_({ company: 'Alpha', role: 'Intern' });
    await request(app).delete(`/api/applications/${created.id}`).set(auth()).expect(204);
    expect(await Application.findById(created.id)).toBeNull();
    await request(app).delete(`/api/applications/${created.id}`).set(auth()).expect(404);
  });
});

describe('GET /api/applications/stats', () => {
  it('counts by status, computes response rate and lists upcoming deadlines', async () => {
    const soon = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString();
    const far = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await createApp_({ company: 'A', role: 'r', status: 'wishlist', deadline: soon });
    await createApp_({ company: 'B', role: 'r', status: 'applied', deadline: far });
    await createApp_({ company: 'C', role: 'r', status: 'interview' });
    await createApp_({ company: 'D', role: 'r', status: 'rejected', deadline: soon });
    await createApp_({ company: 'E', role: 'r', status: 'offer' }, otherToken);

    const res = await request(app).get('/api/applications/stats').set(auth()).expect(200);
    expect(res.body.total).toBe(4);
    expect(res.body.active).toBe(3);
    expect(res.body.byStatus).toMatchObject({ wishlist: 1, applied: 1, interview: 1, rejected: 1, offer: 0 });
    // 3 submitted (not wishlist), 2 got a response (interview, rejected) -> 67%
    expect(res.body.responseRate).toBe(67);
    // Only A: B's deadline is too far away, D is closed.
    expect(res.body.upcomingDeadlines.map((a) => a.company)).toEqual(['A']);
  });

  it('handles a user with no applications', async () => {
    const res = await request(app).get('/api/applications/stats').set(auth()).expect(200);
    expect(res.body).toMatchObject({ total: 0, responseRate: 0, upcomingDeadlines: [] });
  });
});
