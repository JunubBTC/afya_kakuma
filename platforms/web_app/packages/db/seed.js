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

  // 2. Kenya Essential Medicines List (KEML) drugs
  const kemlDrugs = [
    { name: "Amoxicillin", brandName: "Amoxil", category: "Antibiotic", form: "Capsule", dosageForm: "Capsule", strength: "250mg", kelemCode: "KEML-AMX-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 2.5 },
    { name: "Artemether-Lumefantrine", brandName: "Coartem", category: "Antimalarial", form: "Tablet", dosageForm: "Tablet", strength: "20/120mg", kelemCode: "KEML-AL-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 1.5 },
    { name: "Paracetamol", brandName: "Panadol", category: "Analgesic/Antipyretic", form: "Tablet", dosageForm: "Tablet", strength: "500mg", kelemCode: "KEML-PAR-001", status: "IN_STOCK", quantity: 1000, minimumStock: 100, maximumStock: 2000, reorderLevel: 200, location: "Pharmacy", cost: 0.5 },
    { name: "ORS", brandName: "ORS", category: "Rehydration", form: "Powder", dosageForm: "Powder", strength: "75mmol/L", kelemCode: "KEML-ORS-001", status: "IN_STOCK", quantity: 500, minimumStock: 50, maximumStock: 1000, reorderLevel: 100, location: "Pharmacy", cost: 0.3 },
  ];

  for (const drugData of kemlDrugs) {
    await prisma.drug.create({
      data: drugData,
    });
  }
  console.log(`Created ${kemlDrugs.length} KEML drugs`);

  // 3. System settings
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

  // 4. User roles (basic setup - passwords will be set separately)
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