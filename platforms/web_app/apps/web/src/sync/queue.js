/**
 * Sync Engine for Afya_Kakuma EMR/HMS
 * Handles offline-first data storage via IndexedDB and sync with Node.js backend
 * Uses Dexie.js for IndexedDB wrapper and a mutation queue for offline actions
 */

import Dexie from 'dexie';

// Define the local database schema
class AfyaKakumaDB extends Dexie {
  patients;
  encounters;
  prescriptions;
  labOrders;
  nutritionRecords;
  pharmacyDispenses;
  mhpssNotes;
  auditLogs;
  photos;

  constructor() {
    super('AfyaKakumaDB');
    this.version(1).stores({
      patients: '++id, uniqueHealthId, firstName, lastName, status',
      encounters: '++id, patientId, encounterType, encounterDateTime',
      prescriptions: '++id, encounterId, drugName, dispensed',
      labOrders: '++id, encounterId, testName, status, isCriticalValue',
      nutritionRecords: '++id, patientId, muacColor, defaulterStatus',
      pharmacyDispenses: '++id, patientId, drugId, batchNumber, expiryDate',
      mhpssNotes: '++id, patientId, clinicianId, focusArea, riskLevel, isConfidential',
      auditLogs: '++id, entityType, entityId, action, timestamp',
      photos: '++id, patientId, imageUrl, capturedAt',
    });
  }
}

export const db = new AfyaKakumaDB();

// Mutation queue for offline actions
// When user performs an action offline, it's added to this queue
// and synced when internet connection is restored

export class MutationQueue {
  constructor() {
    this.queue = new Map(); // id -> mutation
    this.syncInProgress = false;
    this.isOnline = navigator.onLine;
  }

  // Add a mutation to the queue
  async add(mutation) {
    const id = `mut-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const mut = {
      id,
      type: mutation.type,
      path: mutation.path,
      method: mutation.method || 'POST',
      body: mutation.body,
      timestamp: new Date().toISOString(),
      retries: 0,
      maxRetries: 3,
    };

    this.queue.set(id, mut);
    await this.persistQueue();

    // If online, try to sync immediately
    if (this.isOnline) {
      await this.sync();
    }

    return id;
  }

  // Get all pending mutations
  getAll() {
    return Array.from(this.queue.values()).filter(m => m.retries < m.maxRetries);
  }

  // Sync mutations with backend
  async sync() {
    if (this.syncInProgress) return;
    this.syncInProgress = true;

    const mutations = this.getAll();
    if (mutations.length === 0) {
      this.syncInProgress = false;
      return;
    }

    for (const mutation of mutations) {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}${mutation.path}`, {
          method: mutation.method,
          headers: {
            'Content-Type': 'application/json',
            ...(mutation.headers || {}),
          },
          body: mutation.body ? JSON.stringify(mutation.body) : undefined,
        });

        if (response.ok) {
          // Mutation successful - remove from queue
          this.queue.delete(mutation.id);
          await this.persistQueue();
          mutation.retries = 0;
        } else {
          throw new Error(`HTTP ${response.status}`);
        }
      } catch (error) {
        // Handle error - increment retries
        mutation.retries += 1;
        console.error(`Sync attempt ${mutation.retries} failed for ${mutation.id}:`, error);

        if (mutation.retries >= mutation.maxRetries) {
          // Max retries reached - mark as failed for manual review
          mutation.status = 'failed';
          console.error(`Mutation ${mutation.id} failed after ${mutation.maxRetries} retries`);
        }

        await this.persistQueue();
      }
    }

    this.syncInProgress = false;
  }

  // Persist queue to IndexedDB
  async persistQueue() {
    // Store the queue in the database
    await db.mutations.clear();
    const mutations = this.getAll();
    for (const mut of mutations) {
      await db.mutations.add({
        id: mut.id,
        type: mut.type,
        path: mut.path,
        method: mut.method,
        body: mut.body,
        timestamp: mut.timestamp,
        retries: mut.retries,
      });
    }
  }

  // Check if online
  checkOnlineStatus() {
    this.isOnline = navigator.onLine;
    if (this.isOnline) {
      this.sync();
    }
  }
}

export const mutationQueue = new MutationQueue();

// Initialize event listeners for online/offline
export const initSync = () => {
  window.addEventListener('online', () => {
    mutationQueue.checkOnlineStatus();
  });

  window.addEventListener('offline', () => {
    // User is now offline - queue mutations locally
    // The UI should already be storing data in IndexedDB
    console.log('System entering offline mode - mutations will be queued locally');
  });
};

// Get a patient from local DB (offline-capable)
export const getPatient = async (patientId: string) => {
  return await db.patients.get(patientId);
};

// Get all patients from local DB (offline-capable)
export const getAllPatients = async () => {
  return await db.patients.toArray();
};

// Save a patient to local DB
export const savePatient = async (patientData) => {
  return await db.patients.add(patientData);
};

// Save an encounter to local DB
export const saveEncounter = async (encounterData) => {
  return await db.encounters.add(encounterData);
};

// Save a prescription to local DB
export const savePrescription = async (prescriptionData) => {
  return await db.prescriptions.add(prescriptionData);
};

// Save lab result to local DB
export const saveLabResult = async (labData) => {
  return await db.labOrders.add(labData);
};

// Save nutrition record to local DB
export const saveNutritionRecord = async (nutritionData) => {
  return await db.nutritionRecords.add(nutritionData);
};

// Save pharmacy dispense to local DB
export const savePharmacyDispense = async (dispenseData) => {
  return await db.pharmacyDispenses.add(dispenseData);
};

// Save MHPSS note to local DB
export const saveMHPSSNote = async (noteData) => {
  return await db.mhpssNotes.add(noteData);
};

// Add audit log entry
export const addAuditLog = async (entityType, entityId, action, details = {}) => {
  await db.auditLogs.add({
    entityType,
    entityId,
    action,
    details,
    timestamp: new Date().toISOString(),
  });
};

// Conflict resolution - simple last-write-wins for non-critical data
export const resolveConflict = (existing, incoming, isCritical = false) => {
  if (isCritical) {
    // For critical data (e.g., medication administration, critical lab values)
    // Require manual review
    return {
      status: 'conflict',
      message: 'Data conflict detected - manual review required for critical data',
    };
  }

  // Last-write-wins for non-critical data
  const existingTime = new Date(existing.updatedAt || existing.timestamp).getTime();
  const incomingTime = new Date(incoming.updatedAt || incoming.timestamp).getTime();

  if (incomingTime > existingTime) {
    return { status: 'accept', data: incoming };
  }
  return { status: 'reject', data: existing };
};

// Export default for use as module
export default {
  db,
  mutationQueue,
  initSync,
  getPatient,
  getAllPatients,
  savePatient,
  saveEncounter,
  savePrescription,
  saveLabResult,
  saveNutritionRecord,
  savePharmacyDispense,
  saveMHPSSNote,
  addAuditLog,
  resolveConflict,
};