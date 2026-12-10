import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config({ path: new URL('../../.env', import.meta.url) });

const prisma = new PrismaClient();

const catalogItems = [
  { category: 'Laboratory', itemName: 'Malaria Rapid Diagnostic Test', unitPrice: 200 },
  { category: 'Laboratory', itemName: 'Random Blood Glucose', unitPrice: 200 },
  { category: 'Laboratory', itemName: 'Urine Pregnancy Test', unitPrice: 250 },
  { category: 'Laboratory', itemName: 'Urinalysis', unitPrice: 250 },
  { category: 'Laboratory', itemName: 'Stool Microscopy', unitPrice: 300 },
  { category: 'Laboratory', itemName: 'Blood Group and Rh', unitPrice: 300 },
  { category: 'Laboratory', itemName: 'HIV Rapid Test', unitPrice: 350 },
  { category: 'Laboratory', itemName: 'Hepatitis B Surface Antigen', unitPrice: 400 },
  { category: 'Laboratory', itemName: 'Widal Test', unitPrice: 400 },
  { category: 'Laboratory', itemName: 'Complete Blood Count', unitPrice: 500 },
  { category: 'Laboratory', itemName: 'Liver Function Tests', unitPrice: 500 },
  { category: 'Laboratory', itemName: 'Renal Function Tests', unitPrice: 500 },
  { category: 'Laboratory', itemName: 'Sputum GeneXpert (TB)', unitPrice: 500 },
  { category: 'Medicine', itemName: 'Paracetamol 500 mg tablet', unitPrice: 300 },
  { category: 'Medicine', itemName: 'Oral Rehydration Salts sachet', unitPrice: 300 },
  { category: 'Medicine', itemName: 'Zinc Sulphate 20 mg tablet', unitPrice: 350 },
  { category: 'Medicine', itemName: 'Cetirizine 10 mg tablet', unitPrice: 350 },
  { category: 'Medicine', itemName: 'Metronidazole 400 mg tablet', unitPrice: 450 },
  { category: 'Medicine', itemName: 'Omeprazole 20 mg capsule', unitPrice: 500 },
  { category: 'Medicine', itemName: 'Amlodipine 5 mg tablet', unitPrice: 500 },
  { category: 'Medicine', itemName: 'Metformin 500 mg tablet', unitPrice: 550 },
  { category: 'Medicine', itemName: 'Amoxicillin 500 mg capsule', unitPrice: 600 },
  { category: 'Medicine', itemName: 'Artemether-Lumefantrine 20/120 mg tablet', unitPrice: 750 },
  { category: 'Medicine', itemName: 'Clotrimazole 1% cream', unitPrice: 850 },
  { category: 'Medicine', itemName: 'Salbutamol 100 mcg/dose inhaler', unitPrice: 1000 },
];

try {
  const result = await prisma.billingCatalogItem.createMany({
    data: catalogItems,
    skipDuplicates: true,
  });
  console.log(`Added ${result.count} sample catalogue items; existing items were left unchanged.`);
} finally {
  await prisma.$disconnect();
}
