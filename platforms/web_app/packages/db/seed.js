// Seed data for Afya_Kakuma EMR/HMS
// This populates the database with initial reference data:
// - ICD-11 codes (with local synonyms)
// - Kenya Essential Medicines List (KEML)
// - User roles
// - Standard translations

import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Load environment variables from parent directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
dotenv.config({ path: join(__dirname, '../../.env') });

import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  console.log("Starting seed data population...");

  // Check if data already exists
  const existingICD = await prisma.iCD11Code.count();
  const existingDrugs = await prisma.drug.count();
  const existingTests = await prisma.billingCatalogItem.count();

  if (existingICD > 0 || existingDrugs > 0 || existingTests > 0) {
    console.log("Data already exists. Skipping seed to preserve existing data.");
    console.log(`Found: ${existingICD} ICD codes, ${existingDrugs} drugs, ${existingTests} billing items`);
    return;
  }

  // 1. ICD-11 Codes - Core notifiable diseases for IDSR
  const icd11Codes = [
    // Infectious diseases
    { code: "1A00.00", titleEnglish: "COVID-19", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "A01.00", titleEnglish: "Cholera", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "A02.00", titleEnglish: "Typhoid fever", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "A34.00", titleEnglish: "Leprosy", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "A39.00", titleEnglish: "Diphtheria", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "A80.00", titleEnglish: "Polio", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "A84.00", titleEnglish: "Viral hepatitis A", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "B01.00", titleEnglish: "Measles", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "B02.00", titleEnglish: "Rubella", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "B03.00", titleEnglish: "Yellow fever", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "B50.00", titleEnglish: "Malaria", isNotifiable: true, category: "Infectious diseases", synonyms: ["homa", "malaria fever", "chills"] },
    { code: "B55.00", titleEnglish: "Trypanosomiasis", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "B65.00", titleEnglish: "Bacterial dysentery", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "B77.00", titleEnglish: "Intestinal worm infection", category: "Infectious diseases", synonyms: [] },
    { code: "G00.00", titleEnglish: "Meningitis", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "G03.00", titleEnglish: "Encephalitis", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "I46.00", titleEnglish: "Acute myocardial infarction", category: "Cardiovascular", synonyms: [] },
    { code: "I63.00", titleEnglish: "Cerebral infarction", category: "Cardiovascular", synonyms: [] },
    { code: "I64.00", titleEnglish: "Stroke, not specified as haemorrhagic or ischemic", category: "Cardiovascular", synonyms: [] },

    // Common conditions in Kakuma
    { code: "BA10.00", titleEnglish: "Acute watery diarrhea", isNotifiable: true, category: "Infectious diseases", synonyms: ["cholera-like", "gastroenteritis", "diarrhea"] },
    { code: "JA02.00", titleEnglish: "Acute jaundice syndrome", isNotifiable: true, category: "Infectious diseases", synonyms: [] },
    { code: "BD10.00", titleEnglish: "Bloody diarrhea", isNotifiable: true, category: "Infectious diseases", synonyms: ["dysentery"] },
    { code: "KB01.00", titleEnglish: "Kala-azar (Visceral leishmaniasis)", category: "Infectious diseases", synonyms: [] },
    { code: "A09.00", titleEnglish: "Diarrhoea and gastroenteritis of presumed infectious origin", isNotifiable: true, category: "Infectious diseases", synonyms: [] },

    // Non-communicable diseases
    { code: "E11.9", titleEnglish: "Type 2 diabetes", category: "Endocrine", isNotifiable: false, synonyms: [] },
    { code: "E78.0", titleEnglish: "Hyperlipidaemia", category: "Endocrine", isNotifiable: false, synonyms: [] },
    { code: "I10", titleEnglish: "Essential (primary) hypertension", category: "Cardiovascular", isNotifiable: false, synonyms: [] },
    { code: "I11.0", titleEnglish: "Hypertension with heart disease", category: "Cardiovascular", isNotifiable: false, synonyms: [] },
    { code: "I46", titleEnglish: "Cardiac arrest", category: "Cardiovascular", isNotifiable: false, synonyms: [] },
    { code: "E03.9", titleEnglish: "Other hypothyroidism", category: "Endocrine", isNotifiable: false, synonyms: [] },
    { code: "E02", titleEnglish: "Other goitre", category: "Endocrine", isNotifiable: false, synonyms: [] },

    // Injuries
    { code: "S01.0", titleEnglish: "Open wound of head", category: "Injuries", isNotifiable: false, synonyms: [] },
    { code: "S09.0", titleEnglish: "Other and unspecified injuries of head", category: "Injuries", isNotifiable: false, synonyms: [] },
    { code: "S12.0", titleEnglish: "Fracture of clavicle", category: "Injuries", isNotifiable: false, synonyms: [] },
    { code: "S72.0", titleEnglish: "Fracture of femur", category: "Injuries", isNotifiable: false, synonyms: [] },
    { code: "T14.0", titleEnglish: "Multiple injuries", category: "Injuries", isNotifiable: false, synonyms: [] },
  ];

  for (const codeData of icd11Codes) {
    await prisma.iCD11Code.create({
      data: codeData,
    });
  }
  console.log(`Created ${icd11Codes.length} ICD-11 codes`);

  // 2. Kenya Essential Medicines List (KEML) drugs with prices
  const kemlDrugs = [
    // Antimalarials
    { name: "Artemether-Lumefantrine", brandName: "Coartem", category: "Antimalarial", form: "Tablet", dosageForm: "Tablet", strength: "20/120mg", kelemCode: "KEML-AL-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 1.5 },
    { name: "Quinine", brandName: "Quinine", category: "Antimalarial", form: "Injection", dosageForm: "Injection", strength: "300mg/ml", kelemCode: "KEML-QIN-001", status: "IN_STOCK", quantity: 200, minimumStock: 20, maximumStock: 500, reorderLevel: 50, location: "Pharmacy", cost: 15.0 },
    { name: "Artesunate", brandName: "Artesunate", category: "Antimalarial", form: "Injection", dosageForm: "Injection", strength: "60mg", kelemCode: "KEML-ART-001", status: "IN_STOCK", quantity: 100, minimumStock: 20, maximumStock: 300, reorderLevel: 40, location: "Pharmacy", cost: 25.0 },
    
    // Antibiotics
    { name: "Amoxicillin", brandName: "Amoxil", category: "Antibiotic", form: "Capsule", dosageForm: "Capsule", strength: "250mg", kelemCode: "KEML-AMX-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 2.5 },
    { name: "Amoxicillin", brandName: "Amoxil", category: "Antibiotic", form: "Capsule", dosageForm: "Capsule", strength: "500mg", kelemCode: "KEML-AMX-002", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 4.0 },
    { name: "Ciprofloxacin", brandName: "Cipro", category: "Antibiotic", form: "Tablet", dosageForm: "Tablet", strength: "500mg", kelemCode: "KEML-CIP-001", status: "IN_STOCK", quantity: 300, minimumStock: 30, maximumStock: 600, reorderLevel: 60, location: "Pharmacy", cost: 5.0 },
    { name: "Metronidazole", brandName: "Flagyl", category: "Antibiotic", form: "Tablet", dosageForm: "Tablet", strength: "400mg", kelemCode: "KEML-MNZ-001", status: "IN_STOCK", quantity: 400, minimumStock: 40, maximumStock: 800, reorderLevel: 80, location: "Pharmacy", cost: 2.0 },
    { name: "Ceftriaxone", brandName: "Rocephin", category: "Antibiotic", form: "Injection", dosageForm: "Injection", strength: "1g", kelemCode: "KEML-CRO-001", status: "IN_STOCK", quantity: 200, minimumStock: 20, maximumStock: 500, reorderLevel: 50, location: "Pharmacy", cost: 25.0 },
    { name: "Doxycycline", brandName: "Vibramycin", category: "Antibiotic", form: "Tablet", dosageForm: "Tablet", strength: "100mg", kelemCode: "KEML-DOX-001", status: "IN_STOCK", quantity: 300, minimumStock: 30, maximumStock: 600, reorderLevel: 60, location: "Pharmacy", cost: 3.0 },
    { name: "Cotrimoxazole", brandName: "Septrin", category: "Antibiotic", form: "Tablet", dosageForm: "Tablet", strength: "480mg", kelemCode: "KEML-COT-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 1.5 },
    
    // Pain & Fever
    { name: "Paracetamol", brandName: "Panadol", category: "Analgesic", form: "Tablet", dosageForm: "Tablet", strength: "500mg", kelemCode: "KEML-PAR-001", status: "IN_STOCK", quantity: 1000, minimumStock: 100, maximumStock: 2000, reorderLevel: 200, location: "Pharmacy", cost: 0.5 },
    { name: "Ibuprofen", brandName: "Brufen", category: "Analgesic", form: "Tablet", dosageForm: "Tablet", strength: "400mg", kelemCode: "KEML-IBU-001", status: "IN_STOCK", quantity: 800, minimumStock: 80, maximumStock: 1600, reorderLevel: 160, location: "Pharmacy", cost: 1.0 },
    { name: "Diclofenac", brandName: "Voltaren", category: "Analgesic", form: "Tablet", dosageForm: "Tablet", strength: "50mg", kelemCode: "KEML-DIC-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 2.0 },
    
    // Rehydration & Supplements
    { name: "ORS", brandName: "ORS", category: "Rehydration", form: "Powder", dosageForm: "Powder", strength: "75mmol/L", kelemCode: "KEML-ORS-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 0.3 },
    { name: "Zinc Sulphate", brandName: "Zinc", category: "Supplement", form: "Tablet", dosageForm: "Tablet", strength: "20mg", kelemCode: "KEML-ZN-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 0.5 },
    { name: "Folic Acid", brandName: "Folicur", category: "Supplement", form: "Tablet", dosageForm: "Tablet", strength: "5mg", kelemCode: "KEML-FOL-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 0.3 },
    { name: "Iron Folic Acid", brandName: "IFA", category: "Supplement", form: "Tablet", dosageForm: "Tablet", strength: "60mg/400mcg", kelemCode: "KEML-IFA-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 0.5 },
    { name: "Vitamin A", brandName: "Vitamin A", category: "Vitamin", form: "Capsule", dosageForm: "Capsule", strength: "200000 IU", kelemCode: "KEML-VA-001", status: "IN_STOCK", quantity: 300, minimumStock: 30, maximumStock: 600, reorderLevel: 60, location: "Pharmacy", cost: 1.0 },
    
    // Antihypertensives
    { name: "Nifedipine", brandName: "Adalat", category: "Antihypertensive", form: "Tablet", dosageForm: "Tablet", strength: "10mg", kelemCode: "KEML-NIF-001", status: "IN_STOCK", quantity: 300, minimumStock: 30, maximumStock: 600, reorderLevel: 60, location: "Pharmacy", cost: 2.0 },
    { name: "Atenolol", brandName: "Tenormin", category: "Antihypertensive", form: "Tablet", dosageForm: "Tablet", strength: "50mg", kelemCode: "KEML-ATE-001", status: "IN_STOCK", quantity: 300, minimumStock: 30, maximumStock: 600, reorderLevel: 60, location: "Pharmacy", cost: 1.5 },
    { name: "Enalapril", brandName: "Renitec", category: "Antihypertensive", form: "Tablet", dosageForm: "Tablet", strength: "5mg", kelemCode: "KEML-ENA-001", status: "IN_STOCK", quantity: 300, minimumStock: 30, maximumStock: 600, reorderLevel: 60, location: "Pharmacy", cost: 2.0 },
    
    // Antidiabetics
    { name: "Metformin", brandName: "Glucophage", category: "Antidiabetic", form: "Tablet", dosageForm: "Tablet", strength: "500mg", kelemCode: "KEML-MET-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 1.0 },
    { name: "Glibenclamide", brandName: "Daonil", category: "Antidiabetic", form: "Tablet", dosageForm: "Tablet", strength: "5mg", kelemCode: "KEML-GLI-001", status: "IN_STOCK", quantity: 300, minimumStock: 30, maximumStock: 600, reorderLevel: 60, location: "Pharmacy", cost: 1.5 },
    { name: "Insulin (NPH)", brandName: "Insulin", category: "Antidiabetic", form: "Injection", dosageForm: "Injection", strength: "100IU/ml", kelemCode: "KEML-INS-001", status: "IN_STOCK", quantity: 50, minimumStock: 10, maximumStock: 100, reorderLevel: 20, location: "Pharmacy Fridge", cost: 150.0 },
    
    // Deworming
    { name: "Albendazole", brandName: "Zentel", category: "Antihelminthic", form: "Tablet", dosageForm: "Tablet", strength: "400mg", kelemCode: "KEML-ALB-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 0.5 },
    { name: "Mebendazole", brandName: "Vermox", category: "Antihelminthic", form: "Tablet", dosageForm: "Tablet", strength: "500mg", kelemCode: "KEML-MEB-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 0.5 },
    
    // Respiratory
    { name: "Salbutamol", brandName: "Ventolin", category: "Bronchodilator", form: "Inhaler", dosageForm: "Inhaler", strength: "100mcg", kelemCode: "KEML-SAL-001", status: "IN_STOCK", quantity: 100, minimumStock: 10, maximumStock: 200, reorderLevel: 20, location: "Pharmacy", cost: 50.0 },
    { name: "Prednisolone", brandName: "Prednisolone", category: "Corticosteroid", form: "Tablet", dosageForm: "Tablet", strength: "5mg", kelemCode: "KEML-PRE-001", status: "IN_STOCK", quantity: 300, minimumStock: 30, maximumStock: 600, reorderLevel: 60, location: "Pharmacy", cost: 1.0 },
    
    // Antifungal
    { name: "Clotrimazole", brandName: "Canesten", category: "Antifungal", form: "Cream", dosageForm: "Topical", strength: "1%", kelemCode: "KEML-CLO-001", status: "IN_STOCK", quantity: 200, minimumStock: 20, maximumStock: 400, reorderLevel: 40, location: "Pharmacy", cost: 5.0 },
    { name: "Nystatin", brandName: "Mycostatin", category: "Antifungal", form: "Cream", dosageForm: "Topical", strength: "100000U/g", kelemCode: "KEML-NYS-001", status: "IN_STOCK", quantity: 200, minimumStock: 20, maximumStock: 400, reorderLevel: 40, location: "Pharmacy", cost: 5.0 },
  ];

  for (const drugData of kemlDrugs) {
    await prisma.drug.create({
      data: drugData,
    });
  }
  console.log(`Created ${kemlDrugs.length} KEML drugs`);

  // 3. Billing Catalog - Lab Tests
  const labTests = [
    { category: "Laboratory", itemName: "Malaria Test (RDT)", unitPrice: 100, isActive: true },
    { category: "Laboratory", itemName: "Malaria Blood Smear", unitPrice: 150, isActive: true },
    { category: "Laboratory", itemName: "Typhoid Test (Widal)", unitPrice: 200, isActive: true },
    { category: "Laboratory", itemName: "CBC (Complete Blood Count)", unitPrice: 300, isActive: true },
    { category: "Laboratory", itemName: "Urinalysis", unitPrice: 150, isActive: true },
    { category: "Laboratory", itemName: "Stool Test", unitPrice: 150, isActive: true },
    { category: "Laboratory", itemName: "Blood Sugar (Random)", unitPrice: 100, isActive: true },
    { category: "Laboratory", itemName: "Blood Sugar (Fasting)", unitPrice: 150, isActive: true },
    { category: "Laboratory", itemName: "HIV Rapid Test", unitPrice: 0, isActive: true },
    { category: "Laboratory", itemName: "Pregnancy Test", unitPrice: 100, isActive: true },
    { category: "Laboratory", itemName: "Hepatitis B Test", unitPrice: 300, isActive: true },
    { category: "Laboratory", itemName: "PT/INR", unitPrice: 400, isActive: true },
    { category: "Laboratory", itemName: "Blood Group & Rh", unitPrice: 200, isActive: true },
    { category: "Laboratory", itemName: "Hemoglobin", unitPrice: 100, isActive: true },
    { category: "Laboratory", itemName: "Sputum for AFB", unitPrice: 0, isActive: true },
    { category: "Laboratory", itemName: "Syphilis Test (RPR)", unitPrice: 200, isActive: true },
  ];

  for (const test of labTests) {
    await prisma.billingCatalogItem.create({
      data: test,
    });
  }
  console.log(`Created ${labTests.length} lab test billing items`);

  // 4. Billing Catalog - Pharmacy Items
  const pharmacyBilling = [
    { category: "Pharmacy", itemName: "Consultation Fee", unitPrice: 200, isActive: true },
    { category: "Pharmacy", itemName: "Dispensing Fee", unitPrice: 50, isActive: true },
    { category: "Pharmacy", itemName: "Injection Fee", unitPrice: 100, isActive: true },
    { category: "Pharmacy", itemName: "Dressing/Wound Care", unitPrice: 150, isActive: true },
  ];

  for (const item of pharmacyBilling) {
    await prisma.billingCatalogItem.create({
      data: item,
    });
  }
  console.log(`Created ${pharmacyBilling.length} pharmacy billing items`);

  // 5. System settings
  const settings = [
    { key: "token_fee_amount", value: "50", type: "number" }, // Token fee in KES
    { key: "token_status_default", value: "Waived", type: "string" },
    { key: "moh_705_reporting_enabled", value: "true", type: "boolean" },
    { key: "dhis2_export_enabled", value: "true", type: "boolean" },
    { key: "offline_sync_enabled", value: "true", type: "boolean" },
    { key: "max_offline_hours", value: "48", type: "number" },
    { key: "mupad_threshold_red", value: "115", type: "number" },
    { key: "mupad_threshold_yellow", value: "125", type: "number" },
    { key: "critical_value_alert_enabled", value: "true", type: "boolean" },
    { key: "default_language", value: "en", type: "string" },
    { key: "sms_gateway_enabled", value: "false", type: "boolean" },
  ];

  for (const setting of settings) {
    await prisma.systemSetting.create({
      data: setting,
    });
  }
  console.log(`Created ${settings.length} system settings`);

  // 6. User roles (basic setup - passwords will be set separately)
  // Note: Roles are enforced by the UserRole enum, we just create admin user
  console.log("User roles are enforced by the UserRole enum in the schema");

  console.log("Seed data population completed successfully!");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error("Error seeding data:", e);
    await prisma.$disconnect();
    process.exit(1);
  });