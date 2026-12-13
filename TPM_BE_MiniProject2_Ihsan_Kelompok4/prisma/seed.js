// prisma/seed.js
// Mengisi database dengan 5 kategori dan 24 destinasi contoh.
// Jalankan: npm run db:seed   (atau: npx prisma db seed)

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// Tanggal relatif dari hari ini (UTC tengah malam) agar data selalu terlihat realistis.
const monthsFromNow = (months) => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCMonth(date.getUTCMonth() + months);
  return date;
};

const categories = [
  {
    name: 'Pantai & pulau',
    description: 'Liburan pantai, snorkeling, dan island hopping.',
    trips: [
      ['Bali: Ubud & Pantai Melasti', 'Bali, Indonesia', 7_500_000, 4_200_000, 5, 'tinggi'],
      ['Sailing Labuan Bajo', 'Nusa Tenggara Timur', 12_000_000, 3_000_000, 10, 'sedang'],
      ['Snorkeling Karimunjawa', 'Jawa Tengah, Indonesia', 3_200_000, 3_200_000, 2, 'rendah'],
      ['Island hopping Raja Ampat', 'Papua Barat Daya', 18_000_000, 2_500_000, 14, 'tinggi'],
      ['Pantai Gili Trawangan', 'Lombok, NTB', 4_500_000, 1_200_000, 4, 'sedang'],
    ],
  },
  {
    name: 'Gunung & alam',
    description: 'Pendakian, sunrise, dan wisata alam terbuka.',
    trips: [
      ['Sunrise Gunung Bromo', 'Jawa Timur, Indonesia', 2_500_000, 600_000, 2, 'rendah'],
      ['Pendakian Rinjani', 'Lombok, NTB', 5_000_000, 2_750_000, 7, 'tinggi'],
      ['Kawah Ijen blue fire', 'Banyuwangi, Jawa Timur', 2_000_000, 2_000_000, 3, 'sedang'],
      ['Danau Toba & Samosir', 'Sumatera Utara', 4_000_000, 900_000, 9, 'rendah'],
      ['Dieng Plateau', 'Wonosobo, Jawa Tengah', 1_800_000, 450_000, 1, 'sedang'],
    ],
  },
  {
    name: 'Kota & kuliner',
    description: 'Jalan-jalan kota, belanja, dan wisata kuliner.',
    trips: [
      ['Kulineran Bandung', 'Jawa Barat, Indonesia', 1_500_000, 1_100_000, 1, 'rendah'],
      ['Street food Bangkok', 'Bangkok, Thailand', 7_000_000, 2_000_000, 6, 'sedang'],
      ['Weekend di Singapura', 'Singapura', 8_500_000, 6_000_000, 4, 'tinggi'],
      ['Food trip Penang', 'Penang, Malaysia', 5_500_000, 800_000, 8, 'rendah'],
    ],
  },
  {
    name: 'Budaya & sejarah',
    description: 'Candi, museum, dan tradisi lokal.',
    trips: [
      ['Jelajah Budaya Yogyakarta', 'DI Yogyakarta, Indonesia', 3_000_000, 1_900_000, 1, 'sedang'],
      ['Candi Borobudur & Prambanan', 'Magelang, Jawa Tengah', 2_200_000, 2_200_000, 3, 'rendah'],
      ['Tana Toraja', 'Sulawesi Selatan', 6_500_000, 1_500_000, 11, 'sedang'],
      ['Angkor Wat', 'Siem Reap, Kamboja', 9_000_000, 3_300_000, 12, 'tinggi'],
      ['Kyoto klasik', 'Kyoto, Jepang', 22_000_000, 5_000_000, 16, 'sedang'],
    ],
  },
  {
    name: 'Luar negeri',
    description: 'Perjalanan jauh ke luar negeri.',
    trips: [
      ['Musim semi di Tokyo', 'Tokyo, Jepang', 25_000_000, 25_000_000, 3, 'tinggi'],
      ['Aurora di Tromsø', 'Tromsø, Norwegia', 45_000_000, 7_500_000, 20, 'sedang'],
      ['Road trip Selandia Baru', 'South Island, Selandia Baru', 38_000_000, 4_000_000, 18, 'rendah'],
      ['Musim gugur di Seoul', 'Seoul, Korea Selatan', 16_000_000, 9_000_000, 10, 'tinggi'],
      ['Eropa Barat 10 hari', 'Paris, Prancis', 55_000_000, 12_000_000, 24, 'sedang'],
    ],
  },
];

const main = async () => {
  // Hapus data lama (trip dulu karena punya foreign key ke category)
  await prisma.trip.deleteMany();
  await prisma.category.deleteMany();

  for (const { name, description, trips } of categories) {
    await prisma.category.create({
      data: {
        name,
        description,
        trips: {
          create: trips.map(([destination, location, targetCost, saved, months, priority]) => ({
            destination,
            location,
            targetCost,
            saved,
            targetDate: monthsFromNow(months),
            priority,
          })),
        },
      },
    });
  }

  const [categoryCount, tripCount] = await Promise.all([prisma.category.count(), prisma.trip.count()]);
  console.log(`Seed selesai: ${categoryCount} kategori, ${tripCount} destinasi.`);
};

main()
  .catch((error) => {
    console.error('Seed gagal:', error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
