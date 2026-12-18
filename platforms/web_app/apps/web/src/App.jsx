import { useEffect, useMemo, useState } from 'react';
import { signIn, signOut, useSession } from 'next-auth/react';
import './App.css';

const departments = [
  { id: 'registration', label: 'Registration', group: 'Front desk' },
  { id: 'consultation', label: 'Consultation rooms', group: 'Outpatient' },
  { id: 'laboratory', label: 'Laboratory', group: 'Outpatient' },
  { id: 'pharmacy', label: 'Pharmacy', group: 'Outpatient' },
  { id: 'emergency', label: 'Emergency', group: 'Outpatient' },
  { id: 'maternity', label: 'Maternity', group: 'Inpatient' },
  { id: 'pediatric', label: 'Pediatric ward', group: 'Inpatient' },
  { id: 'male-ward', label: 'Male ward', group: 'Inpatient' },
  { id: 'female-ward', label: 'Female ward', group: 'Inpatient' },
  { id: 'theatre', label: 'Theatre', group: 'Specialist services' },
  { id: 'radiology', label: 'Radiology', group: 'Specialist services' },
  { id: 'nutrition', label: 'Nutrition', group: 'Specialist services' },
  { id: 'mental-health', label: 'Mental health', group: 'Specialist services' },
  { id: 'dental', label: 'Dental', group: 'Specialist services' },
  { id: 'anc', label: 'Antenatal clinic', group: 'Specialist services' },
  { id: 'reporting', label: 'Reporting', group: 'Administration' },
  { id: 'all', label: 'All departments', group: 'Administration' },
];

const rooms = Array.from({ length: 7 }, (_, index) => `Room ${index + 1}`);
const staffRoles = ['CHW', 'Clinician', 'Pharmacist', 'LabTechnician', 'Nutritionist', 'MHPSCounselor', 'HMISClerk', 'WardNurse', 'SupplyChainOfficer', 'CampHealthCoordinator', 'Admin'];
const staffDepartments = {
  CHW: ['registration'],
  Clinician: ['consultation'],
  Pharmacist: ['pharmacy'],
  LabTechnician: ['laboratory'],
  Nutritionist: ['nutrition'],
  MHPSCounselor: ['mental-health'],
  HMISClerk: ['reporting'],
  WardNurse: ['maternity', 'pediatric', 'male-ward', 'female-ward'],
  SupplyChainOfficer: ['pharmacy'],
  CampHealthCoordinator: ['all'],
  Admin: ['admin'],
};
const symptomOptions = [
  'Fever or chills',
  'Headache',
  'Cough',
  'Difficulty breathing',
  'Chest pain',
  'Abdominal pain',
  'Vomiting',
  'Diarrhea',
  'Fatigue or weakness',
  'Painful urination',
  'Skin rash',
  'Muscle or joint pain',
];
const symptomTestSuggestions = {
  'Fever or chills': ['Malaria RDT', 'Blood Smear microscopy'],
  'Fatigue or weakness': ['CBC (Complete Blood Count)'],
  'Painful urination': ['Urinalysis'],
};
const storageKey = 'afya-hospital-flow-v1';
const appVersion = 'v2.0.0'; // Update this when making breaking changes
const versionKey = 'afya-app-version';

const createPrescriptionLine = () => ({
  catalogItemId: '',
  drugName: '',
  dosage: '',
  frequency: '',
  route: 'Oral',
  duration: '',
  quantity: 1,
  instructions: '',
});
const formatKES = (amount) => amount === null || amount === undefined
  ? 'Price not set'
  : new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES' }).format(Number(amount));

function readPatients() {
  try {
    // Check version and clear if outdated
    const storedVersion = localStorage.getItem(versionKey);
    if (storedVersion !== appVersion) {
      console.log(`Version mismatch: ${storedVersion} -> ${appVersion}. Clearing local data.`);
      localStorage.clear();
      localStorage.setItem(versionKey, appVersion);
      return [];
    }

    const storedPatients = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return Array.isArray(storedPatients)
      ? storedPatients.map((patient) => patient.department === 'triage'
        ? { ...patient, department: 'registration' }
        : patient)
      : [];
  } catch {
    return [];
  }
}

function App() {
  const { data: session, status: authStatus, update } = useSession();
  const [patients, setPatients] = useState(readPatients);
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [selectedId, setSelectedId] = useState(null);
  const [showRegistration, setShowRegistration] = useState(false);
  const [showStaffModal, setShowStaffModal] = useState(false);
  const [showBillingCatalog, setShowBillingCatalog] = useState(false);
  const [staffAccounts, setStaffAccounts] = useState([]);
  const [staffError, setStaffError] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [editingStaff, setEditingStaff] = useState(null);
  const [passwordStaff, setPasswordStaff] = useState(null);
  const [staffActionPending, setStaffActionPending] = useState(false);
  const [passwordPending, setPasswordPending] = useState(false);
  const [catalogItems, setCatalogItems] = useState([]);
  const [catalogError, setCatalogError] = useState('');
  const [catalogPending, setCatalogPending] = useState(false);
  const [catalogName, setCatalogName] = useState('');
  const [catalogCategory, setCatalogCategory] = useState('Medicine');
  const [catalogPrice, setCatalogPrice] = useState('');
  const [editingCatalogItem, setEditingCatalogItem] = useState(null);
  const [pharmacyPaymentMethod, setPharmacyPaymentMethod] = useState('Cash');
  const [billingReport, setBillingReport] = useState({ items: [], totalCharges: 0, unpricedCount: 0 });
  const [billingError, setBillingError] = useState('');
  const [clinicians, setClinicians] = useState([]);
  const [selectedClinicianId, setSelectedClinicianId] = useState('');
  const [cliniciansLoading, setCliniciansLoading] = useState(false);
  const [cliniciansError, setCliniciansError] = useState('');
  const [registrationError, setRegistrationError] = useState('');
  const [registrationPending, setRegistrationPending] = useState(false);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [symptomNotes, setSymptomNotes] = useState('');
  const [symptomSavePending, setSymptomSavePending] = useState(false);
  const [labOrderError, setLabOrderError] = useState('');
  const [labOrderPending, setLabOrderPending] = useState(false);
  const [selectedLabTests, setSelectedLabTests] = useState([]);
  const [newStaffRole, setNewStaffRole] = useState('Clinician');
  const [newStaffDepartment, setNewStaffDepartment] = useState('consultation');
  const [notice, setNotice] = useState('');
  const [labResult, setLabResult] = useState({});
  const [prescriptionLines, setPrescriptionLines] = useState([createPrescriptionLine()]);
  const [prescriptionPending, setPrescriptionPending] = useState(false);
  const [prescriptionError, setPrescriptionError] = useState('');
  const [routeDepartment, setRouteDepartment] = useState('radiology');
  const [admitWard, setAdmitWard] = useState('male-ward');
  const user = session?.user;
  
  console.log('[APP] Session user:', user);
  console.log('[APP] Auth status:', authStatus);
  
  const isAdmin = user?.role === 'Admin';
  const isDoctor = user?.role === 'Clinician';
  const isLabTech = user?.role === 'LabTechnician';
  const isPharmacist = user?.role === 'Pharmacist';
  const isCHW = user?.role === 'CHW' || user?.role === 'TriageNurse';
  const canViewBilling = ['Admin', 'Pharmacist', 'LabTechnician', 'HMISClerk', 'CampHealthCoordinator'].includes(user?.role);
  const userDepartment = user?.role === 'CampHealthCoordinator'
    ? 'all'
    : user?.role === 'TriageNurse' || user?.role === 'CHW'
      ? 'registration'
      : isDoctor
        ? 'doctor-outpatients'
        : isLabTech
          ? 'lab-pending'
          : isPharmacist
            ? 'pharmacy-pending'
            : user?.department || 'consultation';
            
  console.log('[APP] User role:', user?.role);
  console.log('[APP] User department:', userDepartment);
  console.log('[APP] Is CHW:', isCHW);
  const currentDepartment = isAdmin 
    ? 'admin-dashboard' 
    : (isDoctor && departmentFilter.startsWith('doctor-')) 
      ? departmentFilter 
      : (isLabTech && departmentFilter.startsWith('lab-'))
        ? departmentFilter
        : (isPharmacist && departmentFilter.startsWith('pharmacy-'))
          ? departmentFilter
          : userDepartment;

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(patients));
    localStorage.setItem(versionKey, appVersion);
  }, [patients]);

  useEffect(() => {
    // Force version check on mount
    const storedVersion = localStorage.getItem(versionKey);
    if (storedVersion && storedVersion !== appVersion) {
      console.log(`App updated: ${storedVersion} -> ${appVersion}. Reloading to apply changes.`);
      localStorage.clear();
      localStorage.setItem(versionKey, appVersion);
      window.location.reload();
    } else if (!storedVersion) {
      localStorage.setItem(versionKey, appVersion);
    }
  }, []);

  useEffect(() => {
    if (user && !isAdmin) setDepartmentFilter(userDepartment);
  }, [user?.id, isAdmin, userDepartment]);

  useEffect(() => {
    if (!user || !['CHW', 'TriageNurse'].includes(user.role)) return undefined;
    let active = true;
    setCliniciansLoading(true);
    setCliniciansError('');

    async function loadClinicians() {
      try {
        const response = await fetch('/api/clinicians');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load clinicians');
        if (!active) return;
        setClinicians(data.clinicians);
        setSelectedClinicianId((current) => data.clinicians.some((clinician) => clinician.id === current)
          ? current
          : data.clinicians[0]?.id || '');
        if (data.clinicians.length === 0) setCliniciansError('No active clinicians are available. Ask an administrator to create a clinician account.');
      } catch (error) {
        if (active) setCliniciansError(error.message || 'Authentication service is unavailable');
      } finally {
        if (active) setCliniciansLoading(false);
      }
    }

    loadClinicians();
    return () => { active = false; };
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!user || !['CHW', 'TriageNurse', 'Clinician'].includes(user.role)) return undefined;
    let active = true;

    async function loadConsultations() {
      try {
        const response = await fetch('/api/consultations');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load consultation queue');

        const assignedPatients = data.appointments
          .filter(appointment => {
            // Exclude patients that are currently in laboratory (LabRequested but not LabCompleted)
            if (user.role === 'Clinician' && appointment.status === 'LabRequested') {
              return false;
            }
            return true;
          })
          .map((appointment) => {
          const assignedAt = new Date(appointment.scheduledAt).toISOString();
          const doctor = appointment.clinician.name || appointment.clinician.department || 'Clinician';
          const labOrders = appointment.encounter?.labOrders || [];
          const pendingLabOrders = labOrders.filter(order => order.status === 'Pending' || order.status === 'InProgress' || order.status === 'Ordered');
          const completedLabOrders = labOrders.filter(order => order.status === 'Completed' || order.status === 'Critical');
          
          // Determine patient department and status based on workflow stage
          let department = 'consultation';
          let status = 'Waiting for consultation';
          
          if (appointment.status === 'LabRequested') {
            // Patient is in laboratory
            department = 'laboratory';
            status = `In laboratory - ${pendingLabOrders.length} test${pendingLabOrders.length > 1 ? 's' : ''} pending`;
          } else if (appointment.status === 'LabCompleted') {
            // Lab complete, back in consultation for review
            department = 'consultation';
            status = `✓ ${completedLabOrders.length} lab result${completedLabOrders.length > 1 ? 's' : ''} ready for review`;
          } else if (appointment.status === 'PharmacyRequested') {
            department = 'pharmacy';
            status = '💊 Prescription sent to pharmacy';
          } else if (appointment.status === 'PharmacyCompleted') {
            department = 'pharmacy';
            status = '✓ Medicine dispensed - Visit complete';
          }
          
          return {
            id: appointment.patient.id,
            appointmentId: appointment.id,
            uniqueHealthId: appointment.patient.uniqueHealthId,
            name: `${appointment.patient.firstName} ${appointment.patient.lastName}`,
            age: appointment.patient.age,
            sex: appointment.patient.sex,
            complaint: appointment.presentingConcern,
            acuity: appointment.priority,
            department,
            status,
            doctor,
            clinicianId: appointment.clinician.id,
            room: appointment.room || '',
            symptoms: appointment.encounter?.symptoms || [],
            symptomNotes: appointment.encounter?.symptomNotes || '',
            labOrders: labOrders.map(order => ({
              id: order.id,
              testName: order.testName,
              status: order.status,
              result: order.resultValue === 'Pending' ? '' : order.resultValue || '',
              price: order.unitPrice,
            })),
            prescriptions: appointment.encounter?.prescriptions || [],
            createdAt: assignedAt,
            history: [{ label: `Assigned to ${doctor} for consultation`, time: assignedAt }],
          };
        });

        if (active) {
          setPatients((current) => {
            const existingAppointments = new Map(current
              .filter((patient) => patient.appointmentId)
              .map((patient) => [patient.appointmentId, patient]));
            const refreshedPatients = assignedPatients.map((patient) => ({
              ...existingAppointments.get(patient.appointmentId),
              ...patient,
            }));
            return [
              ...refreshedPatients,
              ...current.filter((patient) => !patient.appointmentId),
            ];
          });
        }
      } catch (error) {
        if (active) setNotice(error.message || 'Unable to load consultation queue');
      }
    }

    loadConsultations();
    const timer = window.setInterval(loadConsultations, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!user || !['Clinician', 'Pharmacist', 'LabTechnician'].includes(user.role)) return undefined;
    let active = true;

    async function loadBillingCatalog() {
      try {
        console.log('[CATALOG] Loading billing catalog...');
        const response = await fetch('/api/billing/catalog');
        const data = await response.json();
        console.log('[CATALOG] Response:', data);
        if (!response.ok) throw new Error(data.error || 'Unable to load prices');
        if (active) {
          setCatalogItems(data.items);
          setCatalogError('');
          console.log('[CATALOG] Loaded', data.items.length, 'items');
          console.log('[CATALOG] Medicines:', data.items.filter(i => i.category === 'Medicine').length);
          console.log('[CATALOG] Lab tests:', data.items.filter(i => i.category === 'Laboratory').length);
        }
      } catch (error) {
        console.error('[CATALOG] Error loading catalog:', error);
        if (active) setCatalogError(error.message || 'Unable to load billing catalogue');
      }
    }

    loadBillingCatalog();
    return () => { active = false; };
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!user || user.role !== 'LabTechnician') return undefined;
    let active = true;

    async function loadLabOrders() {
      try {
        const response = await fetch('/api/lab-orders');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load laboratory queue');

        // Group orders by encounter (patient visit)
        const ordersByEncounter = new Map();
        data.orders.forEach((order) => {
          const encounterId = order.encounterId;
          if (!ordersByEncounter.has(encounterId)) {
            ordersByEncounter.set(encounterId, []);
          }
          ordersByEncounter.get(encounterId).push(order);
        });
        
        // Create one patient entry per encounter with all their tests
        const pendingOrders = Array.from(ordersByEncounter.values()).map((orders) => {
          const firstOrder = orders[0];
          const encounter = firstOrder.encounter;
          const patient = encounter.patient;
          const doctor = encounter.consultationAppointment?.clinician?.name || 'Clinician';
          
          // Collect all tests for this patient
          const allTests = orders.map(o => ({
            id: o.id,
            testName: o.testName,
            status: o.status,
            unitPrice: o.unitPrice,
            resultValue: o.resultValue === 'Pending' ? '' : o.resultValue || '',
          }));
          
          return {
            id: encounter.id, // Use encounterId as unique ID
            labOrderId: firstOrder.id, // Keep first order ID for compatibility
            labOrders: allTests, // Array of all lab orders
            appointmentId: encounter.consultationAppointment?.id || '',
            patientId: patient.id,
            uniqueHealthId: patient.uniqueHealthId,
            name: `${patient.firstName} ${patient.lastName}`,
            age: patient.age,
            sex: patient.sex,
            complaint: encounter.subjective || '',
            acuity: firstOrder.priority,
            department: 'laboratory',
            status: firstOrder.status, // Use first order status for filtering
            doctor,
            clinicianId: encounter.consultationAppointment?.clinicianId || '',
            room: encounter.consultationAppointment?.room || '',
            symptoms: encounter.symptoms,
            symptomNotes: encounter.symptomNotes || '',
            labOrder: allTests.map(t => t.testName).join(', '), // All test names
            labOrderPrice: allTests.reduce((sum, t) => sum + (t.unitPrice || 0), 0), // Total price
            labResult: allTests.every(t => t.resultValue) ? 'All completed' : '',
            medication: '',
            createdAt: firstOrder.orderDateTime,
            history: [{ label: `Lab order from ${doctor}`, time: firstOrder.orderDateTime }],
          };
        });

        if (active) {
          setPatients((current) => {
            const pendingEncounterIds = new Set(pendingOrders.map((patient) => patient.id));
            return [
              ...pendingOrders,
              ...current.filter((patient) => !patient.labOrders || !pendingEncounterIds.has(patient.id)),
            ];
          });
        }
      } catch (error) {
        if (active) setNotice(error.message || 'Unable to load laboratory queue');
      }
    }

    loadLabOrders();
    const timer = window.setInterval(loadLabOrders, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!user || user.role !== 'Pharmacist') return undefined;
    let active = true;

    async function loadPharmacyQueue() {
      try {
        const response = await fetch('/api/pharmacy/orders');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load pharmacy queue');

        const pharmacyPatients = data.appointments.map((appointment) => {
          const patient = appointment.patient;
          const prescriptions = appointment.encounter?.prescriptions || [];
          return {
            id: patient.id,
            appointmentId: appointment.id,
            uniqueHealthId: patient.uniqueHealthId,
            name: `${patient.firstName} ${patient.lastName}`,
            age: patient.age,
            sex: patient.sex,
            complaint: prescriptions.map((prescription) => prescription.drugName).join(', '),
            acuity: 'Routine',
            department: 'pharmacy',
            status: `${prescriptions.length} medicine${prescriptions.length === 1 ? '' : 's'} awaiting dispense`,
            doctor: appointment.clinician.name || appointment.clinician.department || 'Clinician',
            clinicianId: appointment.clinician.id,
            room: 'Pharmacy',
            prescriptions,
            createdAt: appointment.scheduledAt,
            history: [{ label: `Prescription from ${appointment.clinician.name || 'clinician'}`, time: appointment.scheduledAt }],
          };
        });

        if (active) {
          setPatients((current) => [
            ...pharmacyPatients,
            ...current.filter((patient) => patient.department !== 'pharmacy'),
          ]);
        }
      } catch (error) {
        if (active) setNotice(error.message || 'Unable to load pharmacy queue');
      }
    }

    loadPharmacyQueue();
    const timer = window.setInterval(loadPharmacyQueue, 15000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!user || !['Pharmacist', 'LabTechnician', 'HMISClerk', 'CampHealthCoordinator'].includes(user.role)) return undefined;
    let active = true;

    async function loadBillingReport() {
      try {
        const response = await fetch('/api/billing');
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to load billing report');
        if (active) {
          setBillingReport(data);
          setBillingError('');
        }
      } catch (error) {
        if (active) setBillingError(error.message || 'Unable to load billing report');
      }
    }

    loadBillingReport();
    const timer = window.setInterval(loadBillingReport, 30000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [user?.id, user?.role]);

  useEffect(() => {
    if (!notice) return undefined;
    const timer = window.setTimeout(() => setNotice(''), 3000);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const visiblePatients = useMemo(() => {
    const active = patients.filter((patient) => patient.department !== 'discharged');
    
    // Admin cannot see patient data - only system management
    if (isAdmin) return [];
    
    // Handle doctor-specific sections
    if (isDoctor) {
      const doctorId = user.id;
      switch (departmentFilter) {
        case 'doctor-outpatients':
          return active.filter((patient) => 
            patient.department === 'consultation' && 
            patient.clinicianId === doctorId
          );
        case 'doctor-inpatients':
          return active.filter((patient) => 
            ['maternity', 'pediatric', 'male-ward', 'female-ward'].includes(patient.department) &&
            patient.clinicianId === doctorId
          );
        case 'doctor-lab-results':
          return active.filter((patient) => 
            patient.department === 'consultation' &&
            patient.clinicianId === doctorId &&
            patient.labOrders?.some(order => order.result)
          );
        case 'doctor-pharmacy':
          return active.filter((patient) => 
            patient.department === 'pharmacy' &&
            patient.clinicianId === doctorId
          );
        default:
          return active.filter((patient) => 
            patient.clinicianId === doctorId &&
            patient.department !== 'laboratory'
          );
      }
    }
    
    // Handle lab technician sections
    if (isLabTech) {
      switch (departmentFilter) {
        case 'lab-pending':
          return active.filter((patient) => 
            patient.department === 'laboratory' &&
            patient.status === 'Ordered'
          );
        case 'lab-in-progress':
          return active.filter((patient) => 
            patient.department === 'laboratory' &&
            patient.status === 'InProgress'
          );
        case 'lab-completed':
          return active.filter((patient) => 
            patient.department === 'laboratory' &&
            (patient.status === 'Completed' || patient.status === 'Critical' || patient.labResult)
          );
        default:
          return active.filter((patient) => patient.department === 'laboratory');
      }
    }
    
    // Handle pharmacist sections
    if (isPharmacist) {
      switch (departmentFilter) {
        case 'pharmacy-pending':
          return active.filter((patient) => 
            patient.department === 'pharmacy' &&
            patient.prescriptions?.some(p => !p.dispensed)
          );
        case 'pharmacy-dispensed':
          return active.filter((patient) => 
            patient.department === 'pharmacy' &&
            patient.prescriptions?.every(p => p.dispensed)
          );
        default:
          return active.filter((patient) => patient.department === 'pharmacy');
      }
    }
    
    const scope = userDepartment;
    if (scope === 'all') return active;
    return active.filter((patient) => patient.department === scope);
  }, [patients, departmentFilter, isAdmin, isDoctor, isLabTech, isPharmacist, user?.id, userDepartment]);
  const selectedPatient = visiblePatients.find((patient) => patient.id === selectedId) || null;
  const suggestedLabTests = [...new Set(selectedSymptoms.flatMap((symptom) => symptomTestSuggestions[symptom] || []))];
  const pricedMedicineItems = catalogItems.filter((item) => item.category === 'Medicine' && item.isActive && item.unitPrice !== null);
  const pricedLabItems = catalogItems.filter((item) => item.category === 'Laboratory' && item.isActive && item.unitPrice !== null);

  const counts = useMemo(() => {
    const result = Object.fromEntries(departments.map(({ id }) => [id, 0]));
    
    // Add doctor section counts
    if (isDoctor) {
      const doctorId = user?.id;
      result['doctor-outpatients'] = 0;
      result['doctor-inpatients'] = 0;
      result['doctor-lab-results'] = 0;
      result['doctor-pharmacy'] = 0;
      
      patients.forEach((patient) => {
        if (patient.clinicianId === doctorId) {
          if (patient.department === 'consultation' && !patient.labOrder && patient.prescriptions?.length === 0) {
            result['doctor-outpatients'] += 1;
          }
          if (['maternity', 'pediatric', 'male-ward', 'female-ward'].includes(patient.department)) {
            result['doctor-inpatients'] += 1;
          }
          if (patient.status?.includes('Lab results ready') || patient.status?.includes('LabCompleted')) {
            result['doctor-lab-results'] += 1;
          }
          if (patient.department === 'pharmacy') {
            result['doctor-pharmacy'] += 1;
          }
        }
      });
    }
    
    // Add lab technician section counts
    if (isLabTech) {
      result['lab-pending'] = 0;
      result['lab-in-progress'] = 0;
      result['lab-completed'] = 0;
      
      patients.forEach((patient) => {
        if (patient.department === 'laboratory') {
          if (patient.status === 'Ordered') result['lab-pending'] += 1;
          if (patient.status === 'InProgress') result['lab-in-progress'] += 1;
          if (patient.status === 'Completed' || patient.status === 'Critical' || patient.labResult) result['lab-completed'] += 1;
        }
      });
    }
    
    // Add pharmacist section counts
    if (isPharmacist) {
      result['pharmacy-pending'] = 0;
      result['pharmacy-dispensed'] = 0;
      
      patients.forEach((patient) => {
        if (patient.department === 'pharmacy') {
          if (patient.prescriptions?.some(p => !p.dispensed)) result['pharmacy-pending'] += 1;
          if (patient.prescriptions?.every(p => p.dispensed)) result['pharmacy-dispensed'] += 1;
        }
      });
    }
    
    patients.forEach((patient) => {
      if (result[patient.department] !== undefined) result[patient.department] += 1;
    });
    return result;
  }, [patients, isDoctor, isLabTech, isPharmacist, user?.id]);
  const currentDate = new Date();
  const currentMonthAppointments = patients.filter((patient) => {
    if (!patient.appointmentId) return false;
    const scheduledDate = new Date(patient.createdAt);
    return scheduledDate.getFullYear() === currentDate.getFullYear()
      && scheduledDate.getMonth() === currentDate.getMonth();
  });
  const monthDayCount = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0).getDate();
  const calendarDays = [
    ...Array.from({ length: new Date(currentDate.getFullYear(), currentDate.getMonth(), 1).getDay() }, () => null),
    ...Array.from({ length: monthDayCount }, (_, index) => index + 1),
  ];
  const appointmentDays = new Set(currentMonthAppointments.map((patient) => new Date(patient.createdAt).getDate()));
  const activePatientCount = patients.filter((patient) => patient.department !== 'discharged').length;
  const inpatientCount = counts.maternity + counts.pediatric + counts['male-ward'] + counts['female-ward'];
  const serviceGroups = [
    { label: 'Registration', count: counts.registration, tone: 'teal' },
    { label: 'Consultation', count: counts.consultation, tone: 'blue' },
    { label: 'Laboratory', count: counts.laboratory, tone: 'amber' },
    { label: 'Pharmacy', count: counts.pharmacy, tone: 'coral' },
    { label: 'Inpatient', count: inpatientCount, tone: 'deep' },
  ];
  const largestServiceGroup = Math.max(1, ...serviceGroups.map(({ count }) => count));

  function changePatient(patientId, changes, eventLabel) {
    setPatients((current) => current.map((patient) => {
      if (patient.id !== patientId) return patient;
      const event = { label: eventLabel, time: new Date().toISOString() };
      return { ...patient, ...changes, history: [event, ...patient.history] };
    }));
    if (eventLabel) setNotice(eventLabel);
  }

  function selectPatient(patient) {
    setSelectedId(patient.id);
    setLabResult(patient.labResult || '');
    setSelectedSymptoms(patient.symptoms || []);
    setSymptomNotes(patient.symptomNotes || '');
    setSelectedLabTests([]);
    setLabOrderError('');
    setPrescriptionError('');
  }

  async function registerPatient(event) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const formElement = event.currentTarget;
    setRegistrationError('');
    setRegistrationPending(true);

    try {
      const response = await fetch('/api/consultations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: data.get('firstName'),
          lastName: data.get('lastName'),
          dateOfBirth: data.get('dateOfBirth'),
          sex: data.get('sex'),
          nextOfKin: data.get('nextOfKin'),
          householdCode: data.get('householdCode'),
          presentingConcern: data.get('complaint'),
          priority: data.get('acuity'),
          clinicianId: selectedClinicianId,
          room: data.get('room'),
        }),
      });
      const result = await response.json();
      if (!response.ok) {
        setRegistrationError(result.error || 'Unable to register and assign patient');
        return;
      }

      const patient = {
        id: result.patient.id,
        appointmentId: result.appointment.id,
        uniqueHealthId: result.patient.uniqueHealthId,
        name: `${result.patient.firstName} ${result.patient.lastName}`,
        age: result.patient.age,
        sex: result.patient.sex,
        complaint: result.appointment.presentingConcern,
        acuity: result.appointment.priority,
        department: 'consultation',
        status: 'Waiting for consultation',
        doctor: result.appointment.clinician.name || 'Clinician',
        clinicianId: result.appointment.clinician.id,
        room: result.appointment.room || '',
        labOrder: '',
        labResult: '',
        medication: '',
        createdAt: result.appointment.scheduledAt,
        history: [{
          label: `Assigned to ${result.appointment.clinician.name || 'Clinician'} for consultation`,
          time: result.appointment.scheduledAt,
        }],
      };
      setPatients((current) => [patient, ...current]);
      setSelectedId(isAdmin ? patient.id : null);
      setDepartmentFilter('registration');
      setShowRegistration(false);
      setNotice(`Patient registered and assigned to ${patient.doctor}`);
      formElement.reset();
    } catch (error) {
      setRegistrationError(error.message || 'Authentication service is unavailable');
    } finally {
      setRegistrationPending(false);
    }
  }

  function sendToConsultation() {
    if (!selectedPatient) return;
    const room = selectedPatient.room || rooms.find((item) => !patients.some((patient) => patient.id !== selectedPatient.id && patient.department === 'consultation' && patient.room === item)) || rooms[0];
    const clinician = clinicians.find((item) => item.id === selectedPatient.clinicianId);
    changePatient(selectedPatient.id, {
      department: 'consultation',
      status: selectedPatient.labResult ? 'Lab results ready for review' : 'Waiting for consultation',
      room,
      doctor: selectedPatient.doctor || clinician?.name || 'Clinician',
      labResult: '',
    }, `Sent to ${room} for consultation`);
    setDepartmentFilter('consultation');
  }

  async function orderLab(event) {
    event.preventDefault();
    if (!selectedPatient || !selectedPatient.appointmentId) {
      setLabOrderError('This patient is not connected to a shared consultation record');
      return;
    }
    
    if (selectedLabTests.length === 0) {
      setLabOrderError('Please select at least one laboratory test');
      return;
    }
    
    const data = new FormData(event.currentTarget);
    const priority = data.get('labPriority');
    setLabOrderError('');
    setLabOrderPending(true);
    
    try {
      // Send each selected test as a separate order
      const orderPromises = selectedLabTests.map(async (testId) => {
        const test = pricedLabItems.find(item => item.id === testId);
        const response = await fetch(`/api/consultations/${encodeURIComponent(selectedPatient.appointmentId)}/lab-orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            testName: test.itemName,
            priority,
            symptoms: selectedSymptoms,
            symptomNotes,
          }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || `Unable to order ${test.itemName}`);
        return result;
      });
      
      await Promise.all(orderPromises);
      
      const testNames = selectedLabTests.map(id => pricedLabItems.find(item => item.id === id)?.itemName).join(', ');
      
      // Move patient to laboratory department
      changePatient(selectedPatient.id, {
        department: 'laboratory',
        symptoms: selectedSymptoms,
        symptomNotes,
        status: `${selectedLabTests.length} test${selectedLabTests.length > 1 ? 's' : ''} ordered - In laboratory`,
      }, `Patient sent to laboratory for ${selectedLabTests.length} test${selectedLabTests.length > 1 ? 's' : ''}`);
      
      setSelectedLabTests([]);
      setSelectedId(null);
      setNotice(`Patient sent to laboratory for ${selectedLabTests.length} test${selectedLabTests.length > 1 ? 's' : ''}`);
    } catch (error) {
      setLabOrderError(error.message || 'Unable to send tests to laboratory');
    } finally {
      setLabOrderPending(false);
    }
  }

  async function saveReportedSymptoms() {
    if (!selectedPatient) return;
    setLabOrderError('');
    if (!selectedPatient.appointmentId) {
      changePatient(selectedPatient.id, { symptoms: selectedSymptoms, symptomNotes }, 'Reported symptoms saved');
      return;
    }

    setSymptomSavePending(true);
    try {
      const response = await fetch(`/api/consultations/${encodeURIComponent(selectedPatient.appointmentId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ symptoms: selectedSymptoms, symptomNotes }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Unable to save reported symptoms');
      changePatient(selectedPatient.id, {
        symptoms: result.encounter.symptoms,
        symptomNotes: result.encounter.symptomNotes || '',
      }, 'Reported symptoms saved');
    } catch (error) {
      setLabOrderError(error.message || 'Unable to save reported symptoms');
    } finally {
      setSymptomSavePending(false);
    }
  }

  function saveLabResult(event, testId) {
    event.preventDefault();
    const resultValue = labResult[testId];
    if (!selectedPatient || !resultValue || !resultValue.trim()) return;
    if (!testId) {
      setNotice('Invalid test ID');
      return;
    }

    setLabOrderError('');
    setLabOrderPending(true);
    async function saveResult() {
      try {
        const response = await fetch(`/api/lab-orders/${encodeURIComponent(testId)}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ resultValue: resultValue.trim() }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Unable to save laboratory result');
        
        // Update the test result in the patient's labOrders array
        setPatients((current) => current.map((patient) => {
          if (patient.id === selectedPatient.id && patient.labOrders) {
            const updatedOrders = patient.labOrders.map(test => 
              test.id === testId ? { ...test, resultValue: resultValue.trim(), status: 'Completed' } : test
            );
            const allCompleted = updatedOrders.every(test => test.resultValue);
            
            // If all tests are completed, patient will return to clinician via backend polling
            if (allCompleted) {
              setTimeout(() => {
                setPatients(curr => curr.filter(p => p.id !== selectedPatient.id));
                setSelectedId(null);
              }, 1000);
            }
            
            return { ...patient, labOrders: updatedOrders };
          }
          return patient;
        }));
        
        // Clear the result for this test
        setLabResult(prev => ({ ...prev, [testId]: '' }));
        setNotice('Lab result saved');
      } catch (error) {
        setLabOrderError(error.message || 'Unable to save laboratory result');
      } finally {
        setLabOrderPending(false);
      }
    }
    saveResult();
  }

  async function sendPrescription(event) {
    event.preventDefault();
    if (!selectedPatient?.appointmentId) {
      setPrescriptionError('This patient is not connected to a shared consultation record');
      return;
    }

    setPrescriptionPending(true);
    setPrescriptionError('');
    try {
      const response = await fetch(`/api/consultations/${encodeURIComponent(selectedPatient.appointmentId)}/prescriptions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ medicines: prescriptionLines }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to send prescription to pharmacy');

      changePatient(selectedPatient.id, {
        ...(isAdmin ? { department: 'pharmacy' } : {}),
        status: '💊 Prescription sent to pharmacy - Waiting for medicines',
        prescriptions: data.prescriptions,
      }, 'Prescription sent to pharmacy');
      setPrescriptionLines([createPrescriptionLine()]);
    } catch (error) {
      setPrescriptionError(error.message || 'Unable to send prescription to pharmacy');
    } finally {
      setPrescriptionPending(false);
    }
  }

  async function dispenseMedication() {
    if (!selectedPatient?.appointmentId) return;
    const prescriptions = selectedPatient.prescriptions || [];
    const total = prescriptions.reduce((sum, prescription) => sum + Number(prescription.unitPrice || 0) * prescription.quantity, 0);
    if (!window.confirm(`Confirm ${formatKES(total)} received via ${pharmacyPaymentMethod}, then dispense medicines to ${selectedPatient.name}?`)) return;
    setPrescriptionPending(true);
    setPrescriptionError('');
    try {
      const response = await fetch(`/api/pharmacy/orders/${encodeURIComponent(selectedPatient.appointmentId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'pay-and-dispense', paymentMethod: pharmacyPaymentMethod }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to complete pharmacy handoff');
      
      // Remove from pharmacy queue - medicines dispensed, patient can go home
      setPatients((current) => current.filter((patient) => patient.appointmentId !== selectedPatient.appointmentId));
      setSelectedId(null);
      setNotice(`${formatKES(data.amount)} payment recorded. ${data.dispensedCount} medicine${data.dispensedCount === 1 ? '' : 's'} dispensed. Patient can go home.`);
      
      try {
        const billingResponse = await fetch('/api/billing');
        const billingData = await billingResponse.json();
        if (!billingResponse.ok) throw new Error(billingData.error || 'Unable to refresh billing status');
        setBillingReport(billingData);
        setBillingError('');
      } catch (refreshError) {
        setBillingError(`Payment was recorded, but billing status could not refresh: ${refreshError.message || 'try again shortly'}`);
      }
    } catch (error) {
      setPrescriptionError(error.message || 'Unable to complete pharmacy handoff');
    } finally {
      setPrescriptionPending(false);
    }
  }

  function admitPatient() {
    if (!selectedPatient) return;
    const ward = departments.find(({ id }) => id === admitWard);
    changePatient(selectedPatient.id, {
      department: admitWard,
      status: `Admitted to ${ward?.label || 'ward'}`,
    }, `Admission started: ${ward?.label || 'ward'}`);
    setDepartmentFilter(admitWard);
  }

  function routeForService() {
    if (!selectedPatient) return;
    const target = departments.find(({ id }) => id === routeDepartment);
    changePatient(selectedPatient.id, {
      department: routeDepartment,
      status: `Referred to ${target?.label || 'department'}`,
    }, `Referred to ${target?.label || 'department'}`);
    setDepartmentFilter(routeDepartment);
  }

  function returnFromService() {
    if (!selectedPatient) return;
    changePatient(selectedPatient.id, {
      department: 'consultation',
      status: `Returned from ${departmentName(selectedPatient.department)} to ${selectedPatient.doctor}`,
    }, `Returned to ${selectedPatient.doctor} in ${selectedPatient.room}`);
    setDepartmentFilter('consultation');
  }

  function dischargePatient() {
    if (!selectedPatient) return;
    changePatient(selectedPatient.id, { department: 'discharged', status: 'Discharged' }, 'Patient discharged');
    setDepartmentFilter('all');
  }

  async function openStaffAccounts() {
    setStaffError('');
    try {
      const response = await fetch('/api/staff');
      const data = await response.json();
      if (!response.ok) {
        setNotice(data.error || 'Unable to load staff accounts');
        return;
      }

      setStaffAccounts(data.staff);
      setShowStaffModal(true);
    } catch {
      setNotice('Authentication service is unavailable');
    }
  }

  async function openBillingCatalog() {
    setCatalogError('');
    try {
      const response = await fetch('/api/billing/catalog');
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to load billing catalogue');
      setCatalogItems(data.items);
      setShowBillingCatalog(true);
    } catch (error) {
      setCatalogError(error.message || 'Unable to load billing catalogue');
      setShowBillingCatalog(true);
    }
  }

  async function createCatalogItem(event) {
    event.preventDefault();
    setCatalogPending(true);
    setCatalogError('');
    try {
      const response = await fetch('/api/billing/catalog', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: catalogCategory,
          itemName: catalogName,
          unitPrice: catalogPrice === '' ? null : catalogPrice,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to add price catalogue item');
      setCatalogItems((current) => [...current, data.item].sort((a, b) => a.category.localeCompare(b.category) || a.itemName.localeCompare(b.itemName)));
      setCatalogName('');
      setCatalogPrice('');
      setNotice(`${data.item.itemName} added to prices`);
    } catch (error) {
      setCatalogError(error.message || 'Unable to add price catalogue item');
    } finally {
      setCatalogPending(false);
    }
  }

  async function updateCatalogItem(item, changes) {
    setCatalogPending(true);
    setCatalogError('');
    try {
      const response = await fetch(`/api/billing/catalog/${encodeURIComponent(item.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(changes),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to update billing catalogue item');
      setCatalogItems((current) => current
        .map((entry) => entry.id === item.id ? data.item : entry)
        .sort((first, second) => first.category.localeCompare(second.category) || first.itemName.localeCompare(second.itemName)));
      setNotice(`${data.item.itemName} updated`);
      return true;
    } catch (error) {
      setCatalogError(error.message || 'Unable to update billing catalogue item');
      return false;
    } finally {
      setCatalogPending(false);
    }
  }

  async function saveCatalogEdit(event) {
    event.preventDefault();
    if (!editingCatalogItem) return;
    const saved = await updateCatalogItem(editingCatalogItem, {
      itemName: editingCatalogItem.itemName.trim(),
      category: editingCatalogItem.category,
      unitPrice: editingCatalogItem.unitPrice === '' ? null : editingCatalogItem.unitPrice,
    });
    if (saved) setEditingCatalogItem(null);
  }

  async function deleteCatalogItem(item) {
    if (!window.confirm(`Permanently delete ${item.itemName}? Existing prescription and test price snapshots will remain.`)) return;
    setCatalogPending(true);
    setCatalogError('');
    try {
      const response = await fetch(`/api/billing/catalog/${encodeURIComponent(item.id)}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to delete billing catalogue item');
      setCatalogItems((current) => current.filter((entry) => entry.id !== item.id));
      if (editingCatalogItem?.id === item.id) setEditingCatalogItem(null);
      setNotice(`${item.itemName} deleted from the catalogue`);
    } catch (error) {
      setCatalogError(error.message || 'Unable to delete billing catalogue item');
    } finally {
      setCatalogPending(false);
    }
  }

  async function createStaffAccount(event) {
    event.preventDefault();
    setStaffError('');
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    try {
      const response = await fetch('/api/staff', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(Object.fromEntries(form.entries())),
      });
      const data = await response.json();
      if (!response.ok) {
        setStaffError(data.error || 'Unable to create staff account');
        return;
      }
      setStaffAccounts((current) => [data.user, ...current]);
      setNotice(`Staff account created for ${data.user.name}`);
      formElement.reset();
    } catch {
      setStaffError('Authentication service is unavailable');
    }
  }

  function startEditingStaff(staff) {
    setStaffError('');
    setEditingStaff({ ...staff });
  }

  async function saveStaffEdits(event) {
    event.preventDefault();
    if (!editingStaff) return;
    setStaffActionPending(true);
    setStaffError('');
    try {
      const response = await fetch(`/api/staff/${encodeURIComponent(editingStaff.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editingStaff.name,
          email: editingStaff.email,
          role: editingStaff.role,
          department: editingStaff.department,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to update staff account');
      setStaffAccounts((current) => current.map((account) => account.id === data.user.id ? data.user : account));
      setEditingStaff(null);
      setNotice(`Account updated for ${data.user.name}`);
    } catch (error) {
      setStaffError(error.message || 'Unable to update staff account');
    } finally {
      setStaffActionPending(false);
    }
  }

  async function changeStaffPassword(event) {
    event.preventDefault();
    if (!passwordStaff) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const password = form.get('password');
    if (password !== form.get('confirmPassword')) {
      setPasswordError('The passwords do not match');
      return;
    }

    setPasswordPending(true);
    setPasswordError('');
    try {
      const response = await fetch(`/api/staff/${encodeURIComponent(passwordStaff.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Unable to change password');
      setPasswordStaff(null);
      setNotice(`Password changed for ${passwordStaff.name || passwordStaff.email}`);
      formElement.reset();
    } catch (error) {
      setPasswordError(error.message || 'Unable to change password');
    } finally {
      setPasswordPending(false);
    }
  }

  async function changeStaffStatus(staff) {
    const status = staff.status === 'Active' ? 'Inactive' : 'Active';
    try {
      const response = await fetch(`/api/staff/${encodeURIComponent(staff.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await response.json();
      if (!response.ok) {
        setStaffError(data.error || 'Unable to update staff account');
        return;
      }
      setStaffAccounts((current) => current.map((account) => account.id === staff.id ? data.user : account));
      setStaffError('');
      setNotice(`${staff.name || staff.email} ${status === 'Active' ? 'activated' : 'deactivated'}`);
    } catch {
      setStaffError('Authentication service is unavailable');
    }
  }

  async function deleteStaffAccount(staff) {
    if (!window.confirm(`Permanently delete ${staff.name || staff.email}'s account? This cannot be undone.`)) return;
    try {
      const response = await fetch(`/api/staff/${encodeURIComponent(staff.id)}`, { method: 'DELETE' });
      const data = await response.json();
      if (!response.ok) {
        setStaffError(data.error || 'Unable to delete staff account');
        return;
      }
      setStaffAccounts((current) => current.filter((account) => account.id !== staff.id));
      setStaffError('');
      setNotice(`Account deleted for ${staff.name || staff.email}`);
    } catch {
      setStaffError('Authentication service is unavailable');
    }
  }

  // Doctor-specific navigation sections
  const doctorSections = [
    { id: 'doctor-outpatients', label: 'Outpatients', icon: '👤', group: 'Clinical Queue' },
    { id: 'doctor-inpatients', label: 'Inpatients', icon: '🛏️', group: 'Clinical Queue' },
    { id: 'doctor-lab-results', label: 'Lab Results', icon: '🔬', group: 'Clinical Queue' },
    { id: 'doctor-pharmacy', label: 'Pharmacy', icon: '💊', group: 'Clinical Queue' },
  ];

  // Lab technician sections
  const labSections = [
    { id: 'lab-pending', label: 'Pending Tests', icon: '⏳', group: 'Laboratory Queue' },
    { id: 'lab-in-progress', label: 'In Progress', icon: '🔬', group: 'Laboratory Queue' },
    { id: 'lab-completed', label: 'Completed', icon: '✓', group: 'Laboratory Queue' },
  ];

  // Pharmacist sections
  const pharmacySections = [
    { id: 'pharmacy-pending', label: 'Pending Prescriptions', icon: '📋', group: 'Pharmacy Queue' },
    { id: 'pharmacy-dispensed', label: 'Dispensed', icon: '✓', group: 'Pharmacy Queue' },
  ];

  // Admin sections
  const adminSections = [
    { id: 'admin-users', label: 'User Management', icon: '♙', group: 'Administration' },
    { id: 'admin-catalog', label: 'Prices & Catalog', icon: 'K', group: 'Administration' },
    { id: 'admin-billing', label: 'Billing Report', icon: '▤', group: 'Administration' },
  ];

  // Helper function to get department name
  function departmentName(deptId) {
    if (isDoctor) {
      const doctorSection = doctorSections.find(s => s.id === deptId);
      if (doctorSection) return doctorSection.label;
    }
    if (isLabTech) {
      const labSection = labSections.find(s => s.id === deptId);
      if (labSection) return labSection.label;
    }
    if (isPharmacist) {
      const pharmacySection = pharmacySections.find(s => s.id === deptId);
      if (pharmacySection) return pharmacySection.label;
    }
    if (isAdmin) {
      const adminSection = adminSections.find(s => s.id === deptId);
      if (adminSection) return adminSection.label;
    }
    const dept = departments.find(d => d.id === deptId);
    return dept ? dept.label : deptId;
  }

  const navDepartments = isAdmin
    ? adminSections
    : isDoctor
      ? doctorSections
      : isLabTech
        ? labSections
        : isPharmacist
          ? pharmacySections
          : isCHW
            ? [{ id: 'registration', label: 'Registration', group: 'Front desk' }]
            : departments.filter(({ id }) => id === userDepartment);
  
  console.log('[APP] Nav departments:', navDepartments);
  
  const groupedDepartments = [...new Set(navDepartments.map(({ group }) => group))];

  if (authStatus === 'loading') return <LoginScreen loading />;
  if (!session) return <LoginScreen update={update} />;

  return (
    <div className="hospital-app">
      <aside className="sidebar">
        <a class="brand" href="#workspace" aria-label="Afya Kakuma home">
          <span className="brand-mark">A</span>
          <span><strong>Afya Kakuma</strong><small>Care operations</small></span>
        </a>
        {isAdmin && <button className={`nav-item ${currentDepartment === 'admin-dashboard' ? 'active' : ''}`} onClick={() => setDepartmentFilter('admin-dashboard')}>
          <span className="nav-symbol">▦</span><span>Admin Dashboard</span>
        </button>}
        <div className="nav-scroll">
          {groupedDepartments.map((group) => (
            <section className="nav-group" key={group}>
              <p className="nav-heading">{group}</p>
              {navDepartments.filter((department) => department.group === group).map((department) => (
                <button 
                  className={`nav-item ${currentDepartment === department.id ? 'active' : ''}`} 
                  key={department.id} 
                  onClick={() => {
                    if (isAdmin) {
                      if (department.id === 'admin-users') openStaffAccounts();
                      else if (department.id === 'admin-catalog') openBillingCatalog();
                      else if (department.id === 'admin-billing') document.getElementById('billing-report')?.scrollIntoView({ behavior: 'smooth' });
                    } else {
                      setDepartmentFilter(department.id);
                    }
                  }}
                >
                  {(isDoctor || isLabTech || isPharmacist || isAdmin) ? (
                    <span className="nav-symbol">{department.icon}</span>
                  ) : (
                    <span className="nav-dot" />
                  )}
                  <span>{department.label}</span>
                  {!isAdmin && counts[department.id] > 0 && <span className="nav-count">{counts[department.id]}</span>}
                </button>
              ))}
            </section>
          ))}
        </div>
        {!isAdmin && <button className="nav-item" onClick={() => signOut({ redirect: false })}>
          <span className="nav-symbol">↪</span><span>Sign out</span>
        </button>}
        {isAdmin && <button className="nav-item" onClick={() => signOut({ redirect: false })}>
          <span className="nav-symbol">↪</span><span>Sign out</span>
        </button>}
        <div className="sidebar-footer"><span className="online-dot" /> Local workspace <span className="offline-tag">Offline ready</span> <small style={{ marginLeft: '8px', opacity: 0.6 }}>{appVersion}</small></div>
      </aside>

      <main className="main-area" id="workspace">
        <header className="topbar">
          <div className="breadcrumb">Facility <span>/</span> <strong>{currentDepartment === 'all' && isAdmin ? 'Admin dashboard' : currentDepartment === 'all' ? 'Patient flow' : departmentName(currentDepartment)}</strong></div>
          <div className="topbar-right"><span className="staff-identity">{user.name || user.email}<small>{user.role}</small></span><span className="today-label">{new Intl.DateTimeFormat(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date())}</span>{isAdmin ? <div className="admin-topbar-actions"><button className="secondary-button staff-manage-button" onClick={openStaffAccounts}>User management</button><button className="secondary-button staff-manage-button" onClick={openBillingCatalog}>Prices</button><button className="secondary-button staff-manage-button" onClick={() => document.getElementById('billing-report')?.scrollIntoView({ behavior: 'smooth' })}>Billing report</button><button className="secondary-button signout-button" onClick={() => signOut({ redirect: false })}>Sign out</button></div> : <>{canViewBilling && <button className="secondary-button staff-manage-button" onClick={() => document.getElementById('billing-report')?.scrollIntoView({ behavior: 'smooth' })}>Billing report</button>}<button className="secondary-button signout-button" onClick={() => signOut({ redirect: false })}>Sign out</button></>}</div>
        </header>

        <div className="page-content">
          <div className="page-title-row">
            <div><p className="eyebrow">{isAdmin ? 'HOSPITAL OPERATIONS' : `${user.role.toUpperCase()} DASHBOARD`}</p><h1>{isAdmin && currentDepartment === 'all' ? 'Admin Dashboard' : currentDepartment === 'all' ? 'Patient flow' : departmentName(currentDepartment)}</h1><p className="page-subtitle">{isAdmin && currentDepartment === 'all' ? 'A live overview of facility activity, appointments and care teams.' : isAdmin ? 'Registration, care routing and department handoffs in one place.' : `Your assigned ${departmentName(currentDepartment).toLowerCase()} queue and patient handoffs.`}</p></div>
            {!isAdmin && currentDepartment === 'registration' && <button className="primary-button" onClick={() => setShowRegistration(true)}><span aria-hidden="true">+</span> Register patient</button>}
          </div>

          {isAdmin && currentDepartment === 'all' ? <>
            <section className="admin-stat-grid" aria-label="Facility summary">
              <AdminStat label="Active patients" value={activePatientCount} note="Across all departments" tone="teal" icon="♧" />
              <AdminStat label="Clinicians" value={clinicians.length} note="Available in the facility" tone="amber" icon="✚" />
              <AdminStat label="Appointments" value={currentMonthAppointments.length} note="Scheduled this month" tone="blue" icon="▦" />
              <AdminStat label="Revenue" value={formatKES(billingReport.totalCharges)} note="Recorded medicine and lab charges" tone="coral" icon="K" />
            </section>
            <section className="admin-analytics-grid" aria-label="Facility analytics">
              <article className="admin-analytics-card service-chart-card">
                <div className="admin-card-heading"><div><p className="eyebrow">LIVE WORKLOAD</p><h2>Patient flow by department</h2><p>Active visits currently in each service</p></div><span className="live-indicator"><i /> Live</span></div>
                <div className="service-chart" role="img" aria-label={serviceGroups.map(({ label, count }) => `${label}: ${count}`).join(', ')}>
                  {serviceGroups.map(({ label, count, tone }) => <div className="service-bar-column" key={label}>
                    <strong>{count}</strong>
                    <div className="service-bar-track"><span className={`service-bar service-bar-${tone}`} style={{ height: `${Math.max(5, (count / largestServiceGroup) * 112)}px` }} /></div>
                    <small>{label}</small>
                  </div>)}
                </div>
                <div className="service-chart-legend"><span><i className="legend-teal" /> Active visits</span><span>{activePatientCount} patients total</span></div>
              </article>
              <article className="admin-analytics-card appointment-calendar-card">
                <div className="admin-card-heading"><div><p className="eyebrow">SCHEDULE</p><h2>Appointments</h2><p>{new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(currentDate)}</p></div><span className="calendar-count">{currentMonthAppointments.length} this month</span></div>
                <div className="calendar-grid" aria-label={`Appointment calendar for ${new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(currentDate)}`}>
                  {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((day) => <span className="calendar-weekday" key={day}>{day}</span>)}
                  {calendarDays.map((day, index) => day
                    ? <span className={`calendar-day${day === currentDate.getDate() ? ' is-today' : ''}${appointmentDays.has(day) ? ' has-appointment' : ''}`} key={day} aria-label={`${day}${appointmentDays.has(day) ? ', appointment scheduled' : ''}`}>{day}{appointmentDays.has(day) && <i />}</span>
                    : <span className="calendar-day is-empty" key={`empty-${index}`} aria-hidden="true" />)}
                </div>
                <div className="calendar-footer"><span><i /> Appointment scheduled</span><strong>{currentMonthAppointments.length} total</strong></div>
              </article>
            </section>
          </> : <section className="metric-row" aria-label="Hospital activity summary">
            <Metric label="Patients in queue" value={visiblePatients.length} tone="teal" />
            <Metric label="Urgent cases" value={visiblePatients.filter((patient) => patient.acuity === 'Urgent' || patient.acuity === 'Emergency').length} tone="amber" />
            <Metric label="Waiting handoff" value={visiblePatients.filter((patient) => patient.status.toLowerCase().includes('waiting') || patient.status.toLowerCase().includes('ready')).length} tone="blue" />
            <Metric label="New today" value={visiblePatients.filter((patient) => new Date(patient.createdAt).toDateString() === new Date().toDateString()).length} tone="coral" />
          </section>}

          <div className="workspace-grid">
            <section className="queue-panel">
              <div className="section-heading">
                <div><h2>{currentDepartment === 'all' ? 'Active patient queue' : `${departmentName(currentDepartment)} queue`}</h2><p>{visiblePatients.length} {visiblePatients.length === 1 ? 'patient' : 'patients'} in this view</p></div>
                <label className="search-box"><span aria-hidden="true">⌕</span><input aria-label="Search patients" placeholder="Find patient" onChange={(event) => {
                  const term = event.target.value.toLowerCase();
                  document.querySelectorAll('[data-patient-name]').forEach((row) => { row.hidden = !row.dataset.patientName.includes(term); });
                }} /></label>
              </div>
              <div className="queue-table-wrap">
                <table className="queue-table">
                  <thead><tr><th>Patient</th><th>Reason for visit</th><th>Location</th><th>Status</th></tr></thead>
                  <tbody>
                    {visiblePatients.map((patient) => (
                      <tr key={patient.id} data-patient-name={patient.name.toLowerCase()} className={patient.id === selectedId ? 'selected-row' : ''} onClick={() => selectPatient(patient)} tabIndex="0" onKeyDown={(event) => { if (event.key === 'Enter') selectPatient(patient); }}>
                        <td><div className="patient-name-cell"><span className={`patient-avatar avatar-${patient.sex === 'Female' ? 'rose' : 'green'}`}>{patient.name.split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span><span><strong>{patient.name}</strong><small>{patient.age} years · {patient.sex}</small></span></div></td>
                        <td className="complaint-cell">{patient.complaint}</td>
                        <td>{patient.room || departmentName(patient.department)}</td>
                        <td><span className={`status-pill ${patient.acuity === 'Emergency' ? 'status-emergency' : patient.department === 'registration' ? 'status-waiting' : 'status-active'}`}><i />{patient.status}</span></td>
                      </tr>
                    ))}
                    {visiblePatients.length === 0 && <tr><td colSpan="4"><div className="empty-state"><span>◎</span><strong>No patients in this queue</strong><small>New registrations and department referrals will appear here.</small></div></td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="queue-footer"><span>Prototype only: patient data is local and not encrypted</span><button onClick={() => { if (isAdmin) setDepartmentFilter('all'); setSelectedId(null); }}>Clear selection</button></div>
            </section>

            <aside className="detail-panel">
              {selectedPatient ? <>
                <div className="detail-head"><div><p className="eyebrow">PATIENT RECORD</p><h2>{selectedPatient.name}</h2><p>{selectedPatient.age} years · {selectedPatient.sex}</p></div><button className="icon-button" aria-label="Clear selected patient" onClick={() => setSelectedId(null)}>×</button></div>
                <div className="detail-meta"><div><span>Current location</span><strong>{selectedPatient.room || departmentName(selectedPatient.department)}</strong></div><div><span>Clinical priority</span><strong className={selectedPatient.acuity === 'Emergency' ? 'priority-emergency' : ''}>{selectedPatient.acuity}</strong></div></div>
                <div className="complaint-box"><span>Presenting concern</span><p>{selectedPatient.complaint}</p></div>
                {selectedPatient.doctor && <div className="assigned-doctor"><span className="doctor-avatar">DR</span><span><small>Referring clinician</small><strong>{selectedPatient.doctor} · {selectedPatient.room}</strong></span></div>}
                <div className="workflow-actions">{renderActions()}</div>
                <div className="history-block"><h3>Visit activity</h3>{selectedPatient.history.slice(0, 4).map((item, index) => <div className="history-item" key={`${item.time}-${index}`}><span className="history-line" /><div><strong>{item.label}</strong><small>{new Date(item.time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</small></div></div>)}</div>
              </> : <div className="selection-empty"><span>↖</span><h2>Select a patient</h2><p>Choose someone in the queue to review their visit and continue care routing.</p>{!isAdmin && currentDepartment === 'registration' && <button className="secondary-button" onClick={() => setShowRegistration(true)}>Register new patient</button>}</div>}
            </aside>
          </div>
          {canViewBilling && <section className="billing-report" id="billing-report">
            <div className="section-heading">
              <div><p className="eyebrow">CHARGES</p><h2>Medicine and laboratory billing</h2><p>Itemized charges recorded from prescriptions and laboratory orders.</p></div>
              <div className="billing-report-total"><span>Total priced charges</span><strong>{formatKES(billingReport.totalCharges)}</strong></div>
            </div>
            {billingError && <p className="form-error" role="alert">{billingError}</p>}
            {billingReport.unpricedCount > 0 && <p className="billing-warning">{billingReport.unpricedCount} older order(s) have no saved price and are excluded from the total.</p>}
            <div className="queue-table-wrap">
              <table className="queue-table billing-table">
                <thead><tr><th>Date</th><th>Patient</th><th>Item</th><th>Type</th><th>Qty</th><th>Unit price</th><th>Charge</th><th>Status</th></tr></thead>
                <tbody>
                  {billingReport.items.map((item) => <tr key={`${item.category}-${item.id}`}>
                    <td>{new Date(item.createdAt).toLocaleDateString()}</td>
                    <td><strong>{item.patientName}</strong><small>{item.uniqueHealthId}</small></td>
                    <td>{item.itemName}</td>
                    <td>{item.category}</td>
                    <td>{item.quantity}</td>
                    <td>{formatKES(item.unitPrice)}</td>
                    <td><strong>{formatKES(item.total)}</strong></td>
                    <td>{item.status}</td>
                  </tr>)}
                  {billingReport.items.length === 0 && <tr><td colSpan="8"><div className="empty-state"><strong>No medicine or laboratory charges recorded yet</strong></div></td></tr>}
                </tbody>
              </table>
            </div>
          </section>}
          <footer className="page-footer"><span>Afya Kakuma · Clinical operations</span><span>Prototype · not for real patient data</span></footer>
        </div>
      </main>

      {showRegistration && !isAdmin && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowRegistration(false); }}>
        <section className="registration-modal" role="dialog" aria-modal="true" aria-labelledby="registration-heading">
          <div className="modal-heading"><div><p className="eyebrow">FRONT DESK</p><h2 id="registration-heading">Register and assign patient</h2></div><button className="icon-button" aria-label="Close registration" onClick={() => setShowRegistration(false)}>×</button></div>
          {registrationError && <p className="form-error" role="alert">{registrationError}</p>}
          {cliniciansError && <p className="form-error" role="alert">{cliniciansError}</p>}
          <form className="registration-form" onSubmit={registerPatient}>
            <div className="form-grid">
              <label>First name<input name="firstName" autoFocus required /></label>
              <label>Last name<input name="lastName" required /></label>
              <label>Date of birth<input name="dateOfBirth" type="date" max={new Date().toISOString().slice(0, 10)} required /></label>
              <label>Sex<select name="sex"><option>Female</option><option>Male</option><option>Other</option></select></label>
              <label>Next of kin<input name="nextOfKin" required /></label>
              <label>Household code<input name="householdCode" required /></label>
              <label className="form-wide">Presenting concern<input name="complaint" required placeholder="Main symptom or reason for visit" /></label>
              <label>Priority<select name="acuity"><option>Routine</option><option>Urgent</option><option>Emergency</option></select></label>
              <label>Consulting clinician<select name="clinicianId" value={selectedClinicianId} onChange={(event) => setSelectedClinicianId(event.target.value)} required disabled={cliniciansLoading || clinicians.length === 0}>
                {clinicians.length === 0 && <option value="">{cliniciansLoading ? 'Loading clinicians…' : 'No clinicians available'}</option>}
                {clinicians.map((clinician) => <option key={clinician.id} value={clinician.id}>{clinician.name || clinician.department}</option>)}
              </select></label>
              <label className="form-wide">Consultation room<select name="room"><option value="">Assign room later</option>{rooms.map((room) => <option key={room}>{room}</option>)}</select></label>
            </div>
            <div className="modal-actions"><button className="secondary-button" type="button" onClick={() => setShowRegistration(false)}>Cancel</button><button className="primary-button" type="submit" disabled={registrationPending || cliniciansLoading || clinicians.length === 0}>{registrationPending ? 'Registering…' : 'Register and assign to clinician'}</button></div>
          </form>
        </section>
      </div>}
      {showStaffModal && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowStaffModal(false); }}>
        <section className="registration-modal staff-modal" role="dialog" aria-modal="true" aria-labelledby="staff-heading">
          <div className="modal-heading">
            <div><p className="eyebrow">ADMINISTRATION</p><h2 id="staff-heading">User management</h2></div>
            <button className="icon-button" aria-label="Close user management" onClick={() => setShowStaffModal(false)}>×</button>
          </div>
          {staffError && <p className="form-error" role="alert">{staffError}</p>}
          <div className="staff-list">
            {staffAccounts.map((staff) => {
              const isCurrentUser = staff.id === user.id;
              return <div className="staff-account" key={staff.id}>
                <div className="staff-row">
                  <span className="staff-initials">{(staff.name || staff.email).split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()}</span>
                  <span className="staff-account-details">
                    <strong>{staff.name || staff.email}</strong>
                    <small>{staff.email} · {staff.role} · {departmentName(staff.department)}</small>
                  </span>
                  <span className={`staff-status ${staff.status === 'Inactive' ? 'inactive' : ''}`}>
                    {staff.status === 'Inactive' && staff.deactivationReason === 'LOGIN_ATTEMPTS' ? 'Blocked: too many attempts' : staff.status}
                  </span>
                  <div className="staff-actions">
                    <button className="secondary-button" onClick={() => startEditingStaff(staff)}>Edit</button>
                    <button className="secondary-button" onClick={() => { setPasswordError(''); setPasswordStaff(staff); }}>Change password</button>
                    <button className="secondary-button" disabled={isCurrentUser} onClick={() => changeStaffStatus(staff)}>{staff.status === 'Active' ? 'Deactivate' : 'Activate'}</button>
                    <button className="text-button delete-staff-button" disabled={isCurrentUser} onClick={() => deleteStaffAccount(staff)}>Delete</button>
                  </div>
                </div>
                {editingStaff?.id === staff.id && <form className="staff-edit-form" onSubmit={saveStaffEdits}>
                  <div className="form-grid">
                    <label>Full name<input value={editingStaff.name} onChange={(event) => setEditingStaff((current) => ({ ...current, name: event.target.value }))} required maxLength="120" /></label>
                    <label>Email<input type="email" autoComplete="off" value={editingStaff.email} onChange={(event) => setEditingStaff((current) => ({ ...current, email: event.target.value }))} required /></label>
                    <label>Role<select value={editingStaff.role} onChange={(event) => {
                      const role = event.target.value;
                      const roleDepartmentsForEdit = staffDepartments[role];
                      setEditingStaff((current) => ({
                        ...current,
                        role,
                        department: roleDepartmentsForEdit.includes(current.department) ? current.department : roleDepartmentsForEdit[0],
                      }));
                    }}>{staffRoles.map((role) => <option key={role}>{role}</option>)}</select></label>
                    <label>Department dashboard<select value={editingStaff.department} onChange={(event) => setEditingStaff((current) => ({ ...current, department: event.target.value }))}>{staffDepartments[editingStaff.role].map((id) => <option key={id} value={id}>{departmentName(id)}</option>)}</select></label>
                  </div>
                  <div className="modal-actions">
                    <button className="secondary-button" type="button" onClick={() => setEditingStaff(null)}>Cancel</button>
                    <button className="primary-button" type="submit" disabled={staffActionPending}>{staffActionPending ? 'Saving…' : 'Save changes'}</button>
                  </div>
                </form>}
              </div>;
            })}
          </div>
          <h3 className="staff-form-title">Create staff login</h3>
          <form className="registration-form" onSubmit={createStaffAccount}>
            <div className="form-grid">
              <label>Full name<input name="name" required /></label>
              <label>Email<input name="email" type="email" autoComplete="off" required /></label>
              <label>Password<input name="password" type="password" autoComplete="new-password" minLength="12" required /><small className="field-hint">At least 12 characters.</small></label>
              <label>Role<select name="role" value={newStaffRole} onChange={(event) => { const role = event.target.value; setNewStaffRole(role); setNewStaffDepartment(staffDepartments[role][0]); }}>{staffRoles.map((role) => <option key={role}>{role}</option>)}</select></label>
              <label className="form-wide">Department dashboard<select name="department" value={newStaffDepartment} onChange={(event) => setNewStaffDepartment(event.target.value)}>{staffDepartments[newStaffRole].map((id) => <option key={id} value={id}>{departmentName(id)}</option>)}</select></label>
            </div>
            <div className="modal-actions">
              <button className="secondary-button" type="button" onClick={() => setShowStaffModal(false)}>Close</button>
              <button className="primary-button" type="submit">Create account</button>
            </div>
          </form>
        </section>
      </div>}
      {passwordStaff && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !passwordPending) setPasswordStaff(null); }}>
        <section className="registration-modal password-reset-modal" role="dialog" aria-modal="true" aria-labelledby="password-reset-heading">
          <div className="modal-heading">
            <div><p className="eyebrow">ACCOUNT SECURITY</p><h2 id="password-reset-heading">Change password</h2></div>
            <button className="icon-button" aria-label="Close password form" disabled={passwordPending} onClick={() => setPasswordStaff(null)}>×</button>
          </div>
          <p className="symptom-help">Set a new password for {passwordStaff.name || passwordStaff.email}. Use at least 12 characters. Changing the password does not reactivate an inactive account.</p>
          {passwordError && <p className="form-error" role="alert">{passwordError}</p>}
          <form className="registration-form" onSubmit={changeStaffPassword}>
            <label>New password<input name="password" type="password" autoComplete="new-password" minLength="12" maxLength="128" required /></label>
            <label>Confirm new password<input name="confirmPassword" type="password" autoComplete="new-password" minLength="12" maxLength="128" required /></label>
            <div className="modal-actions">
              <button className="secondary-button" type="button" disabled={passwordPending} onClick={() => setPasswordStaff(null)}>Cancel</button>
              <button className="primary-button" type="submit" disabled={passwordPending}>{passwordPending ? 'Saving…' : 'Change password'}</button>
            </div>
          </form>
        </section>
      </div>}
      {showBillingCatalog && <div className="modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowBillingCatalog(false); }}>
        <section className="registration-modal staff-modal billing-catalog-modal" role="dialog" aria-modal="true" aria-labelledby="catalog-heading">
          <div className="modal-heading"><div><p className="eyebrow">ADMINISTRATION</p><h2 id="catalog-heading">Medicine and test prices</h2></div><button className="icon-button" aria-label="Close price catalogue" onClick={() => setShowBillingCatalog(false)}>×</button></div>
          <p className="symptom-help">Illustrative sample prices for this project demo only, not clinical or prescribing guidance. Each prescription and test keeps its original price snapshot.</p>
          {catalogError && <p className="form-error" role="alert">{catalogError}</p>}
          <form className="catalog-create-form" onSubmit={createCatalogItem}>
            <label className="field-label">Category<select value={catalogCategory} onChange={(event) => setCatalogCategory(event.target.value)}><option>Medicine</option><option>Laboratory</option></select></label>
            <label className="field-label">Item name<input value={catalogName} onChange={(event) => setCatalogName(event.target.value)} required maxLength="160" /></label>
            <label className="field-label">Price in KES<input type="number" min="0" step="0.01" value={catalogPrice} onChange={(event) => setCatalogPrice(event.target.value)} placeholder="Leave blank until priced" /></label>
            <button className="primary-button" type="submit" disabled={catalogPending}>{catalogPending ? 'Adding…' : 'Add item'}</button>
          </form>
          <div className="catalog-list">
            {catalogItems.map((item) => editingCatalogItem?.id === item.id
              ? <form className="catalog-row-edit" key={item.id} onSubmit={saveCatalogEdit}>
                <label className="field-label">Category<select value={editingCatalogItem.category} onChange={(event) => setEditingCatalogItem((current) => ({ ...current, category: event.target.value }))}><option>Medicine</option><option>Laboratory</option></select></label>
                <label className="field-label">Item name<input value={editingCatalogItem.itemName} maxLength="160" required onChange={(event) => setEditingCatalogItem((current) => ({ ...current, itemName: event.target.value }))} /></label>
                <label className="field-label">Price in KES<input type="number" min="0" step="0.01" value={editingCatalogItem.unitPrice} onChange={(event) => setEditingCatalogItem((current) => ({ ...current, unitPrice: event.target.value }))} /></label>
                <button className="primary-button" type="submit" disabled={catalogPending}>{catalogPending ? 'Saving…' : 'Save changes'}</button>
                <button className="text-button" type="button" disabled={catalogPending} onClick={() => setEditingCatalogItem(null)}>Cancel</button>
              </form>
              : <div className="catalog-row" key={item.id}>
                <span><strong>{item.itemName}</strong><small>{item.category} · {item.isActive ? 'Active' : 'Inactive'}</small></span>
                <strong className="catalog-row-price">{formatKES(item.unitPrice)}</strong>
                <button className="secondary-button" disabled={catalogPending} onClick={() => setEditingCatalogItem({
                  id: item.id,
                  category: item.category,
                  itemName: item.itemName,
                  unitPrice: item.unitPrice === null ? '' : String(item.unitPrice),
                })}>Edit</button>
                <button className="text-button" disabled={catalogPending} onClick={() => updateCatalogItem(item, { isActive: !item.isActive })}>{item.isActive ? 'Deactivate' : 'Activate'}</button>
                <button className="text-button" disabled={catalogPending} onClick={() => deleteCatalogItem(item)}>Delete</button>
              </div>)}
            {catalogItems.length === 0 && <div className="empty-state"><strong>No prices added yet</strong><small>Add medicine and laboratory items above.</small></div>}
          </div>
          <div className="modal-actions"><button className="secondary-button" onClick={() => setShowBillingCatalog(false)}>Done</button></div>
        </section>
      </div>}
      {notice && <div className="toast" role="status">{notice}</div>}
    </div>
  );

  function renderActions() {
    const awaitingPharmacy = selectedPatient?.status === 'Prescription sent to pharmacy';
    if (selectedPatient.department === 'registration') return (
      <>
        <p className="action-label">CHW REGISTRATION WORKFLOW</p>
        <p className="symptom-help" style={{background: '#e1f5fe', padding: '8px', borderRadius: '4px', marginBottom: '12px'}}>
          👤 Register patient and assign to clinician for consultation
        </p>
        <label className="field-label">Assign clinician
          <select value={selectedPatient.clinicianId || ''} onChange={(event) => { 
            const clinician = clinicians.find((item) => item.id === event.target.value); 
            changePatient(selectedPatient.id, { clinicianId: event.target.value, doctor: clinician?.name || '' }, ''); 
          }}>
            <option value="" disabled>Select clinician</option>
            {clinicians.map((clinician) => <option key={clinician.id} value={clinician.id}>{clinician.name || clinician.department}</option>)}
          </select>
        </label>
        <label className="field-label">Consultation room
          <select value={selectedPatient.room || rooms[0]} onChange={(event) => changePatient(selectedPatient.id, { room: event.target.value }, '')}>
            {rooms.map((room) => <option key={room}>{room}</option>)}
          </select>
        </label>
        <button className="primary-button action-button" onClick={sendToConsultation}>
          Send to consultation → Patient sees clinician
        </button>
      </>
    );
    if (selectedPatient.department === 'consultation') return (
      <>
        <p className="action-label">CLINICIAN WORKFLOW</p>
        {selectedPatient.labOrders && selectedPatient.labOrders.some(order => order.result) && (
          <div style={{marginBottom: '16px'}}>
            <div style={{background: '#e8f5e9', border: '2px solid #4caf50', padding: '12px', borderRadius: '8px'}}>
              <strong style={{color: '#2e7d32', display: 'block', marginBottom: '8px'}}>✓ Lab Results Available</strong>
              {selectedPatient.labOrders.filter(order => order.result).map(order => (
                <div key={order.id} style={{marginBottom: '8px', padding: '8px', background: 'white', borderRadius: '4px'}}>
                  <strong style={{color: '#1976d2', fontSize: '14px'}}>{order.testName}</strong>
                  <p style={{margin: '4px 0 0 0', fontSize: '13px'}}>{order.result}</p>
                </div>
              ))}
              <p style={{marginTop: '12px', fontSize: '12px', color: '#666'}}>Review results and prescribe treatment below</p>
            </div>
          </div>
        )}
        {selectedPatient.status?.includes('Prescription sent') && (
          <div className="order-box" style={{background: '#e1f5fe', border: '1px solid #03a9f4', padding: '12px', marginBottom: '16px'}}>
            <span style={{color: '#01579b'}}>💊 Pharmacy Status</span>
            <strong>Prescription sent to pharmacy</strong>
            <p style={{fontSize: '12px', marginTop: '4px', color: '#666'}}>Patient will collect medicines from pharmacy</p>
          </div>
        )}
        <section className="symptom-editor" aria-labelledby="symptom-heading">
          <p className="action-label" id="symptom-heading">REPORTED SIGNS &amp; SYMPTOMS</p>
          <p className="symptom-help">Select the symptoms the patient reports. Test suggestions are prompts only; use clinical judgement and facility protocols.</p>
          <div className="symptom-grid">
            {symptomOptions.map((symptom) => <label key={symptom}><input type="checkbox" checked={selectedSymptoms.includes(symptom)} onChange={(event) => setSelectedSymptoms((current) => event.target.checked ? [...current, symptom] : current.filter((item) => item !== symptom))} />{symptom}</label>)}
          </div>
          <label className="field-label">Additional symptom details<textarea rows="2" value={symptomNotes} onChange={(event) => setSymptomNotes(event.target.value)} placeholder="Other symptoms or relevant details reported by the patient" /></label>
          <button className="secondary-button action-button" type="button" onClick={saveReportedSymptoms} disabled={symptomSavePending}>{symptomSavePending ? 'Saving…' : 'Save reported symptoms'}</button>
        </section>
        {suggestedLabTests.length > 0 && <p className="suggestion-note">Commonly considered for selected symptoms: {suggestedLabTests.join(', ')}. Suggestions are not diagnoses or automatic orders.</p>}
        {labOrderError && <p className="form-error" role="alert">{labOrderError}</p>}
        <form className="inline-form" onSubmit={orderLab}>
          <p className="action-label">SELECT LABORATORY TESTS (Multiple selection allowed)</p>
          {pricedLabItems.length === 0 ? (
            <p className="symptom-help" style={{background: '#fff3e0', padding: '12px', borderRadius: '8px'}}>
              ⚠️ No laboratory tests available. Ask administrator to add tests and prices.
            </p>
          ) : (
            <>
              <div className="symptom-grid" style={{marginBottom: '12px'}}>
                {pricedLabItems.map((item) => (
                  <label key={item.id} style={{display: 'flex', alignItems: 'center', padding: '8px', background: selectedLabTests.includes(item.id) ? '#e3f2fd' : 'transparent', borderRadius: '4px'}}>
                    <input 
                      type="checkbox" 
                      checked={selectedLabTests.includes(item.id)}
                      onChange={(event) => setSelectedLabTests((current) => 
                        event.target.checked 
                          ? [...current, item.id] 
                          : current.filter((id) => id !== item.id)
                      )}
                      style={{marginRight: '8px'}}
                    />
                    <span style={{flex: 1}}>{item.itemName}</span>
                    <strong style={{marginLeft: '8px', color: '#1976d2'}}>{formatKES(item.unitPrice)}</strong>
                    {suggestedLabTests.includes(item.itemName) && <span style={{marginLeft: '8px', fontSize: '11px', color: '#666'}}>✓ Suggested</span>}
                  </label>
                ))}
              </div>
              {selectedLabTests.length > 0 && (
                <div style={{background: '#e8f5e9', padding: '12px', borderRadius: '8px', marginBottom: '12px'}}>
                  <strong style={{color: '#2e7d32'}}>{selectedLabTests.length} test{selectedLabTests.length > 1 ? 's' : ''} selected</strong>
                  <p style={{margin: '4px 0 0 0', fontSize: '13px', color: '#666'}}>
                    Total cost: {formatKES(selectedLabTests.reduce((sum, id) => {
                      const item = pricedLabItems.find(i => i.id === id);
                      return sum + (item?.unitPrice || 0);
                    }, 0))}
                  </p>
                </div>
              )}
              <label className="field-label">Priority<select name="labPriority" defaultValue="Routine"><option>Routine</option><option>Urgent</option><option>Critical</option></select></label>
            </>
          )}
          {selectedPatient.labOrders && selectedPatient.labOrders.some(order => order.result) && <p className="symptom-help" style={{background: '#e8f5e9', padding: '8px', borderRadius: '4px'}}>✓ Lab results received. You can now prescribe treatment below.</p>}
          {awaitingPharmacy && <p className="symptom-help" style={{background: '#e1f5fe', padding: '8px', borderRadius: '4px'}}>💊 Prescription sent to pharmacy. Patient will collect medicines there.</p>}
          <button className="secondary-button action-button" type="submit" disabled={labOrderPending || pricedLabItems.length === 0 || selectedLabTests.length === 0 || awaitingPharmacy}>{labOrderPending ? 'Sending…' : selectedLabTests.length === 0 ? 'Select tests to order' : `Send patient to laboratory for ${selectedLabTests.length} test${selectedLabTests.length > 1 ? 's' : ''}`}</button>
        </form>
        <form className="inline-form prescription-form" onSubmit={sendPrescription}>
          <p className="action-label">PRESCRIBE MEDICINES</p>
          {pricedMedicineItems.length === 0 && (
            <div style={{background: '#fff3e0', border: '2px solid #ff9800', padding: '16px', borderRadius: '8px', marginBottom: '16px'}}>
              <p style={{margin: 0, fontSize: '14px', color: '#e65100', fontWeight: 'bold'}}>⚠️ No Medicines Available</p>
              <p style={{margin: '8px 0 0 0', fontSize: '13px', color: '#666'}}>
                Ask an administrator to add medicines and prices in the Admin Dashboard → Prices & Catalog section.
              </p>
            </div>
          )}
          {catalogError && (
            <div style={{background: '#ffebee', border: '2px solid #f44336', padding: '16px', borderRadius: '8px', marginBottom: '16px'}}>
              <p style={{margin: 0, fontSize: '14px', color: '#c62828', fontWeight: 'bold'}}>❌ Error Loading Medicines</p>
              <p style={{margin: '8px 0 0 0', fontSize: '13px', color: '#666'}}>{catalogError}</p>
            </div>
          )}
          {prescriptionLines.map((line, index) => {
            const selectedMedicine = pricedMedicineItems.find((item) => item.id === line.catalogItemId);
            return <div className="prescription-line" key={`prescription-${index}`}>
              {pricedMedicineItems.length > 0 ? (
                <label className="field-label form-wide">Medicine<select value={line.catalogItemId} required onChange={(event) => setPrescriptionLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, catalogItemId: event.target.value, drugName: pricedMedicineItems.find(m => m.id === event.target.value)?.itemName || '' } : item))}>
                  <option value="" disabled>Select medicine</option>
                  {pricedMedicineItems.map((item) => <option key={item.id} value={item.id}>{item.itemName} · {formatKES(item.unitPrice)}</option>)}
                </select></label>
              ) : (
                <label className="field-label form-wide">Medicine Name<input disabled value="" placeholder="No medicines available - Contact administrator" /></label>
              )}
              <label className="field-label">Dose<input required maxLength="200" value={line.dosage} placeholder="e.g. 1 tablet" disabled={pricedMedicineItems.length === 0} onChange={(event) => setPrescriptionLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, dosage: event.target.value } : item))} /></label>
              <label className="field-label">Frequency<input required maxLength="200" value={line.frequency} placeholder="e.g. twice daily" disabled={pricedMedicineItems.length === 0} onChange={(event) => setPrescriptionLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, frequency: event.target.value } : item))} /></label>
              <label className="field-label">Route<select value={line.route} disabled={pricedMedicineItems.length === 0} onChange={(event) => setPrescriptionLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, route: event.target.value } : item))}><option>Oral</option><option>Topical</option><option>Inhaled</option><option>Intramuscular</option><option>Intravenous</option><option>Other</option></select></label>
              <label className="field-label">Duration<input required maxLength="80" value={line.duration} placeholder="e.g. 5 days" disabled={pricedMedicineItems.length === 0} onChange={(event) => setPrescriptionLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, duration: event.target.value } : item))} /></label>
              <label className="field-label">Quantity<input required type="number" min="1" max="10000" value={line.quantity} disabled={pricedMedicineItems.length === 0} onChange={(event) => setPrescriptionLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, quantity: Number(event.target.value) } : item))} /></label>
              <label className="field-label form-wide">Instructions<input maxLength="1000" value={line.instructions} placeholder="Optional instructions" disabled={pricedMedicineItems.length === 0} onChange={(event) => setPrescriptionLines((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, instructions: event.target.value } : item))} /></label>
              {selectedMedicine && <p className="prescription-price">Unit price: <strong>{formatKES(selectedMedicine.unitPrice)}</strong></p>}
              {prescriptionLines.length > 1 && <button type="button" className="text-button prescription-remove" onClick={() => setPrescriptionLines((current) => current.filter((_, itemIndex) => itemIndex !== index))} disabled={pricedMedicineItems.length === 0}>Remove medicine</button>}
            </div>;
          })}
          {prescriptionError && <p className="form-error" role="alert">{prescriptionError}</p>}
          <button type="button" className="text-button" onClick={() => setPrescriptionLines((current) => [...current, createPrescriptionLine()])} disabled={pricedMedicineItems.length === 0}>+ Add another medicine</button>
          <button className="secondary-button action-button" type="submit" disabled={prescriptionPending || awaitingPharmacy || pricedMedicineItems.length === 0}>{prescriptionPending ? 'Sending…' : awaitingPharmacy ? 'Already sent to pharmacy' : pricedMedicineItems.length === 0 ? 'No medicines available' : 'Send prescription to pharmacy → Patient goes to pharmacy'}</button>
        </form>
        <div className="route-block"><label className="field-label">Refer to department<select value={routeDepartment} onChange={(event) => setRouteDepartment(event.target.value)}>{departments.filter(({ id, group }) => group === 'Specialist services' || id === 'emergency').map(({ id, label }) => <option value={id} key={id}>{label}</option>)}</select></label><button className="secondary-button action-button" onClick={routeForService}>Create referral</button></div>
        <div className="route-block"><label className="field-label">Admit to ward<select value={admitWard} onChange={(event) => setAdmitWard(event.target.value)}>{departments.filter(({ group }) => group === 'Inpatient').map(({ id, label }) => <option value={id} key={id}>{label}</option>)}</select></label><button className="secondary-button action-button" onClick={admitPatient}>Admit patient</button></div>
        <button className="text-button" onClick={dischargePatient}>Complete visit and discharge</button>
      </>
    );
    if (selectedPatient.department === 'laboratory') {
      const labOrders = selectedPatient.labOrders || [];
      const allTestsCompleted = labOrders.length > 0 && labOrders.every(test => test.resultValue);
      
      return (
      <>
        <p className="action-label">LABORATORY WORKFLOW</p>
        <div className="order-box">
          <span>Tests Requested ({labOrders.length})</span>
          <strong>{selectedPatient.labOrder}</strong>
          <small>Patient: {selectedPatient.name} ({selectedPatient.age} years, {selectedPatient.sex})</small>
          <small>Ordered by: {selectedPatient.doctor}</small>
          <small>Total price: {formatKES(selectedPatient.labOrderPrice)}</small>
        </div>
        {selectedPatient.symptoms?.length > 0 && (
          <div className="complaint-box">
            <span>Reported symptoms</span>
            <p>{selectedPatient.symptoms.join(', ')}{selectedPatient.symptomNotes ? ` — ${selectedPatient.symptomNotes}` : ''}</p>
          </div>
        )}
        
        {labOrders.map((test, index) => (
          <div key={test.id} style={{border: '1px solid #e0e0e0', borderRadius: '8px', padding: '12px', marginBottom: '12px', background: test.resultValue ? '#f1f8e9' : '#fff'}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px'}}>
              <div>
                <strong style={{fontSize: '14px', color: '#1976d2'}}>
                  {index + 1}. {test.testName}
                </strong>
                {test.resultValue && <span style={{marginLeft: '8px', color: '#388e3c', fontSize: '12px'}}>✓ Completed</span>}
              </div>
              <span style={{fontSize: '12px', color: '#666'}}>{formatKES(test.unitPrice)}</span>
            </div>
            
            {test.resultValue ? (
              <div style={{background: '#fff', padding: '8px', borderRadius: '4px', fontSize: '13px', color: '#666'}}>
                <strong>Result:</strong> {test.resultValue}
              </div>
            ) : (
              <form className="inline-form" onSubmit={(event) => saveLabResult(event, test.id)} style={{margin: 0}}>
                <label className="field-label" style={{marginBottom: '8px'}}>
                  Test Result & Interpretation
                  <textarea 
                    rows="3" 
                    value={labResult[test.id] || ''} 
                    onChange={(event) => setLabResult(prev => ({...prev, [test.id]: event.target.value}))} 
                    placeholder="Enter test result, findings, and clinical interpretation" 
                    required 
                  />
                </label>
                <button className="primary-button" type="submit" disabled={labOrderPending} style={{width: '100%'}}>
                  {labOrderPending ? 'Saving…' : 'Save result'}
                </button>
              </form>
            )}
          </div>
        ))}
        
        {allTestsCompleted && (
          <p className="symptom-help" style={{background: '#e8f5e9', padding: '12px', borderRadius: '4px', marginTop: '12px'}}>
            ✓ All tests completed. Results have been sent back to <strong>{selectedPatient.doctor}</strong> for review and treatment prescription. Patient will return to consultation queue.
          </p>
        )}
        
        {labOrderError && <p className="form-error" role="alert">{labOrderError}</p>}
      </>
    );
    }
    if (selectedPatient.department === 'pharmacy') {
      const prescriptions = selectedPatient.prescriptions || [];
      const total = prescriptions.reduce((sum, prescription) => sum + Number(prescription.unitPrice || 0) * prescription.quantity, 0);
      const hasUnpricedMedicine = prescriptions.some((prescription) => prescription.unitPrice === null || prescription.unitPrice === undefined);
      return <>
        <p className="action-label">PHARMACY WORKFLOW - DISPENSE MEDICINES</p>
        <div className="order-box" style={{background: '#e1f5fe', padding: '12px', marginBottom: '12px'}}>
          <span style={{color: '#01579b'}}>Patient Information</span>
          <strong>{selectedPatient.name} ({selectedPatient.age} years, {selectedPatient.sex})</strong>
          <small>Prescribed by: {selectedPatient.doctor}</small>
        </div>
        <p style={{fontSize: '13px', marginBottom: '12px', color: '#666'}}>
          📋 Review prescription, collect payment, and dispense medicines. Patient will then go home.
        </p>
        {prescriptions.map((prescription) => <div className="prescription-summary" key={prescription.id}>
          <strong>{prescription.drugName}</strong>
          <span>{prescription.dosage} · {prescription.frequency} · {prescription.route} · {prescription.duration}</span>
          {prescription.instructions && <small>Instructions: {prescription.instructions}</small>}
          <span>Quantity {prescription.quantity} × {formatKES(prescription.unitPrice)}</span>
          <strong className="prescription-line-total">{formatKES(Number(prescription.unitPrice || 0) * prescription.quantity)}</strong>
        </div>)}
        <div className="billing-total"><span>Total Amount Due</span><strong>{formatKES(total)}</strong></div>
        <label className="field-label">Payment Method<select value={pharmacyPaymentMethod} onChange={(event) => setPharmacyPaymentMethod(event.target.value)}><option>Cash</option><option>M-Pesa</option><option>Bank Card</option><option>Insurance</option></select></label>
        {prescriptionError && <p className="form-error" role="alert">{prescriptionError}</p>}
        <p className="symptom-help" style={{background: '#e8f5e9', padding: '8px', borderRadius: '4px', marginTop: '8px'}}>
          ✓ After dispensing, the patient's visit is complete and they can go home
        </p>
        <button className="primary-button action-button" onClick={dispenseMedication} disabled={prescriptionPending || prescriptions.length === 0 || hasUnpricedMedicine || total <= 0}>{prescriptionPending ? 'Processing…' : `Collect ${formatKES(total)} & Dispense → Patient goes home`}</button>
      </>;
    }
    if (['maternity', 'pediatric', 'male-ward', 'female-ward'].includes(selectedPatient.department)) return <><p className="action-label">INPATIENT CARE</p><div className="order-box"><span>Ward status</span><strong>{selectedPatient.status}</strong></div><button className="primary-button action-button" onClick={dischargePatient}>Discharge patient</button></>;
    if (selectedPatient.department === 'discharged') return <><p className="action-label">VISIT COMPLETE</p><div className="order-box"><span>Outcome</span><strong>This visit is closed.</strong></div></>;
    return <><p className="action-label">DEPARTMENT REFERRAL</p><div className="order-box"><span>Referral status</span><strong>{selectedPatient.status}</strong></div><button className="primary-button action-button" onClick={returnFromService}>Return to {selectedPatient.doctor || 'consultation'}</button></>;
  }
}

function LoginScreen({ loading = false, update }) {
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  async function submit(event) {
    event.preventDefault();
    setPending(true);
    setError('');
    const form = new FormData(event.currentTarget);
    
    console.log('[LOGIN] Attempting login for:', form.get('email'));
    
    const result = await signIn('credentials', {
      email: form.get('email'),
      password: form.get('password'),
      redirect: false,
    });
    
    console.log('[LOGIN] Sign in result:', result);
    
    if (result?.code === 'account-deactivated') {
      setError('This account has been deactivated after three incorrect password attempts. Contact an administrator to restore access.');
    } else if (result?.error === 'CredentialsSignin') {
      setError('Email or password is incorrect, or this staff account has not been created.');
    } else if (result?.error) {
      console.error('[LOGIN] Sign in error:', result.error);
      setError('Sign-in service is unavailable. Check the database connection and Auth.js secret.');
    } else if (result?.ok) {
      console.log('[LOGIN] Login successful, updating session...');
      await update?.();
      console.log('[LOGIN] Session updated, reloading...');
      window.location.reload();
    }
    setPending(false);
  }

  return <main className="login-screen"><form className="login-panel" onSubmit={submit}><div className="login-brand"><span className="brand-mark">A</span><span><strong>Afya Kakuma</strong><small>Staff access</small></span></div><p className="eyebrow">CLINICAL OPERATIONS</p><h1>Sign in to your workspace</h1><p className="login-copy">Your account opens the dashboard assigned to your role and department.</p>{error && <p className="form-error" role="alert">{error}</p>}<label className="login-label">Work email<input name="email" type="email" autoComplete="username" required /></label><label className="login-label">Password<input name="password" type="password" autoComplete="current-password" required /></label><button className="primary-button login-submit" disabled={loading || pending}>{loading ? 'Checking session…' : pending ? 'Signing in…' : 'Sign in'}</button><p className="login-security">Sign-in is verified by the facility authentication service.</p></form></main>;
}

function Metric({ label, value, tone }) {
  return <div className="metric"><span className={`metric-icon metric-${tone}`} aria-hidden="true">{tone === 'teal' ? '↗' : tone === 'amber' ? '◷' : tone === 'blue' ? '＋' : '▤'}</span><div><small>{label}</small><strong>{value}</strong></div></div>;
}

function AdminStat({ label, value, note, tone, icon }) {
  return <article className="admin-stat-card">
    <div className="admin-stat-top"><span className={`metric-icon metric-${tone}`} aria-hidden="true">{icon}</span><small>{label}</small></div>
    <strong className="admin-stat-value">{value}</strong>
    <p>{note}</p>
  </article>;
}

function departmentName(id) {
  if (id === 'all') return 'All departments';
  if (id === 'admin') return 'Administration';
  if (id === 'triage') return 'Registration';
  if (id === 'discharged') return 'Discharged';
  return departments.find((department) => department.id === id)?.label || 'Department';
}

export default App;
