// src/routes/tripRoutes.js
// Rute untuk resource /api/trips

import { Router } from 'express';
import {
  getAllTrips,
  getTripById,
  createTrip,
  updateTrip,
  addDeposit,
  deleteTrip,
} from '../controllers/tripController.js';
import { validateIdParam, validateTrip, validateDeposit } from '../middlewares/validator.js';

const router = Router();

router.get('/', getAllTrips);
router.post('/', validateTrip(), createTrip);

router.get('/:id', validateIdParam, getTripById);
router.put('/:id', validateIdParam, validateTrip(), updateTrip);
router.patch('/:id', validateIdParam, validateTrip({ partial: true }), updateTrip);
router.delete('/:id', validateIdParam, deleteTrip);

router.post('/:id/deposits', validateIdParam, validateDeposit, addDeposit);

export default router;
