/**
 * Conflict Resolution Logic for Afya_Kakuma EMR Sync
 * 
 * Strategies:
 * 1. Last-Write-Wins (LWW) - for most non-critical data
 * 2. Manual Review Queue - for critical clinical data
 * 3. Field-level merging - for specific fields like MUAC measurements
 * 4. Timestamp-based - using server timestamps when available
 */

// Conflict resolution strategies exported from queue.js
// This file provides additional resolution methods

/**
 * Merge MUAC measurements from multiple entries
 * Takes the most recent valid measurement
 * @param {Array} existing - Existing MUAC records
 * @param {Array} incoming - New MUAC records
 * @returns {Object} Merged result with latest valid measurement
 */
export const mergeMUAC = (existing, incoming) => {
  const allRecords = [...existing, ...incoming].filter(
    record => record.muac !== null && record.muac !== undefined
  );

  if (allRecords.length === 0) {
    return { status: 'no-data', muac: null, color: null };
  }

  // Sort by measurement date, most recent first
  allRecords.sort((a, b) => {
    const aDate = new Date(a.measurementDate || a.timestamp).getTime();
    const bDate = new Date(b.measurementDate || b.timestamp).getTime();
    return bDate - aDate; // Descending order
  });

  const latest = allRecords[0];
  const muac = latest.muac;
  
  // Determine color code
  let color;
  if (muac < 115) color = 'Red';
  else if (muac < 125) color = 'Yellow';
  else color = 'Green';

  return {
    status: 'success',
    muac,
    color,
    measurementDate: latest.measurementDate,
  };
};

/**
 * Merge vital signs - takes the most recent set
 * @param {Array} existing - Existing vital signs
 * @param {Array} incoming - New vital signs
 * @returns {Object} Merged vital signs
 */
export const mergeVitalSigns = (existing, incoming) => {
  const allSignals = [...existing, ...incoming].filter(
    signal => signal.timestamp
  );

  if (allSignals.length === 0) {
    return { status: 'no-data' };
  }

  // Sort by timestamp, most recent first
  allSignals.sort((a, b) => {
    const aTime = new Date(a.timestamp).getTime();
    const bTime = new Date(b.timestamp).getTime();
    return bTime - aTime; // Descending order
  });

  const latest = allSignals[0];

  // Merge all vital sign fields from latest record
  const merged = {
    temperature: latest.temperature,
    heartRate: latest.heartRate,
    respiratoryRate: latest.respiratoryRate,
    bloodPressureSystolic: latest.bloodPressureSystolic,
    bloodPressureDiastolic: latest.bloodPressureDiastolic,
    oxygenSaturation: latest.oxygenSaturation,
    painScore: latest.painScore,
    timestamp: latest.timestamp,
  };

  return { status: 'success', data: merged };
};

/**
 * Merge encounter data - prioritize more detailed/or newer encounters
 * @param {Object} existing - Existing encounter
 * @param {Object} incoming - Incoming encounter
 * @returns {Object} Merged encounter
 */
export const mergeEncounters = (existing, incoming) => {
  // If incoming has a later date, use it
  const existingDate = new Date(existing.encounterDateTime).getTime();
  const incomingDate = new Date(incoming.encounterDateTime).getTime();

  if (incomingDate > existingDate) {
    // Incoming is more recent - merge fields, preferring incoming non-empty values
    const merged = { ...existing, ...incoming };
    // Ensure we don't lose critical existing data
    if (!merged.subjective && existing.subjective) {
      merged.subjective = existing.subjective;
    }
    if (!merged.assessment && existing.assessment) {
      merged.assessment = existing.assessment;
    }
    if (!merged.plan && existing.plan) {
      merged.plan = existing.plan;
    }
    return { status: 'accept', data: merged };
  }

  return { status: 'reject', data: existing };
};

/**
 * Resolve prescription conflicts
 * Critical for medication safety - never LWW for prescriptions
 * @param {Array} existing - Existing prescriptions
 * @param {Array} incoming - Incoming prescriptions
 * @returns {Object} Resolution result
 */
export const resolvePrescriptionConflict = (existing, incoming) => {
  // Find matching prescriptions by drug name
  const existingRx = existing.find(r => r.drugName === incoming.drugName);
  const incomingRx = incoming.find(r => r.drugName === existing.drugName);

  if (existingRx && incomingRx) {
    // Both exist - check for differences in dosage, frequency, etc.
    const differences = {
      dosage: existingRx.dosage !== incomingRx.dosage,
      frequency: existingRx.frequency !== incomingRx.frequency,
      duration: existingRx.duration !== incomingRx.duration,
    };

    if (Object.values(differences).some(d => d)) {
      // There are differences - require manual review
      return {
        status: 'conflict',
        message: 'Prescription conflict detected - dosage, frequency or duration differs',
        requiresManualReview: true,
      };
    }
  }

  // No conflict or only one version exists - LWW by timestamp
  const existingTime = new Date(existingRx?.updatedAt || 0).getTime();
  const incomingTime = new Date(incomingRx?.updatedAt || 0).getTime();

  if (incomingTime > existingTime) {
    return { status: 'accept', data: incomingRx };
  }

  return { status: 'reject', data: existingRx };
};

/**
 * Export all conflict resolution methods
 */
export default {
  mergeMUAC,
  mergeVitalSigns,
  mergeEncounters,
  resolvePrescriptionConflict,
};