// HTTP-level tests that need no database: the auth lookup and the service layer are mocked.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';

vi.mock('../../src/services/application.service.js', () => ({
  listApplications: vi.fn(async () => ({ items: [], pagination: { page: 1, limit: 10, total: 0, totalPages: 1 } })),
  getApplication: vi.fn(),
  createApplication: vi.fn(async (_userId, data) => ({ id: 'new', ...data })),
  updateApplication: vi.fn(),
  updateStatus: vi.fn(),
  deleteApplication: vi.fn(),
  getStats: vi.fn(),
}));

const { createApp } = await import('../../src/app.js');
const { User } = await import('../../src/models/User.js');
const { signToken } = await import('../../src/middleware/auth.js');
const service = await import('../../src/services/application.service.js');
const { ApiError } = await import('../../src/utils/ApiError.js');

const app = createApp();
const userId = new mongoose.Types.ObjectId();
const token = signToken(userId);
const auth = { Authorization: `Bearer ${token}` };

beforeEach(() => {
  vi.spyOn(User, 'findById').mockResolvedValue({ _id: userId, email: 'me@example.com' });
});

describe('middleware pipeline', () => {
  it('returns JSON 404 for unknown routes', async () => {
    const res = await request(app).get('/api/does-not-exist').expect(404);
    expect(res.body.error.message).toMatch(/Route not found/);
  });

  it('rejects requests without a token before touching the service', async () => {
    await request(app).get('/api/applications').expect(401);
    expect(service.listApplications).not.toHaveBeenCalled();
  });

  it('rejects a token signed with another secret', async () => {
    const jwt = (await import('jsonwebtoken')).default;
    const forged = jwt.sign({ sub: userId.toString() }, 'not-the-secret');
    await request(app).get('/api/applications').set('Authorization', `Bearer ${forged}`).expect(401);
  });

  it('rejects a valid token for a deleted user', async () => {
    User.findById.mockResolvedValueOnce(null);
    const res = await request(app).get('/api/applications').set(auth).expect(401);
    expect(res.body.error.message).toMatch(/no longer exists/);
  });

  it('passes parsed, defaulted query values to the service', async () => {
    await request(app).get('/api/applications?status=oa&page=3').set(auth).expect(200);
    expect(service.listApplications).toHaveBeenLastCalledWith(
      userId,
      expect.objectContaining({ status: 'oa', page: 3, limit: 10, sortBy: 'createdAt' })
    );
  });

  it('passes only validated, trimmed fields to create', async () => {
    const res = await request(app)
      .post('/api/applications')
      .set(auth)
      .send({ company: '  Frigga Cloud ', role: 'Intern' })
      .expect(201);
    expect(res.body.application.company).toBe('Frigga Cloud');
    expect(service.createApplication).toHaveBeenLastCalledWith(userId, { company: 'Frigga Cloud', role: 'Intern' });
  });

  it('returns 400 with details for invalid bodies', async () => {
    const res = await request(app).post('/api/applications').set(auth).send({ company: '' }).expect(400);
    expect(res.body.error.details.map((d) => d.field)).toEqual(expect.arrayContaining(['company', 'role']));
  });

  it('returns 400 for malformed JSON', async () => {
    await request(app)
      .post('/api/applications')
      .set(auth)
      .set('Content-Type', 'application/json')
      .send('{"company":')
      .expect(400);
  });

  it('maps service ApiErrors to their status code', async () => {
    service.getApplication.mockRejectedValueOnce(ApiError.notFound('Application not found'));
    const res = await request(app).get('/api/applications/507f1f77bcf86cd799439011').set(auth).expect(404);
    expect(res.body).toEqual({ error: { message: 'Application not found' } });
  });

  it('hides unexpected errors behind a 500', async () => {
    service.getStats.mockRejectedValueOnce(new Error('db exploded'));
    const res = await request(app).get('/api/applications/stats').set(auth).expect(500);
    expect(res.body.error.message).toBe('Something went wrong');
  });

  it('maps duplicate-key errors to 409', async () => {
    service.createApplication.mockRejectedValueOnce(Object.assign(new Error('dup'), { code: 11000, keyValue: { email: 'x' } }));
    await request(app).post('/api/applications').set(auth).send({ company: 'X', role: 'Y' }).expect(409);
  });
});
