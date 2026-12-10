// Seed data for Afya_Kakuma EMR/HMS
// This populates the database with initial reference data:
// - ICD-11 codes (with local synonyms)
// - Kenya Essential Medicines List (KEML)
// - User roles
// - Standard translations

import { PrismaClient } from "@prisma/client";
const prisma = new PrismaClient();

async function main() {
  console.log("Starting seed data population...");

  // 1. ICD-11 Codes - Core notifiable diseases for IDSR
  const icd11Codes = [
    // Infectious diseases
    { code: "1A00.00", titleEnglish: "COVID-19", isNotifiable: true, category: "Infectious diseases" },
    { code: "A01.00", titleEnglish: "Cholera", isNotifiable: true, category: "Infectious diseases" },
    { code: "A02.00", titleEnglish: "Typhoid fever", isNotifiable: true, category: "Infectious diseases" },
    { code: "A34.00", titleEnglish: "Leprosy", isNotifiable: true, category: "Infectious diseases" },
    { code: "A39.00", titleEnglish: "Diphtheria", isNotifiable: true, category: "Infectious diseases" },
    { code: "A80.00", titleEnglish: "Polio", isNotifiable: true, category: "Infectious diseases" },
    { code: "A84.00", titleEnglish: "Viral hepatitis A", isNotifiable: true, category: "Infectious diseases" },
    { code: "B01.00", titleEnglish: "Measles", isNotifiable: true, category: "Infectious diseases" },
    { code: "B02.00", titleEnglish: "Rubella", isNotifiable: true, category: "Infectious diseases" },
    { code: "B03.00", titleEnglish: "Yellow fever", isNotifiable: true, category: "Infectious diseases" },
    { code: "B50.00", titleEnglish: "Malaria", isNotifiable: true, category: "Infectious diseases", synonyms: ["home", "malaria fever", "chills"] },
    { code: "B55.00", titleEnglish: "Trypanosomiasis", isNotifiable: true, category: "Infectious diseases" },
    { code: "B65.00", titleEnglish: "Bacterial dysentery", isNotifiable: true, category: "Infectious diseases" },
    { code: "B77.00", titleEnglish: "Intestinal worm infection", category: "Infectious diseases" },
    { code: "G00.00", titleEnglish: "Meningitis", isNotifiable: true, category: "Infectious diseases" },
    { code: "G03.00", titleEnglish: "Encephalitis", isNotifiable: true, category: "Infectious diseases" },
    { code: "I46.00", titleEnglish: "Acute myocardial infarction", category: "Cardiovascular" },
    { code: "I63.00", titleEnglish: "Cerebral infarction", category: "Cardiovascular" },
    { code: "I64.00", titleEnglish: "Stroke, not specified as haemorrhagic or ischemic", category: "Cardiovascular" },

    // Common conditions in Kakuma
    { code: "BA10.00", titleEnglish: "Acute watery diarrhea", isNotifiable: true, category: "Infectious diseases", synonyms: ["cholera-like", "gastroenteritis", "diarrhea"] },
    { code: "JA02.00", titleEnglish: "Acute jaundice syndrome", isNotifiable: true, category: "Infectious diseases" },
    { code: "BD10.00", titleEnglish: "Bloody diarrhea", isNotifiable: true, category: "Infectious diseases", synonyms: ["dysentery"] },
    { code: "KB01.00", titleEnglish: "Kala-azar (Visceral leishmaniasis)", category: "Infectious diseases" },
    { code: "A09.00", titleEnglish: "Diarrhoea and gastroenteritis of presumed infectious origin", isNotifiable: true, category: "Infectious diseases" },

    // Non-communicable diseases
    { code: "E11.9", titleEnglish: "Type 2 diabetes", category: "Endocrine", isNotifiable: false },
    { code: "E78.0", titleEnglish: "Hyperlipidaemia", category: "Endocrine", isNotifiable: false },
    { code: "I10", titleEnglish: "Essential (primary) hypertension", category: "Cardiovascular", isNotifiable: false },
    { code: "I11.0", titleEnglish: "Hypertension with heart disease", category: "Cardiovascular", isNotifiable: false },
    { code: "I46", titleEnglish: "Cardiac arrest", category: "Cardiovascular", isNotifiable: false },
    { code: "E03.9", titleEnglish: "Other hypothyroidism", category: "Endocrine", isNotifiable: false },
    { code: "E02", titleEnglish: "Other goitre", category: "Endocrine", isNotifiable: false },

    // Injuries
    { code: "S01.0", titleEnglish: "Open wound of head", category: "Injuries", isNotifiable: false },
    { code: "S09.0", titleEnglish: "Other and unspecified injuries of head", category: "Injuries", isNotifiable: false },
    { code: "S12.0", titleEnglish: "Fracture of clavicle", category: "Injuries", isNotifiable: false },
    { code: "S72.0", titleEnglish: "Fracture of femur", category: "Injuries", isNotifiable: false },
    { code: "T14.0", titleEnglish: "Multiple injuries", category: "Injuries", isNotifiable: false },
  ];

  for (const codeData of icd11Codes) {
    await prisma.iCD11Code.create({
      data: codeData,
    });
  }
  console.log(`Created ${icd11Codes.length} ICD-11 codes`);

  // 2. Kenya Essential Medicines List (KEML) drugs
  const kemlDrugs = [
    { name: "Amoxicillin", brandName: "Amoxil", category: "Antibiotic", form: "Capsule", strength: "250mg", kelemCode: "KEML-AMX-001", status: "IN_STOCK" },
    { name: "Artemether-Lumefantrine", brandName: "Coartem", category: "Antimalarial", form: "Tablet", strength: "20/120mg", kelemCode: "KEML-AL-001", status: "IN_STOCK" },
    { name: "Artemisinin-based combination therapy", brandName: "ACT", category: "Antimalarial", form: "Tablet", strength: "Tests", kelemCode: "KEML-ACT-001", status: "IN_STOCK" },
    { name: "Quinine", brandName: "Qualen", category: "Antimalarial", form: "Injection", strength: "300mg/ml", kelemCode: "KEML-QIN-001", status: "IN_STOCK" },
    { name: "Artemisinin", brandName: "Artekin", category: "Antimalarial", form: "Injection", strength: "120mg", kelemCode: "KEML-ART-001", status: "IN_STOCK" },
    { name: "Sulfadoxine-Pyrimethamine", brandName: "Fansidar", category: "Antimalarial", form: "Tablet", strength: "500/25mg", kelemCode: "KEML-SP-001", status: "IN_STOCK" },
    { name: "Artemether", brandName: "Arteether", category: "Antimalarial", form: "Injection", strength: "80mg", kelemCode: "KEML-AEM-001", status: "IN_STOCK" },
    { name: "Doxycycline", brandName: "Vibramycin", category: "Antibiotic", form: "Tablet", strength: "100mg", kelemCode: "KEML-DOX-001", status: "IN_STOCK" },
    { name: "Ceftriaxone", brandName: "Rocephin", category: "Antibiotic", form: "Injection", strength: "1g", kelemCode: "KEML-CRO-001", status: "IN_STOCK" },
    { name: "Ciprofloxacin", brandName: "Cipro", category: "Antibiotic", form: "Tablet", strength: "500mg", kelemCode: "KEML-CIP-001", status: "IN_STOCK" },
    { name: "Metronidazole", brandName: "Flagyl", category: "Antibiotic/Antiprotozoal", form: "Tablet", strength: "400mg", kelemCode: "KEML-MNZ-001", status: "IN_STOCK" },
    { name: "Oral Rehydration Salts", brandName: "ORS", category: "Rehydration", form: "Powder", strength: "75mmol/L", kelemCode: "KEML-ORS-001", status: "IN_STOCK" },
    { name: "Zinc Sulphate", brandName: "Micronutrient", category: "Supplement", form: "Tablet", strength: "20mg", kelemCode: "KEML-ZN-001", status: "IN_STOCK" },
    { name: "Folic Acid", brandName: "Folicur", category: "Supplement", form: "Tablet", strength: "5mg", kelemCode: "KEML-FOL-001", status: "IN_STOCK" },
    { name: "Iron Folic Acid", brandName: "IFA", category: "Supplement", form: "Tablet", strength: "60mg/400µg", kelemCode: "KEML-IFA-001", status: "IN_STOCK" },
    { name: "Paracetamol", brandName: "Panadol", category: "Analgesic/Antipyretic", form: "Tablet", strength: "500mg", kelemCode: "KEML-PAR-001", status: "IN_STOCK" },
    { name: "Ibuprofen", brandName: "Nurofen", category: "Analgesic", form: "Tablet", strength: "400mg", kelemCode: "KEML-IBU-001", status: "IN_STOCK" },
    { name: "Aspirin", brandName: "Disprin", category: "Analgesic", form: "Tablet", strength: "75mg", kelemCode: "KEML-ASP-001", status: "IN_STOCK" },
    { name: "Dexamethasone", brandName: "Decadron", category: " corticosteroid", form: "Injection", strength: "4mg/ml", kelemCode: "KEML-DEX-001", status: "IN_STOCK" },
    { name: "Prednisone", brandName: "Deltasone", category: "Corticosteroid", form: "Tablet", strength: "10mg", kelemCode: "KEML-PRE-001", status: "IN_STOCK" },
    { name: "Salbutamol", brandName: "Ventolin", category: "Bronchodilator", form: "Inhaler", strength: "100mcg/actuation", kelemCode: "KEML-SAL-001", status: "IN_STOCK" },
    { name: "Prednisolone", brandName: "Pred Forte", category: "Corticosteroid", form: "Eye drops", strength: "1%", kelemCode: "KEML-PRO-001", status: "IN_STOCK" },
    { name: "Artemisinin Suppositories", brandName: " rectally", category: "Antimalarial", form: "Suppository", strength: "50mg", kelemCode: "KEML-ART-SUPP-001", status: "IN_STOCK" },
    { name: "RUTF (Ready-to-Use Therapeutic Food)", category: "Nutrition", form: "Plumpy'nut", strength: "500 sachet", kelemCode: "KEML-RUTF-001", status: "IN_STOCK" },
    { name: "RUSF (Ready-to-Use Supplementary Food)", category: "Nutrition", form: "Plumpy'doz", strength: "150 sachet", kelemCode: "KEML-RUSF-001", status: "IN_STOCK" },
    { name: "Folic Acid", brandName: "Folacin", category: "Supplement", form: "Tablet", strength: "5mg", kelemCode: "KEML-FOL-002", status: "IN_STOCK" },
    { name: "Deworming tablet", category: "Antihelminthic", form: "Tablet", strength: "400mg", kelemCode: "KEML-DEW-001", status: "IN_STOCK" },
    { name: "Co-trimoxazole", brandName: "Septrin", category: "Antibiotic", form: "Tablet", strength: "480mg", kelemCode: "KEML-COT-001", status: "IN_STOCK" },
    { name: "Multivitamin", category: "Supplement", form: "Tablet", strength: "Standard", kelemCode: "KEML-MV-001", status: "IN_STOCK" },
    { name: "Hydralazine", brandName: "Apresoline", category: "Antihypertensive", form: "Tablet", strength: "25mg", kelemCode: "KEML-HYD-001", status: "IN_STOCK" },
    { name: "Methyldopa", brandName: "Aldomet", category: "Antihypertensive", form: "Tablet", strength: "250mg", kelemCode: "KEML-MET-001", status: "IN_STOCK" },
    { name: "Nifedipine", brandName: "Procardia", category: "Antihypertensive", form: "Tablet", strength: "10mg", kelemCode: "KEML-NIF-001", status: "IN_STOCK" },
    { name: "Metformin", brandName: "Glucophage", category: "Antidiabetic", form: "Tablet", strength: "500mg", kelemCode: "KEML-METF-001", status: "IN_STOCK" },
    { name: "Insulin Human", category: "Antidiabetic", form: "Injection", strength: "100U/ml", kelemCode: "KEML-INS-001", status: "IN_STOCK" },
    { name: "Aspirin", category: "Analgesic", form: "Dispersible Tablet", strength: "300mg", kelemCode: "KEML-ASP-002", status: "IN_STOCK" },
    { name: "Clotrimazole", category: "Antifungal", form: "Topical", strength: "1% cream", kelemCode: "KEML-CLO-001", status: "IN_STOCK" },
    { name: "Metronidazole vaginal", category: "Antifungal/Antiprotozoal", form: "Gel", strength: "0.75%", kelemCode: "KEML-MNZ-VAG-001", status: "IN_STOCK" },
    { name: "Ampicillin", category: "Antibiotic", form: "Injection", strength: "500mg", kelemCode: "KEML-AMC-001", status: "IN_STOCK" },
    { name: "Benzathine Penicillin", category: "Antibiotic", form: "Injection", strength: "2.4MU", kelemCode: "KEML-BEN-PEN-001", status: "IN_STOCK" },
    { name: "Gentamicin", category: "Antibiotic", form: "Injection", strength: "10mg/ml", kelemCode: "KEML-GEN-001", status: "IN_STOCK" },
    { name: "Hydrocortisone", category: "Corticosteroid", form: "Topical", strength: "1% cream", kelemCode: "KEML-HYD-CRE-001", status: "IN_STOCK" },
    { name: "Rehydration salts (Plan A)", category: "Rehydration", form: "Powder", strength: "Standard", kelemCode: "KEML-ORS-A-001", status: "IN_STOCK" },
    { name: "Rehydration salts with zinc (Plan B)", category: "Rehydration", form: "Powder", strength: "With zinc", kelemCode: "KEML-ORS-B-001", status: "IN_STOCK" },
    { name: "Vitamin A supplement", category: "Vitamin", form: "Capsule", strength: "200,000 IU", kelemCode: "KEML-VA-001", status: "IN_STOCK" },
    { name: "Tetanus toxoid vaccine", category: "Vaccine", form: "Injection", strength: "0.5ml", kelemCode: "KEML-TET-001", status: "IN_STOCK" },
    { name: "BCG vaccine", category: "Vaccine", form: "Injection", strength: "0.1ml", kelemCode: "KEML-BCG-001", status: "IN_STOCK" },
    { name: "Polio vaccine (OPV)", category: "Vaccine", form: "Oral", strength: " drops", kelemCode: "KEML-OPV-001", status: "IN_STOCK" },
    { name: "Measles vaccine", category: "Vaccine", form: "Injection", strength: "0.5ml", kelemCode: "KEML-MEASLES-001", status: "IN_STOCK" },
    { name: "TT vaccine (Pentavalent)", category: "Vaccine", form: "Injection", strength: "0.5ml", kelemCode: "KEML-TT-001", status: "IN_STOCK" },
    { name: "Vitamin B Complex", category: "Supplement", form: "Tablet", strength: "Standard", kelemCode: "KEML-VB-001", status: "IN_STOCK" },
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