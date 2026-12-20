import * as service from '../services/application.service.js';

export async function list(req, res) {
  res.json(await service.listApplications(req.user._id, req.validated.query));
}

export async function getOne(req, res) {
  res.json({ application: await service.getApplication(req.user._id, req.validated.params.id) });
}

export async function create(req, res) {
  const application = await service.createApplication(req.user._id, req.body);
  res.status(201).json({ application });
}

export async function update(req, res) {
  const application = await service.updateApplication(req.user._id, req.validated.params.id, req.body);
  res.json({ application });
}

export async function updateStatus(req, res) {
  const application = await service.updateStatus(req.user._id, req.validated.params.id, req.body.status);
  res.json({ application });
}

export async function remove(req, res) {
  await service.deleteApplication(req.user._id, req.validated.params.id);
  res.status(204).end();
}

export async function stats(req, res) {
  res.json(await service.getStats(req.user._id));
}
