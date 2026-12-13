// src/controllers/tripController.js
// Logika CRUD untuk resource Trip (destinasi impian).
// Setiap handler memakai try...catch dan meneruskan error ke
// middleware errorHandler lewat next(error).

import prisma from '../utils/prismaClient.js';
import { AppError, sendSuccess, sendCreated, sendNoContent } from '../utils/response.js';

// Relasi yang ikut diambil setiap kali membaca trip
const tripInclude = {
  category: { select: { id: true, name: true } },
};

const SORTABLE_FIELDS = ['targetDate', 'targetCost', 'saved', 'createdAt', 'destination'];

const ensureCategoryExists = async (categoryId) => {
  const category = await prisma.category.findUnique({ where: { id: categoryId }, select: { id: true } });
  if (!category) {
    throw AppError.badRequest('Kategori tidak ditemukan.', { categoryId: `Kategori dengan id ${categoryId} tidak ada.` });
  }
};

const findTripOrThrow = async (id) => {
  const trip = await prisma.trip.findUnique({ where: { id }, include: tripInclude });
  if (!trip) throw AppError.notFound(`Destinasi dengan id ${id} tidak ditemukan.`);
  return trip;
};

// GET /api/trips?search=&categoryId=&sort=targetDate&order=asc
export const getAllTrips = async (req, res, next) => {
  try {
    const { search = '', categoryId, sort = 'targetDate', order = 'asc' } = req.query;

    if (!SORTABLE_FIELDS.includes(sort)) {
      throw AppError.badRequest(`Parameter sort harus salah satu dari: ${SORTABLE_FIELDS.join(', ')}.`);
    }
    if (!['asc', 'desc'].includes(order)) {
      throw AppError.badRequest('Parameter order harus asc atau desc.');
    }

    const where = {};
    const keyword = String(search).trim();
    if (keyword) {
      where.OR = [{ destination: { contains: keyword } }, { location: { contains: keyword } }];
    }
    if (categoryId !== undefined) {
      const parsedCategoryId = Number(categoryId);
      if (!Number.isInteger(parsedCategoryId) || parsedCategoryId < 1) {
        throw AppError.badRequest('Parameter categoryId harus bilangan bulat positif.');
      }
      where.categoryId = parsedCategoryId;
    }

    const trips = await prisma.trip.findMany({
      where,
      include: tripInclude,
      orderBy: [{ [sort]: order }, { id: 'asc' }],
    });

    return sendSuccess(res, { message: `${trips.length} destinasi ditemukan.`, data: trips });
  } catch (error) {
    return next(error);
  }
};

// GET /api/trips/:id
export const getTripById = async (req, res, next) => {
  try {
    const trip = await findTripOrThrow(req.validatedId);
    return sendSuccess(res, { message: 'Detail destinasi.', data: trip });
  } catch (error) {
    return next(error);
  }
};

// POST /api/trips
export const createTrip = async (req, res, next) => {
  try {
    const data = req.validated;
    await ensureCategoryExists(data.categoryId);

    const trip = await prisma.trip.create({ data, include: tripInclude });
    return sendCreated(res, { message: `Destinasi "${trip.destination}" berhasil ditambahkan.`, data: trip });
  } catch (error) {
    return next(error);
  }
};

// PUT /api/trips/:id   (data lengkap)
// PATCH /api/trips/:id (sebagian field)
export const updateTrip = async (req, res, next) => {
  try {
    const id = req.validatedId;
    const changes = req.validated;
    const existing = await findTripOrThrow(id);

    if (changes.categoryId !== undefined) await ensureCategoryExists(changes.categoryId);

    // Cek silang dengan data lama saat hanya salah satu nilai yang dikirim (PATCH)
    const nextTargetCost = changes.targetCost ?? existing.targetCost;
    const nextSaved = changes.saved ?? existing.saved;
    if (nextSaved > nextTargetCost) {
      throw AppError.badRequest('Validasi data destinasi gagal.', {
        saved: 'Tabungan tidak boleh melebihi estimasi biaya.',
      });
    }

    const trip = await prisma.trip.update({ where: { id }, data: changes, include: tripInclude });
    return sendSuccess(res, { message: `Destinasi "${trip.destination}" berhasil diperbarui.`, data: trip });
  } catch (error) {
    return next(error);
  }
};

// POST /api/trips/:id/deposits  — menambah tabungan
export const addDeposit = async (req, res, next) => {
  try {
    const id = req.validatedId;
    const { amount } = req.validated;
    await findTripOrThrow(id);

    const trip = await prisma.trip.update({
      where: { id },
      data: { saved: { increment: amount } },
      include: tripInclude,
    });

    return sendSuccess(res, { message: `Setoran berhasil ditambahkan ke "${trip.destination}".`, data: trip });
  } catch (error) {
    return next(error);
  }
};

// DELETE /api/trips/:id
export const deleteTrip = async (req, res, next) => {
  try {
    await prisma.trip.delete({ where: { id: req.validatedId } });
    return sendNoContent(res);
  } catch (error) {
    return next(error);
  }
};
