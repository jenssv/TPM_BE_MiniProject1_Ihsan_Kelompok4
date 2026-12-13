// src/controllers/categoryController.js
// Logika CRUD untuk resource Category (sisi "1" dari relasi 1-to-N).

import prisma from '../utils/prismaClient.js';
import { AppError, sendSuccess, sendCreated, sendNoContent } from '../utils/response.js';

const tripSummarySelect = {
  id: true,
  destination: true,
  location: true,
  targetCost: true,
  saved: true,
  targetDate: true,
  priority: true,
};

// GET /api/categories?includeTrips=true
export const getAllCategories = async (req, res, next) => {
  try {
    const includeTrips = req.query.includeTrips === 'true';

    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { trips: true } },
        ...(includeTrips ? { trips: { select: tripSummarySelect, orderBy: { targetDate: 'asc' } } } : {}),
      },
    });

    return sendSuccess(res, { message: `${categories.length} kategori ditemukan.`, data: categories });
  } catch (error) {
    return next(error);
  }
};

// GET /api/categories/:id  — selalu menyertakan daftar trip-nya
export const getCategoryById = async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.validatedId },
      include: {
        _count: { select: { trips: true } },
        trips: { select: tripSummarySelect, orderBy: { targetDate: 'asc' } },
      },
    });

    if (!category) throw AppError.notFound(`Kategori dengan id ${req.validatedId} tidak ditemukan.`);
    return sendSuccess(res, { message: 'Detail kategori.', data: category });
  } catch (error) {
    return next(error);
  }
};

// POST /api/categories
export const createCategory = async (req, res, next) => {
  try {
    const category = await prisma.category.create({ data: req.validated });
    return sendCreated(res, { message: `Kategori "${category.name}" berhasil dibuat.`, data: category });
  } catch (error) {
    return next(error);
  }
};

// PUT / PATCH /api/categories/:id
export const updateCategory = async (req, res, next) => {
  try {
    const category = await prisma.category.update({ where: { id: req.validatedId }, data: req.validated });
    return sendSuccess(res, { message: `Kategori "${category.name}" berhasil diperbarui.`, data: category });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/categories/:id  — ditolak jika masih ada trip di kategori ini
export const deleteCategory = async (req, res, next) => {
  try {
    const id = req.validatedId;
    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { trips: true } } },
    });

    if (!category) throw AppError.notFound(`Kategori dengan id ${id} tidak ditemukan.`);
    if (category._count.trips > 0) {
      throw AppError.badRequest(
        `Kategori "${category.name}" masih dipakai oleh ${category._count.trips} destinasi. `
          + 'Pindahkan atau hapus destinasi tersebut terlebih dahulu.',
      );
    }

    await prisma.category.delete({ where: { id } });
    return sendNoContent(res);
  } catch (error) {
    return next(error);
  }
};
