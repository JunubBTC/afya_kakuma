import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';

dotenv.config({ path: new URL('../../.env', import.meta.url) });

const prisma = new PrismaClient();

const catalogItems = [
  // Laboratory Tests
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
  { category: 'Laboratory', itemName: 'Blood Smear Microscopy', unitPrice: 300 },
  { category: 'Laboratory', itemName: 'Hemoglobin Test', unitPrice: 150 },
  { category: 'Laboratory', itemName: 'Cholesterol Test', unitPrice: 400 },
  { category: 'Laboratory', itemName: 'Lipid Profile', unitPrice: 600 },
  { category: 'Laboratory', itemName: 'Thyroid Function Test', unitPrice: 800 },
  { category: 'Laboratory', itemName: 'HbA1c (Diabetes)', unitPrice: 700 },
  { category: 'Laboratory', itemName: 'Stool Culture', unitPrice: 600 },
  
  // Essential Medicines - Pain Relief & Fever
  { category: 'Medicine', itemName: 'Paracetamol 500mg tablet', unitPrice: 10 },
  { category: 'Medicine', itemName: 'Paracetamol 125mg tablet (paediatric)', unitPrice: 8 },
  { category: 'Medicine', itemName: 'Paracetamol 250mg tablet', unitPrice: 9 },
  { category: 'Medicine', itemName: 'Ibuprofen 200mg tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Ibuprofen 400mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Aspirin 75mg tablet', unitPrice: 12 },
  { category: 'Medicine', itemName: 'Aspirin 300mg tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Diclofenac 50mg tablet', unitPrice: 18 },
  { category: 'Medicine', itemName: 'Diclofenac 75mg injection', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Tramadol 50mg capsule', unitPrice: 35 },
  { category: 'Medicine', itemName: 'Morphine 10mg tablet', unitPrice: 80 },
  { category: 'Medicine', itemName: 'Pethidine 50mg injection', unitPrice: 200 },
  
  // Antibiotics
  { category: 'Medicine', itemName: 'Amoxicillin 250mg capsule', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Amoxicillin 500mg capsule', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Amoxicillin 125mg/5ml suspension', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Amoxicillin-Clavulanate 625mg tablet', unitPrice: 50 },
  { category: 'Medicine', itemName: 'Azithromycin 250mg tablet', unitPrice: 60 },
  { category: 'Medicine', itemName: 'Azithromycin 500mg tablet', unitPrice: 90 },
  { category: 'Medicine', itemName: 'Ciprofloxacin 500mg tablet', unitPrice: 40 },
  { category: 'Medicine', itemName: 'Doxycycline 100mg capsule', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Metronidazole 200mg tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Metronidazole 400mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Metronidazole 500mg injection', unitPrice: 180 },
  { category: 'Medicine', itemName: 'Ceftriaxone 1g injection', unitPrice: 250 },
  { category: 'Medicine', itemName: 'Ceftriaxone 500mg injection', unitPrice: 180 },
  { category: 'Medicine', itemName: 'Benzylpenicillin 5MU injection', unitPrice: 200 },
  { category: 'Medicine', itemName: 'Procaine Penicillin 3MU injection', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Gentamicin 80mg injection', unitPrice: 120 },
  { category: 'Medicine', itemName: 'Erythromycin 250mg tablet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Cloxacillin 500mg capsule', unitPrice: 35 },
  { category: 'Medicine', itemName: 'Cotrimoxazole 480mg tablet', unitPrice: 18 },
  { category: 'Medicine', itemName: 'Cotrimoxazole 960mg tablet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Cefalexin 250mg capsule', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Cefalexin 500mg capsule', unitPrice: 45 },
  
  // Antimalarials
  { category: 'Medicine', itemName: 'Artemether-Lumefantrine 20/120mg tablet', unitPrice: 80 },
  { category: 'Medicine', itemName: 'Artemether-Lumefantrine 40/240mg tablet', unitPrice: 120 },
  { category: 'Medicine', itemName: 'Artesunate 60mg injection', unitPrice: 300 },
  { category: 'Medicine', itemName: 'Quinine 300mg tablet', unitPrice: 40 },
  { category: 'Medicine', itemName: 'Quinine 600mg injection', unitPrice: 250 },
  { category: 'Medicine', itemName: 'Sulfadoxine-Pyrimethamine 500/25mg tablet', unitPrice: 50 },
  
  // Antihypertensives
  { category: 'Medicine', itemName: 'Amlodipine 5mg tablet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Amlodipine 10mg tablet', unitPrice: 35 },
  { category: 'Medicine', itemName: 'Enalapril 5mg tablet', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Enalapril 10mg tablet', unitPrice: 40 },
  { category: 'Medicine', itemName: 'Losartan 50mg tablet', unitPrice: 45 },
  { category: 'Medicine', itemName: 'Nifedipine 10mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Atenolol 50mg tablet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Atenolol 100mg tablet', unitPrice: 35 },
  { category: 'Medicine', itemName: 'Hydrochlorothiazide 25mg tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Methyldopa 250mg tablet', unitPrice: 30 },
  
  // Diabetes Medications
  { category: 'Medicine', itemName: 'Metformin 500mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Metformin 850mg tablet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Glibenclamide 5mg tablet', unitPrice: 18 },
  { category: 'Medicine', itemName: 'Insulin Regular 100IU/ml injection', unitPrice: 800 },
  { category: 'Medicine', itemName: 'Insulin NPH 100IU/ml injection', unitPrice: 850 },
  
  // Respiratory Medications
  { category: 'Medicine', itemName: 'Salbutamol 100mcg/dose inhaler', unitPrice: 400 },
  { category: 'Medicine', itemName: 'Salbutamol 2mg tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Salbutamol 5mg/ml nebulizer solution', unitPrice: 200 },
  { category: 'Medicine', itemName: 'Beclomethasone 100mcg inhaler', unitPrice: 600 },
  { category: 'Medicine', itemName: 'Prednisolone 5mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Dexamethasone 4mg injection', unitPrice: 100 },
  { category: 'Medicine', itemName: 'Hydrocortisone 100mg injection', unitPrice: 180 },
  { category: 'Medicine', itemName: 'Aminophylline 100mg tablet', unitPrice: 25 },
  
  // Gastrointestinal Medications
  { category: 'Medicine', itemName: 'Omeprazole 20mg capsule', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Omeprazole 40mg capsule', unitPrice: 45 },
  { category: 'Medicine', itemName: 'Ranitidine 150mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Ranitidine 300mg tablet', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Magnesium Trisilicate 500mg tablet', unitPrice: 10 },
  { category: 'Medicine', itemName: 'Oral Rehydration Salts sachet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Loperamide 2mg capsule', unitPrice: 18 },
  { category: 'Medicine', itemName: 'Mebendazole 100mg tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Albendazole 400mg tablet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Praziquantel 600mg tablet', unitPrice: 50 },
  
  // Antihistamines & Allergies
  { category: 'Medicine', itemName: 'Cetirizine 10mg tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Chlorpheniramine 4mg tablet', unitPrice: 10 },
  { category: 'Medicine', itemName: 'Loratadine 10mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Promethazine 25mg tablet', unitPrice: 18 },
  { category: 'Medicine', itemName: 'Hydrocortisone 1% cream', unitPrice: 150 },
  
  // Antifungals
  { category: 'Medicine', itemName: 'Clotrimazole 1% cream', unitPrice: 120 },
  { category: 'Medicine', itemName: 'Fluconazole 150mg capsule', unitPrice: 80 },
  { category: 'Medicine', itemName: 'Nystatin 100,000IU/ml suspension', unitPrice: 180 },
  { category: 'Medicine', itemName: 'Miconazole 2% cream', unitPrice: 150 },
  
  // Antivirals & HIV/TB
  { category: 'Medicine', itemName: 'Aciclovir 200mg tablet', unitPrice: 40 },
  { category: 'Medicine', itemName: 'Aciclovir 400mg tablet', unitPrice: 60 },
  { category: 'Medicine', itemName: 'Zidovudine-Lamivudine-Nevirapine (ART)', unitPrice: 500 },
  { category: 'Medicine', itemName: 'Tenofovir-Lamivudine-Efavirenz (ART)', unitPrice: 600 },
  { category: 'Medicine', itemName: 'Rifampicin-Isoniazid-Pyrazinamide-Ethambutol (TB)', unitPrice: 800 },
  { category: 'Medicine', itemName: 'Isoniazid 300mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Rifampicin 150mg capsule', unitPrice: 35 },
  { category: 'Medicine', itemName: 'Ethambutol 400mg tablet', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Pyrazinamide 500mg tablet', unitPrice: 40 },
  
  // Cardiovascular
  { category: 'Medicine', itemName: 'Furosemide 40mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Furosemide 20mg injection', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Spironolactone 25mg tablet', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Digoxin 0.25mg tablet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Isosorbide Dinitrate 5mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Atorvastatin 20mg tablet', unitPrice: 50 },
  { category: 'Medicine', itemName: 'Simvastatin 20mg tablet', unitPrice: 45 },
  
  // Vitamins & Supplements
  { category: 'Medicine', itemName: 'Folic Acid 5mg tablet', unitPrice: 10 },
  { category: 'Medicine', itemName: 'Ferrous Sulphate 200mg tablet', unitPrice: 12 },
  { category: 'Medicine', itemName: 'Ferrous Sulphate-Folic Acid tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Vitamin B Complex tablet', unitPrice: 18 },
  { category: 'Medicine', itemName: 'Vitamin C 500mg tablet', unitPrice: 15 },
  { category: 'Medicine', itemName: 'Vitamin A 200,000IU capsule', unitPrice: 50 },
  { category: 'Medicine', itemName: 'Zinc Sulphate 20mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Calcium Carbonate 500mg tablet', unitPrice: 18 },
  { category: 'Medicine', itemName: 'Multivitamin syrup', unitPrice: 200 },
  
  // Contraceptives
  { category: 'Medicine', itemName: 'Combined Oral Contraceptive pill (pack)', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Progesterone-Only pill (pack)', unitPrice: 120 },
  { category: 'Medicine', itemName: 'Medroxyprogesterone 150mg injection', unitPrice: 300 },
  { category: 'Medicine', itemName: 'Levonorgestrel 1.5mg tablet (emergency)', unitPrice: 200 },
  
  // Obstetrics & Gynecology
  { category: 'Medicine', itemName: 'Oxytocin 10IU injection', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Misoprostol 200mcg tablet', unitPrice: 100 },
  { category: 'Medicine', itemName: 'Magnesium Sulphate 50% injection', unitPrice: 200 },
  { category: 'Medicine', itemName: 'Methylergometrine 0.2mg injection', unitPrice: 180 },
  
  // Anesthetics & Sedatives
  { category: 'Medicine', itemName: 'Diazepam 5mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Diazepam 10mg injection', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Ketamine 50mg/ml injection', unitPrice: 300 },
  { category: 'Medicine', itemName: 'Lidocaine 2% injection', unitPrice: 100 },
  { category: 'Medicine', itemName: 'Halothane inhalation', unitPrice: 1500 },
  
  // Anticonvulsants
  { category: 'Medicine', itemName: 'Phenytoin 100mg capsule', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Phenobarbital 30mg tablet', unitPrice: 20 },
  { category: 'Medicine', itemName: 'Carbamazepine 200mg tablet', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Sodium Valproate 200mg tablet', unitPrice: 40 },
  
  // Eye & Ear Preparations
  { category: 'Medicine', itemName: 'Tetracycline 1% eye ointment', unitPrice: 80 },
  { category: 'Medicine', itemName: 'Chloramphenicol 0.5% eye drops', unitPrice: 100 },
  { category: 'Medicine', itemName: 'Atropine 1% eye drops', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Ciprofloxacin 0.3% ear drops', unitPrice: 180 },
  
  // Topical Preparations
  { category: 'Medicine', itemName: 'Gentian Violet 1% solution', unitPrice: 50 },
  { category: 'Medicine', itemName: 'Povidone-Iodine 10% solution', unitPrice: 120 },
  { category: 'Medicine', itemName: 'Calamine lotion', unitPrice: 100 },
  { category: 'Medicine', itemName: 'Petroleum Jelly (Vaseline)', unitPrice: 80 },
  { category: 'Medicine', itemName: 'Benzyl Benzoate 25% lotion', unitPrice: 90 },
  { category: 'Medicine', itemName: 'Silver Sulfadiazine 1% cream', unitPrice: 250 },
  
  // Antiseptics & Disinfectants
  { category: 'Medicine', itemName: 'Chlorhexidine 4% solution', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Hydrogen Peroxide 6% solution', unitPrice: 80 },
  { category: 'Medicine', itemName: 'Methylated Spirit', unitPrice: 60 },
  { category: 'Medicine', itemName: 'Alcohol Swabs (pack of 100)', unitPrice: 300 },
  
  // IV Fluids & Solutions
  { category: 'Medicine', itemName: 'Normal Saline 0.9% 1000ml', unitPrice: 200 },
  { category: 'Medicine', itemName: 'Dextrose 5% 1000ml', unitPrice: 220 },
  { category: 'Medicine', itemName: 'Ringers Lactate 1000ml', unitPrice: 230 },
  { category: 'Medicine', itemName: 'Dextrose 5% in Normal Saline 1000ml', unitPrice: 250 },
  { category: 'Medicine', itemName: 'Dextrose 50% 50ml', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Water for Injection 10ml', unitPrice: 50 },
  
  // Emergency Medications
  { category: 'Medicine', itemName: 'Adrenaline 1mg/ml injection', unitPrice: 200 },
  { category: 'Medicine', itemName: 'Atropine 1mg injection', unitPrice: 150 },
  { category: 'Medicine', itemName: 'Calcium Gluconate 10% injection', unitPrice: 180 },
  { category: 'Medicine', itemName: 'Sodium Bicarbonate 8.4% injection', unitPrice: 200 },
  { category: 'Medicine', itemName: 'Activated Charcoal suspension', unitPrice: 300 },
  
  // Other Essential Medicines
  { category: 'Medicine', itemName: 'Allopurinol 100mg tablet', unitPrice: 25 },
  { category: 'Medicine', itemName: 'Levothyroxine 100mcg tablet', unitPrice: 40 },
  { category: 'Medicine', itemName: 'Propylthiouracil 50mg tablet', unitPrice: 35 },
  { category: 'Medicine', itemName: 'Warfarin 5mg tablet', unitPrice: 30 },
  { category: 'Medicine', itemName: 'Heparin 5000IU/ml injection', unitPrice: 400 },
  { category: 'Medicine', itemName: 'Clopidogrel 75mg tablet', unitPrice: 60 },
];

try {
  const result = await prisma.billingCatalogItem.createMany({
    data: catalogItems,
    skipDuplicates: true,
  });
  console.log(`Added ${result.count} catalogue items (${catalogItems.filter(i => i.category === 'Medicine').length} medicines, ${catalogItems.filter(i => i.category === 'Laboratory').length} lab tests); existing items were left unchanged.`);
} finally {
  await prisma.$disconnect();
}
