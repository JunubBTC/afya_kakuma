import create from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { db, mutationQueue, initSync } from '../sync/queue';
import { resolveConflict } from '../sync/resolver';

// Store interfaces
export type PatientFormState = {
  firstName: string;
  lastName: string;
  preferredName: string;
  sex: 'Male' | 'Female';
  dateOfBirth: string;
  age: number | null;
  phoneNumber: string;
  nextOfKin: string;
  nextOfKinPhone: string;
  householdCode: string;
  identitySource: string;
  identityNumber: string;
  photoUrl: string | null;
  uniqueHealthId: string;
  status: 'Active' | 'Inactive';
};

export type StoreState = {
  // Patient state
  currentPatient: PatientFormState | null;
  patients: PatientFormState[];
  searchResults: PatientFormState[];
  loading: boolean;
  error: string | null;

  // Sync state
  isOnline: boolean;
  syncStatus: 'idle' | 'syncing' | 'error' | 'offline';
  lastSync: Date | null;

  // UI state
  notifications: Notification[];
  currentView: 'registration' | 'patient-chart' | 'triage' | 'clinical' | 'pharmacy' | 'nutrition' | 'laboratory';

  // Actions
  setCurrentPatient: (patient: PatientFormState | null) => void;
  setPatients: (patients: PatientFormState[]) => void;
  addPatient: (patient: PatientFormState) => void;
  updatePatient: (id: string, updates: Partial<PatientFormState>) => void;
  removePatient: (id: string) => void;
  setSearchResults: (results: PatientFormState[]) => void;
  addSearchResult: (result: PatientFormState) => void;
  clearSearchResults: () => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setOnlineStatus: (isOnline: boolean) => void;
  setSyncStatus: (status: 'idle' | 'syncing' | 'error' | 'offline') => void;
  setLastSync: (date: Date | null) => void;
  addNotification: (notification: Notification) => void;
  removeNotification: (id: string) => void;
  setCurrentView: (view: StoreState['currentView']) => void;
  performFuzzySearch: (term: string) => Promise<void>;
};

export type Notification = {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
};

// Create store with persistence (localStorage for session, IndexedDB for offline)
export const useStore = create<StoreState>()(
  persist(
    (set, get) => ({
      // Initial state
      currentPatient: null,
      patients: [],
      searchResults: [],
      loading: false,
      error: null,
      isOnline: navigator.onLine,
      syncStatus: 'idle',
      lastSync: null,
      notifications: [],
      currentView: 'registration',

      // Patient actions
      setCurrentPatient: (patient) =>
        set({ currentPatient: patient }),

      setPatients: (patients) => set({ patients }),

      addPatient: async (patient) => {
        try {
          // Save to local IndexedDB first (offline-first)
          const savedPatient = await db.savePatient(patient);

          // Add to mutation queue for sync
          await mutationQueue.add({
            type: 'patient-registration',
            path: '/api/patients',
            method: 'POST',
            body: { ...patient, id: savedPatient.id },
          });

          // Update local state
          set(state => ({
            patients: [...state.patients, { ...patient, id: savedPatient.id }],
            currentPatient: { ...patient, id: savedPatient.id },
          }));

          // Add audit log
          await db.addAuditLog('Patient', savedPatient.id, 'CREATE', {
            action: 'Patient registration',
            timestamp: new Date().toISOString(),
          });

          return savedPatient;
        } catch (error) {
          console.error('Error adding patient:', error);
          set({ error: 'Failed to add patient' });
          throw error;
        }
      },

      updatePatient: async (id, updates) => {
        try {
          // Update in local DB
          await db.patients.update(id, updates);

          // Add to sync queue
          await mutationQueue.add({
            type: 'patient-update',
            path: `/api/patients/${id}`,
            method: 'PUT',
            body: { ...updates, id },
          });

          // Update local state
          set(state => ({
            patients: state.patients.map(p => (p.id === id ? { ...p, ...updates } : p)),
            currentPatient: state.currentPatient?.id === id ? { ...state.currentPatient, ...updates } : state.currentPatient,
          }));

          // Add audit log
          await db.addAuditLog('Patient', id, 'UPDATE', {
            action: 'Patient data update',
            fieldsUpdated: Object.keys(updates),
            timestamp: new Date().toISOString(),
          });

          return true;
        } catch (error) {
          console.error('Error updating patient:', error);
          set({ error: 'Failed to update patient' });
          throw error;
        }
      },

      removePatient: async (id) => {
        try {
          await db.patients.delete(id);
          set(state => ({
            patients: state.patients.filter(p => p.id !== id),
            currentPatient: state.currentPatient?.id === id ? null : state.currentPatient,
          }));
        } catch (error) {
          console.error('Error removing patient:', error);
        }
      },

      // Search actions
      setSearchResults: (results) => set({ searchResults: results }),

      addSearchResult: (result) =>
        set(state => ({
          searchResults: [...state.searchResults, result],
        })),

      clearSearchResults: () => set({ searchResults: [] }),

      // Loading/error
      setLoading: (loading) => set({ loading }),

      setError: (error) => set({ error }),

      // Online/offline status
      setOnlineStatus: (isOnline) =>
        set({ isOnline }, false, 'ONLINE_STATUS'),

      setSyncStatus: (syncStatus) => set({ syncStatus }),

      setLastSync: (lastSync) => set({ lastSync }),

      // Notification actions
      addNotification: (notification) => {
        const id = `notif-${Date.now()}`;
        set(state => ({
          notifications: [...state.notifications, { ...notification, id }],
        }));

        // Auto-remove after duration
        if (notification.duration) {
          setTimeout(() => {
            set(state => state.notifications.filter(n => n.id !== id));
          }, notification.duration);
        }
      },

      removeNotification: (id) =>
        set(state => state.notifications.filter(n => n.id !== id)),

      // Current view
      setCurrentView: (view) => set({ currentView: view }),

      // Fuzzy search
      performFuzzySearch: async (term) => {
        if (term.length < 2) {
          get().clearSearchResults();
          return;
        }

        set({ loading: true, error: null });

        try {
          // First check local DB for matching patients
          const allPatients = await db.getAllPatients();
          const termLower = term.toLowerCase();

          const results = allPatients.filter(
            patient =>
              patient.firstName.toLowerCase().includes(termLower) ||
              patient.lastName.toLowerCase().includes(termLower) ||
              patient.uniqueHealthId.toLowerCase().includes(termLower) ||
              (patient.nextOfKin && patient.nextOfKin.toLowerCase().includes(termLower))
          );

          set({ searchResults: results, loading: false });
        } catch (error) {
          console.error('Fuzzy search error:', error);
          set({ error: 'Search failed', loading: false });
        }
      },
    }),
    {
      // Persistence configuration
      name: 'afya-kakuma-storage',
      storage: createJSONStorage(() => localStorage),
      // Only persist non-sensitive data
      partialize: (state) => ({
        patients: state.patients,
        currentPatient: state.currentPatient,
        searchResults: state.searchResults,
        currentView: state.currentView,
        notifications: state.notifications,
      }),
      // Rehydrate after restart
      onRehydrateStorage: () => state => {
        if (state) {
          initSync();
        }
      },
    }
  )
);