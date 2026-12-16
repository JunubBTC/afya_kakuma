-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('CHW', 'TriageNurse', 'Clinician', 'Pharmacist', 'LabTechnician', 'Nutritionist', 'MHPSCounselor', 'HMISClerk', 'WardNurse', 'SupplyChainOfficer', 'CampHealthCoordinator', 'Admin');

-- CreateEnum
CREATE TYPE "PatientStatus" AS ENUM ('Active', 'Inactive', 'Deceased');

-- CreateEnum
CREATE TYPE "EncounterType" AS ENUM ('Triage', 'Consultation', 'FollowUp', 'Delivery', 'ANC', 'Immunization', 'NutritionFollowUp', 'LabResult', 'Referral', 'Discharge');

-- CreateEnum
CREATE TYPE "TriageColor" AS ENUM ('Red', 'Yellow', 'Green');

-- CreateEnum
CREATE TYPE "MuhcColor" AS ENUM ('Red', 'Yellow', 'Green');

-- CreateEnum
CREATE TYPE "AnemiaSeverity" AS ENUM ('Mild', 'Moderate', 'Severe');

-- CreateEnum
CREATE TYPE "HydrationStatus" AS ENUM ('None', 'Some', 'Severe');

-- CreateEnum
CREATE TYPE "WoundType" AS ENUM ('Clean', 'Infected', 'Chronic');

-- CreateEnum
CREATE TYPE "BloodType" AS ENUM ('A_POSITIVE', 'A_NEGATIVE', 'B_POSITIVE', 'B_NEGATIVE', 'AB_POSITIVE', 'AB_NEGATIVE', 'O_POSITIVE', 'O_NEGATIVE');

-- CreateEnum
CREATE TYPE "DrugAllergyStatus" AS ENUM ('NO_KNOWN_ALLERGIES', 'PENICILLIN', 'AMOXICILLIN', 'ASPIRIN', 'CODEINE', 'IV_CONTRAST', 'OTHER');

-- CreateEnum
CREATE TYPE "DrugInteractionSeverity" AS ENUM ('MINOR', 'MODERATE', 'MAJOR');

-- CreateEnum
CREATE TYPE "KEMLStatus" AS ENUM ('IN_STOCK', 'LOW_STOCK', 'OUT_OF_STOCK', 'DISCONTINUED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "name" TEXT,
    "email" TEXT NOT NULL,
    "emailVerified" TIMESTAMP(3),
    "image" TEXT,
    "password" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "status" "PatientStatus" NOT NULL DEFAULT 'Active',
    "failedLoginAttempts" INTEGER NOT NULL DEFAULT 0,
    "deactivationReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "patientIds" TEXT[],
    "encounterIds" TEXT[],
    "department" TEXT NOT NULL DEFAULT 'consultation',
    "viewedPatientIds" TEXT[],
    "modifiedPatientIds" TEXT[],
    "modifiedEncounterIds" TEXT[],

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Patient" (
    "id" TEXT NOT NULL,
    "uniqueHealthId" TEXT NOT NULL,
    "firstName" TEXT NOT NULL,
    "lastName" TEXT NOT NULL,
    "preferredName" TEXT,
    "sex" TEXT NOT NULL,
    "dateOfBirth" TIMESTAMP(3) NOT NULL,
    "age" INTEGER,
    "phoneNumber" TEXT,
    "nextOfKin" TEXT NOT NULL,
    "nextOfKinPhone" TEXT,
    "householdCode" TEXT NOT NULL,
    "photoUrl" TEXT,
    "identitySource" TEXT,
    "identityNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "status" "PatientStatus" NOT NULL DEFAULT 'Active',
    "searchVector" TEXT,

    CONSTRAINT "Patient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ConsultationAppointment" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicianId" TEXT NOT NULL,
    "assignedById" TEXT NOT NULL,
    "encounterId" TEXT,
    "presentingConcern" TEXT NOT NULL,
    "priority" TEXT NOT NULL,
    "room" TEXT,
    "status" TEXT NOT NULL DEFAULT 'Scheduled',
    "scheduledAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ConsultationAppointment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Encounter" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "encounterType" "EncounterType" NOT NULL,
    "encounterDateTime" TIMESTAMP(3) NOT NULL,
    "location" TEXT NOT NULL,
    "triageColor" "TriageColor",
    "temperature" DECIMAL(65,30),
    "heartRate" DECIMAL(65,30),
    "respiratoryRate" DECIMAL(65,30),
    "bloodPressureSystolic" DECIMAL(65,30),
    "bloodPressureDiastolic" DECIMAL(65,30),
    "oxygenSaturation" DECIMAL(65,30),
    "painScore" INTEGER,
    "weight" DECIMAL(65,30),
    "height" DECIMAL(65,30),
    "muac" DECIMAL(65,30),
    "muacColor" "MuhcColor",
    "bmi" DECIMAL(65,30),
    "dosageWeightBand" TEXT,
    "subjective" TEXT,
    "objective" TEXT,
    "assessment" TEXT,
    "plan" TEXT,
    "primaryDiagnosis" TEXT,
    "secondaryDiagnoses" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "referralId" TEXT,
    "referredTo" TEXT,
    "referralStatus" TEXT,
    "referralDateTime" TIMESTAMP(3),
    "symptoms" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "symptomNotes" TEXT,
    "discharged" BOOLEAN NOT NULL DEFAULT false,
    "dischargeSummary" TEXT,
    "outcome" TEXT,
    "died" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Encounter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Prescription" (
    "id" TEXT NOT NULL,
    "encounterId" TEXT NOT NULL,
    "drugName" TEXT NOT NULL,
    "genericName" TEXT NOT NULL,
    "strength" TEXT NOT NULL,
    "dosage" TEXT NOT NULL,
    "frequency" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "duration" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "instructions" TEXT,
    "unitPrice" DECIMAL(10,2),
    "allergyAlert" BOOLEAN NOT NULL DEFAULT false,
    "interactionAlert" BOOLEAN NOT NULL DEFAULT false,
    "pediatricDoseError" BOOLEAN NOT NULL DEFAULT false,
    "dispensed" BOOLEAN NOT NULL DEFAULT false,
    "dispensedAt" TIMESTAMP(3),
    "dispensedBy" TEXT,
    "returned" BOOLEAN NOT NULL DEFAULT false,
    "returnedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Prescription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LabOrder" (
    "id" TEXT NOT NULL,
    "encounterId" TEXT NOT NULL,
    "testName" TEXT NOT NULL,
    "testType" TEXT NOT NULL,
    "unitPrice" DECIMAL(10,2),
    "orderDateTime" TIMESTAMP(3) NOT NULL,
    "priority" TEXT NOT NULL,
    "resultValue" TEXT,
    "resultDateTime" TIMESTAMP(3),
    "enteredBy" TEXT NOT NULL,
    "isCriticalValue" BOOLEAN NOT NULL DEFAULT false,
    "alertSentTo" TEXT,
    "alertSentAt" TIMESTAMP(3),
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "LabOrder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingCatalogItem" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "itemName" TEXT NOT NULL,
    "unitPrice" DECIMAL(10,2),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BillingCatalogItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PharmacyPayment" (
    "id" TEXT NOT NULL,
    "appointmentId" TEXT NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "paymentMethod" TEXT NOT NULL,
    "receivedBy" TEXT NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PharmacyPayment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Drug" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "brandName" TEXT,
    "kelemCode" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "form" TEXT NOT NULL,
    "strength" TEXT NOT NULL,
    "dosageForm" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL DEFAULT 0,
    "minimumStock" INTEGER NOT NULL DEFAULT 10,
    "maximumStock" INTEGER NOT NULL,
    "batchNumber" TEXT,
    "expiryDate" TIMESTAMP(3),
    "status" "KEMLStatus" NOT NULL DEFAULT 'IN_STOCK',
    "location" TEXT NOT NULL,
    "lastCountedAt" TIMESTAMP(3),
    "reorderLevel" INTEGER NOT NULL,
    "supplier" TEXT,
    "cost" DECIMAL(65,30),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Drug_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PharmacyDispense" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "encounterId" TEXT NOT NULL,
    "drugId" TEXT NOT NULL,
    "quantityDispensed" INTEGER NOT NULL,
    "batchNumber" TEXT NOT NULL,
    "expiryDate" TIMESTAMP(3) NOT NULL,
    "dateDispensed" TIMESTAMP(3) NOT NULL,
    "dispensedBy" TEXT NOT NULL,
    "instructions" TEXT,
    "assignedAt" TIMESTAMP(3) NOT NULL,
    "administered" BOOLEAN NOT NULL DEFAULT false,
    "returned" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PharmacyDispense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NutritionRecord" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "muac" DECIMAL(65,30),
    "muacColor" "MuhcColor",
    "measurementDate" TIMESTAMP(3) NOT NULL,
    "weight" DECIMAL(65,30),
    "weightDate" TIMESTAMP(3),
    "samMamStatus" TEXT,
    "enrollmentDate" TIMESTAMP(3),
    "targetWeightGain" DECIMAL(65,30),
    "currentWeightGain" DECIMAL(65,30),
    "rutfDispensed" BOOLEAN NOT NULL DEFAULT false,
    "rusfDispensed" BOOLEAN NOT NULL DEFAULT false,
    "rutfDate" TIMESTAMP(3),
    "lastVisitDate" TIMESTAMP(3) NOT NULL,
    "daysSinceLastVisit" INTEGER NOT NULL,
    "defaulterStatus" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "NutritionRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MHPSSNote" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "clinicianId" TEXT NOT NULL,
    "sessionDate" TIMESTAMP(3) NOT NULL,
    "sessionType" TEXT NOT NULL,
    "focusArea" TEXT NOT NULL,
    "notes" JSONB NOT NULL,
    "riskLevel" TEXT NOT NULL,
    "safetyPlan" JSONB,
    "isConfidential" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MHPSSNote_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BillingRecord" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "encounterId" TEXT NOT NULL,
    "visitType" TEXT NOT NULL,
    "tokenFee" DECIMAL(65,30) NOT NULL,
    "tokenStatus" TEXT NOT NULL,
    "paymentMethod" TEXT,
    "invoiceNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BillingRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemSetting" (
    "key" TEXT NOT NULL,
    "value" TEXT,
    "type" TEXT NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemSetting_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "ICD11Code" (
    "id" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "titleEnglish" TEXT NOT NULL,
    "titleSwahili" TEXT,
    "titleSomali" TEXT,
    "titleArabic" TEXT,
    "category" TEXT NOT NULL,
    "synonyms" JSONB NOT NULL,
    "isNotifiable" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ICD11Code_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Referral" (
    "id" TEXT NOT NULL,
    "fromFacility" TEXT NOT NULL,
    "toFacility" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "encounterId" TEXT NOT NULL,
    "referralType" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "urgency" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "dateCreated" TIMESTAMP(3) NOT NULL,
    "dateUpdated" TIMESTAMP(3),
    "returnedBy" TEXT,
    "returnReason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Referral_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" TEXT NOT NULL,
    "entityType" TEXT NOT NULL,
    "entityId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "details" JSONB NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ipAddress" TEXT,
    "userAgent" TEXT,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PatientPhoto" (
    "id" TEXT NOT NULL,
    "patientId" TEXT NOT NULL,
    "imageUrl" TEXT NOT NULL,
    "capturedAt" TIMESTAMP(3) NOT NULL,
    "capturedBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PatientPhoto_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Household" (
    "id" TEXT NOT NULL,
    "householdCode" TEXT NOT NULL,
    "blockNumber" TEXT NOT NULL,
    "plotNumber" TEXT NOT NULL,
    "zone" TEXT NOT NULL,
    "camp" TEXT NOT NULL,
    "totalMembers" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Household_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_department_idx" ON "User"("department");

-- CreateIndex
CREATE INDEX "User_email_idx" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "Patient_uniqueHealthId_key" ON "Patient"("uniqueHealthId");

-- CreateIndex
CREATE INDEX "Patient_uniqueHealthId_idx" ON "Patient"("uniqueHealthId");

-- CreateIndex
CREATE INDEX "Patient_householdCode_idx" ON "Patient"("householdCode");

-- CreateIndex
CREATE INDEX "Patient_searchVector_idx" ON "Patient"("searchVector");

-- CreateIndex
CREATE UNIQUE INDEX "ConsultationAppointment_encounterId_key" ON "ConsultationAppointment"("encounterId");

-- CreateIndex
CREATE INDEX "ConsultationAppointment_clinicianId_status_scheduledAt_idx" ON "ConsultationAppointment"("clinicianId", "status", "scheduledAt");

-- CreateIndex
CREATE INDEX "ConsultationAppointment_assignedById_status_idx" ON "ConsultationAppointment"("assignedById", "status");

-- CreateIndex
CREATE INDEX "ConsultationAppointment_patientId_idx" ON "ConsultationAppointment"("patientId");

-- CreateIndex
CREATE INDEX "Encounter_patientId_idx" ON "Encounter"("patientId");

-- CreateIndex
CREATE INDEX "Encounter_encounterType_idx" ON "Encounter"("encounterType");

-- CreateIndex
CREATE INDEX "Encounter_encounterDateTime_idx" ON "Encounter"("encounterDateTime");

-- CreateIndex
CREATE INDEX "LabOrder_encounterId_idx" ON "LabOrder"("encounterId");

-- CreateIndex
CREATE INDEX "LabOrder_testName_idx" ON "LabOrder"("testName");

-- CreateIndex
CREATE INDEX "LabOrder_isCriticalValue_idx" ON "LabOrder"("isCriticalValue");

-- CreateIndex
CREATE INDEX "BillingCatalogItem_category_isActive_idx" ON "BillingCatalogItem"("category", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "BillingCatalogItem_category_itemName_key" ON "BillingCatalogItem"("category", "itemName");

-- CreateIndex
CREATE UNIQUE INDEX "PharmacyPayment_appointmentId_key" ON "PharmacyPayment"("appointmentId");

-- CreateIndex
CREATE INDEX "Drug_kelemCode_idx" ON "Drug"("kelemCode");

-- CreateIndex
CREATE INDEX "Drug_expiryDate_idx" ON "Drug"("expiryDate");

-- CreateIndex
CREATE INDEX "Drug_category_idx" ON "Drug"("category");

-- CreateIndex
CREATE INDEX "NutritionRecord_patientId_idx" ON "NutritionRecord"("patientId");

-- CreateIndex
CREATE INDEX "NutritionRecord_muacColor_idx" ON "NutritionRecord"("muacColor");

-- CreateIndex
CREATE INDEX "NutritionRecord_defaulterStatus_idx" ON "NutritionRecord"("defaulterStatus");

-- CreateIndex
CREATE UNIQUE INDEX "SystemSetting_key_key" ON "SystemSetting"("key");

-- CreateIndex
CREATE INDEX "AuditLog_entityType_entityId_idx" ON "AuditLog"("entityType", "entityId");

-- CreateIndex
CREATE INDEX "AuditLog_timestamp_idx" ON "AuditLog"("timestamp");

-- CreateIndex
CREATE UNIQUE INDEX "Household_householdCode_key" ON "Household"("householdCode");

-- CreateIndex
CREATE INDEX "Household_householdCode_idx" ON "Household"("householdCode");

-- AddForeignKey
ALTER TABLE "ConsultationAppointment" ADD CONSTRAINT "ConsultationAppointment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsultationAppointment" ADD CONSTRAINT "ConsultationAppointment_clinicianId_fkey" FOREIGN KEY ("clinicianId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsultationAppointment" ADD CONSTRAINT "ConsultationAppointment_assignedById_fkey" FOREIGN KEY ("assignedById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ConsultationAppointment" ADD CONSTRAINT "ConsultationAppointment_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "Encounter"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Encounter" ADD CONSTRAINT "Encounter_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Prescription" ADD CONSTRAINT "Prescription_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "Encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LabOrder" ADD CONSTRAINT "LabOrder_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "Encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PharmacyPayment" ADD CONSTRAINT "PharmacyPayment_appointmentId_fkey" FOREIGN KEY ("appointmentId") REFERENCES "ConsultationAppointment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PharmacyDispense" ADD CONSTRAINT "PharmacyDispense_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PharmacyDispense" ADD CONSTRAINT "PharmacyDispense_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "Encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PharmacyDispense" ADD CONSTRAINT "PharmacyDispense_drugId_fkey" FOREIGN KEY ("drugId") REFERENCES "Drug"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "NutritionRecord" ADD CONSTRAINT "NutritionRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MHPSSNote" ADD CONSTRAINT "MHPSSNote_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MHPSSNote" ADD CONSTRAINT "MHPSSNote_clinicianId_fkey" FOREIGN KEY ("clinicianId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingRecord" ADD CONSTRAINT "BillingRecord_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BillingRecord" ADD CONSTRAINT "BillingRecord_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "Encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Referral" ADD CONSTRAINT "Referral_encounterId_fkey" FOREIGN KEY ("encounterId") REFERENCES "Encounter"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PatientPhoto" ADD CONSTRAINT "PatientPhoto_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Patient"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

