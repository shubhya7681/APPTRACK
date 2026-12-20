import { Router } from 'express';
import * as ctrl from '../controllers/application.controller.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createApplicationSchema,
  updateApplicationSchema,
  updateStatusSchema,
  listQuerySchema,
  idParamSchema,
} from '../validators/application.validator.js';

const router = Router();

router.use(requireAuth);

router.get('/stats', ctrl.stats);
router.get('/', validate(listQuerySchema, 'query'), ctrl.list);
router.post('/', validate(createApplicationSchema), ctrl.create);
router.get('/:id', validate(idParamSchema, 'params'), ctrl.getOne);
router.patch('/:id', validate(idParamSchema, 'params'), validate(updateApplicationSchema), ctrl.update);
router.patch('/:id/status', validate(idParamSchema, 'params'), validate(updateStatusSchema), ctrl.updateStatus);
router.delete('/:id', validate(idParamSchema, 'params'), ctrl.remove);

export default router;
