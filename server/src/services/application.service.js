import { Application } from '../models/Application.js';
import { ApiError } from '../utils/ApiError.js';
import { STATUSES, RESPONDED_STATUSES } from '../utils/constants.js';

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ACTIVE_STATUSES = ['wishlist', 'applied', 'oa', 'interview'];

export async function listApplications(userId, { status, jobType, search, sortBy, order, page, limit }) {
  const filter = { user: userId };
  if (status !== 'all') filter.status = status;
  if (jobType !== 'all') filter.jobType = jobType;
  if (search) {
    const pattern = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ company: pattern }, { role: pattern }];
  }

  const direction = order === 'asc' ? 1 : -1;
  const [items, total] = await Promise.all([
    Application.find(filter)
      .sort({ [sortBy]: direction, _id: direction })
      .skip((page - 1) * limit)
      .limit(limit),
    Application.countDocuments(filter),
  ]);

  return {
    items,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
  };
}

export async function getApplication(userId, id) {
  // Filtering by user as well as id means one user can never read another's data.
  const application = await Application.findOne({ _id: id, user: userId });
  if (!application) throw ApiError.notFound('Application not found');
  return application;
}

export async function createApplication(userId, data) {
  const doc = { ...data, user: userId };
  // A missing status becomes 'applied' (the schema default), so treat it the same way here.
  const status = doc.status ?? 'applied';
  // Anything past "wishlist" has been applied to; default the date to today.
  if (status !== 'wishlist' && !doc.appliedDate) {
    doc.appliedDate = new Date();
  }
  return Application.create(doc);
}

export async function updateApplication(userId, id, data) {
  const application = await getApplication(userId, id);
  application.set(data);
  // save() rather than findOneAndUpdate() so the status-history hook runs.
  await application.save();
  return application;
}

export async function updateStatus(userId, id, status) {
  const application = await getApplication(userId, id);
  if (application.status !== status) {
    application.status = status;
    if (status !== 'wishlist' && !application.appliedDate) application.appliedDate = new Date();
    await application.save();
  }
  return application;
}

export async function deleteApplication(userId, id) {
  const deleted = await Application.findOneAndDelete({ _id: id, user: userId });
  if (!deleted) throw ApiError.notFound('Application not found');
}

export async function getStats(userId) {
  const now = new Date();
  const inSevenDays = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [grouped, upcomingDeadlines, recent] = await Promise.all([
    Application.aggregate([{ $match: { user: userId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
    Application.find({
      user: userId,
      status: { $in: ACTIVE_STATUSES },
      deadline: { $gte: now, $lte: inSevenDays },
    })
      .sort({ deadline: 1 })
      .limit(5),
    Application.find({ user: userId }).sort({ updatedAt: -1 }).limit(5),
  ]);

  const byStatus = Object.fromEntries(STATUSES.map((s) => [s, 0]));
  for (const { _id, count } of grouped) byStatus[_id] = count;

  const total = Object.values(byStatus).reduce((sum, n) => sum + n, 0);
  const submitted = total - byStatus.wishlist;
  const responded = RESPONDED_STATUSES.reduce((sum, s) => sum + byStatus[s], 0);
  const active = ACTIVE_STATUSES.reduce((sum, s) => sum + byStatus[s], 0);

  return {
    total,
    active,
    byStatus,
    // Percentage of submitted applications that got any reply, rounded to a whole number.
    responseRate: submitted > 0 ? Math.round((responded / submitted) * 100) : 0,
    upcomingDeadlines,
    recent,
  };
}
