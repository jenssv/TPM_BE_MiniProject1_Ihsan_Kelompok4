// src/routes/categoryRoutes.js
// Rute untuk resource /api/categories

import { Router } from 'express';
import {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { validateIdParam, validateCategory } from '../middlewares/validator.js';

const router = Router();

router.get('/', getAllCategories);
router.post('/', validateCategory(), createCategory);

router.get('/:id', validateIdParam, getCategoryById);
router.put('/:id', validateIdParam, validateCategory(), updateCategory);
router.patch('/:id', validateIdParam, validateCategory({ partial: true }), updateCategory);
router.delete('/:id', validateIdParam, deleteCategory);

export default router;
