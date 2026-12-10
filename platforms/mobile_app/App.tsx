import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  Platform,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import {
  apiGet,
  ApiError,
  clearLocalSession,
  getSession,
  signIn,
  signOut,
  type BillingItem,
  type CatalogItem,
  type Clinician,
  type ConsultationAppointment,
  type LabOrder,
  type SessionUser,
  type StaffAccount,
} from './src/api';
import { ClinicalScreen } from './src/ClinicalScreen';
import { RegistrationScreen } from './src/RegistrationScreen';
import {
  BillingScreen,
  CatalogManagementScreen,
  LaboratoryScreen,
  PharmacyScreen,
  StaffManagementScreen,
} from './src/OperationsScreens';
import { ActionButton, Badge, colors, Eyebrow, Field, Notice, Panel, SectionTitle } from './src/components';

type TabKey = 'home' | 'patients' | 'register' | 'laboratory' | 'pharmacy' | 'billing' | 'staff' | 'catalog';

interface Tab {
  key: TabKey;
  label: string;
  icon: string;
}

const patientRoles = ['Admin', 'CHW', 'TriageNurse', 'Clinician'];
const registrationRoles = ['Admin', 'CHW', 'TriageNurse'];
const labRoles = ['Admin', 'LabTechnician'];
const pharmacyRoles = ['Admin', 'Pharmacist'];
const billingRoles = ['Admin', 'Pharmacist', 'LabTechnician', 'HMISClerk', 'CampHealthCoordinator'];
const catalogRoles = ['Admin', 'Clinician', 'Pharmacist', 'LabTechnician'];

function tabsForRole(role: string): Tab[] {
  const tabs: Tab[] = [{ key: 'home', label: 'Overview', icon: '⌂' }];
  if (patientRoles.includes(role)) tabs.push({ key: 'patients', label: 'Patients', icon: '◎' });
  if (registrationRoles.includes(role)) tabs.push({ key: 'register', label: 'Register', icon: '+' });
  if (labRoles.includes(role)) tabs.push({ key: 'laboratory', label: 'Lab', icon: '⌁' });
  if (pharmacyRoles.includes(role)) tabs.push({ key: 'pharmacy', label: 'Pharmacy', icon: '✚' });
  if (billingRoles.includes(role)) tabs.push({ key: 'billing', label: 'Billing', icon: '▤' });
  if (role === 'Admin') {
    tabs.push({ key: 'staff', label: 'Staff', icon: '♙' });
    tabs.push({ key: 'catalog', label: 'Prices', icon: 'KSh' });
  }
  return tabs;
}

function friendlyDate(value: string) {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

function PatientQueue({
  appointments,
  onSelect,
}: {
  appointments: ConsultationAppointment[];
  onSelect: (appointmentId: string) => void;
}) {
  return (
    <View>
      <Panel>
        <Eyebrow>PATIENT FLOW</Eyebrow>
        <SectionTitle title="Assigned queue" caption={`${appointments.length} active ${appointments.length === 1 ? 'appointment' : 'appointments'}`} />
        {appointments.length === 0 ? <Notice kind="info">No active patients are assigned to this queue.</Notice> : null}
      </Panel>
      {appointments.map((appointment) => {
        const patient = appointment.patient;
        const clinicalState = appointment.encounter?.labOrders?.some((order) => order.status === 'Ordered')
          ? 'Lab pending'
          : appointment.status;
        return (
          <Pressable key={appointment.id} onPress={() => onSelect(appointment.id)}>
            <Panel style={{ marginBottom: 10 }}>
              <View style={queueStyles.cardTop}>
                <View style={{ flex: 1 }}>
                  <Text style={queueStyles.patientName}>{patient.firstName} {patient.lastName}</Text>
                  <Text style={queueStyles.patientMeta}>{patient.uniqueHealthId} · {patient.age} yrs · {patient.sex}</Text>
                </View>
                <Badge tone={appointment.priority === 'Emergency' ? 'red' : appointment.priority === 'Urgent' ? 'amber' : 'teal'}>
                  {appointment.priority}
                </Badge>
              </View>
              <Text numberOfLines={2} style={queueStyles.concern}>{appointment.presentingConcern}</Text>
              <View style={queueStyles.cardBottom}>
                <Text style={queueStyles.patientMeta}>
                  {appointment.clinician?.name || 'Clinician'} · {appointment.room || friendlyDate(appointment.scheduledAt)}
                </Text>
                <Badge tone="neutral">{clinicalState}</Badge>
              </View>
            </Panel>
          </Pressable>
        );
      })}
    </View>
  );
}

function SummaryCard({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <View style={queueStyles.summaryCard}>
      <Text style={queueStyles.summaryValue}>{value}</Text>
      <Text style={queueStyles.summaryLabel}>{label}</Text>
      <Text style={queueStyles.summaryNote}>{note}</Text>
    </View>
  );
}

export default function App() {
  const [user, setUser] = useState<SessionUser | null>(null);
  const [booting, setBooting] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginPending, setLoginPending] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activeTab, setActiveTab] = useState<TabKey>('home');
  const [selectedAppointmentId, setSelectedAppointmentId] = useState('');
  const [appointments, setAppointments] = useState<ConsultationAppointment[]>([]);
  const [clinicians, setClinicians] = useState<Clinician[]>([]);
  const [labOrders, setLabOrders] = useState<LabOrder[]>([]);
  const [pharmacyAppointments, setPharmacyAppointments] = useState<ConsultationAppointment[]>([]);
  const [billingItems, setBillingItems] = useState<BillingItem[]>([]);
  const [catalog, setCatalog] = useState<CatalogItem[]>([]);
  const [staff, setStaff] = useState<StaffAccount[]>([]);
  const [dataError, setDataError] = useState('');
  const [notice, setNotice] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const tabs = useMemo(() => user ? tabsForRole(user.role) : [], [user]);
  const selectedAppointment = appointments.find((appointment) => appointment.id === selectedAppointmentId) || null;

  useEffect(() => {
    let active = true;
    getSession()
      .then((session) => {
        if (active) setUser(session);
      })
      .catch((sessionError) => {
        if (active) setLoginError(sessionError instanceof Error ? sessionError.message : 'Unable to check the saved session.');
      })
      .finally(() => {
        if (active) setBooting(false);
      });
    return () => { active = false; };
  }, []);

  const refreshData = useCallback(async () => {
    if (!user) return;
    setDataError('');
    setRefreshing(true);

    const role = user.role;
    const needsPatients = patientRoles.includes(role);
    const needsClinicians = registrationRoles.includes(role);
    const needsLabs = labRoles.includes(role);
    const needsPharmacy = pharmacyRoles.includes(role);
    const needsBilling = billingRoles.includes(role);
    const needsCatalog = catalogRoles.includes(role);
    const needsStaff = role === 'Admin';

    try {
      const [
        appointmentData,
        clinicianData,
        labData,
        pharmacyData,
        billingData,
        catalogData,
        staffData,
      ] = await Promise.all([
        needsPatients
          ? apiGet<{ appointments: ConsultationAppointment[] }>('/api/consultations')
          : Promise.resolve({ appointments: [] as ConsultationAppointment[] }),
        needsClinicians
          ? apiGet<{ clinicians: Clinician[] }>('/api/clinicians')
          : Promise.resolve({ clinicians: [] as Clinician[] }),
        needsLabs
          ? apiGet<{ orders: LabOrder[] }>('/api/lab-orders')
          : Promise.resolve({ orders: [] as LabOrder[] }),
        needsPharmacy
          ? apiGet<{ appointments: ConsultationAppointment[] }>('/api/pharmacy/orders')
          : Promise.resolve({ appointments: [] as ConsultationAppointment[] }),
        needsBilling
          ? apiGet<{ items: BillingItem[] }>('/api/billing')
          : Promise.resolve({ items: [] as BillingItem[] }),
        needsCatalog
          ? apiGet<{ items: CatalogItem[] }>('/api/billing/catalog')
          : Promise.resolve({ items: [] as CatalogItem[] }),
        needsStaff
          ? apiGet<{ staff: StaffAccount[] }>('/api/staff')
          : Promise.resolve({ staff: [] as StaffAccount[] }),
      ]);

      setAppointments(appointmentData.appointments);
      setClinicians(clinicianData.clinicians);
      setLabOrders(labData.orders);
      setPharmacyAppointments(pharmacyData.appointments);
      setBillingItems(billingData.items);
      setCatalog(catalogData.items);
      setStaff(staffData.staff);
    } catch (loadError) {
      if (loadError instanceof ApiError && loadError.status === 401) {
        await clearLocalSession();
        setUser(null);
        setSelectedAppointmentId('');
        setLoginError('Your sign-in has expired. Please sign in again.');
      } else {
        setDataError(loadError instanceof Error ? loadError.message : 'Unable to load facility data.');
      }
    } finally {
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) void refreshData();
  }, [user, refreshData]);

  useEffect(() => {
    if (!tabs.some((tab) => tab.key === activeTab)) setActiveTab('home');
  }, [tabs, activeTab]);

  async function submitLogin() {
    setLoginError('');
    setLoginPending(true);
    try {
      const signedInUser = await signIn(email, password);
      setUser(signedInUser);
      setPassword('');
      setActiveTab('home');
      setNotice(`Welcome, ${signedInUser.name || signedInUser.email}.`);
    } catch (error) {
      setLoginError(error instanceof Error ? error.message : 'Sign-in failed.');
    } finally {
      setLoginPending(false);
    }
  }

  async function submitSignOut() {
    setSigningOut(true);
    setDataError('');
    try {
      await signOut();
    } catch {
      setDataError('Signed out on this device. The server could not confirm session cleanup.');
    } finally {
      setUser(null);
      setAppointments([]);
      setLabOrders([]);
      setPharmacyAppointments([]);
      setBillingItems([]);
      setCatalog([]);
      setStaff([]);
      setSelectedAppointmentId('');
      setActiveTab('home');
      setSigningOut(false);
    }
  }

  function onRegistered(result: { patient: { firstName: string; lastName: string; uniqueHealthId: string } }) {
    setNotice(`${result.patient.firstName} ${result.patient.lastName} registered and assigned. ID: ${result.patient.uniqueHealthId}`);
    setDataError('');
    setActiveTab('patients');
    void refreshData();
  }

  function renderHome() {
    const queueCount = appointments.length;
    const pendingLabCount = labOrders.length;
    const pendingPharmacyCount = pharmacyAppointments.length;
    const total = billingItems.reduce((sum, item) => sum + (item.total || 0), 0);

    return (
      <View>
        <View style={queueStyles.hero}>
          <Eyebrow>AFYA KAKUMA · CLINICAL OPERATIONS</Eyebrow>
          <Text style={queueStyles.heroTitle}>Good care,{"\n"}connected teams.</Text>
          <Text style={queueStyles.heroCopy}>
            {user?.name || user?.email} · {user?.role}
          </Text>
          <View style={queueStyles.heroBadge}><Text style={queueStyles.heroBadgeText}>{user?.department || 'Facility access'}</Text></View>
        </View>

        <View style={queueStyles.summaryGrid}>
          {patientRoles.includes(user?.role || '') ? (
            <SummaryCard label="Patient queue" value={queueCount} note="Assigned consultations" />
          ) : null}
          {labRoles.includes(user?.role || '') ? (
            <SummaryCard label="Lab queue" value={pendingLabCount} note="Tests awaiting results" />
          ) : null}
          {pharmacyRoles.includes(user?.role || '') ? (
            <SummaryCard label="Pharmacy" value={pendingPharmacyCount} note="Pending handoffs" />
          ) : null}
          {billingRoles.includes(user?.role || '') ? (
            <SummaryCard label="Recorded charges" value={`KES ${total.toLocaleString('en-KE')}`} note="Medicine and lab items" />
          ) : null}
          {user?.role === 'Admin' ? (
            <SummaryCard label="Staff accounts" value={staff.length} note="Facility user accounts" />
          ) : null}
        </View>

        <Panel>
          <SectionTitle title="Your workspace" caption="Open the tools assigned to your staff role." />
          <View style={{ gap: 9 }}>
            {tabs.filter((tab) => tab.key !== 'home').map((tab) => (
              <Pressable key={tab.key} onPress={() => setActiveTab(tab.key)} style={queueStyles.shortcut}>
                <Text style={queueStyles.shortcutIcon}>{tab.icon}</Text>
                <Text style={queueStyles.shortcutLabel}>{tab.label}</Text>
                <Text style={queueStyles.shortcutArrow}>›</Text>
              </Pressable>
            ))}
          </View>
          {tabs.length === 1 ? (
            <Notice kind="info">The current backend does not expose mobile API workflows for this role yet.</Notice>
          ) : null}
        </Panel>
        <Notice kind="info">Clinical records are fetched from the facility server and are not saved offline on this device.</Notice>
      </View>
    );
  }

  function renderContent() {
    if (!user) return null;
    if (selectedAppointment) {
      if (user.role === 'Clinician') {
        return (
          <ClinicalScreen
            appointment={selectedAppointment}
            catalog={catalog}
            onBack={() => setSelectedAppointmentId('')}
            onUpdated={refreshData}
          />
        );
      }

      return (
        <View>
          <ActionButton label="← Back to patient queue" onPress={() => setSelectedAppointmentId('')} variant="secondary" compact />
          <Panel style={{ marginTop: 12 }}>
            <Eyebrow>CONSULTATION</Eyebrow>
            <SectionTitle title={`${selectedAppointment.patient.firstName} ${selectedAppointment.patient.lastName}`} caption={selectedAppointment.patient.uniqueHealthId} />
            <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>
              {selectedAppointment.patient.age} years · {selectedAppointment.patient.sex}
              {'\n'}Concern: {selectedAppointment.presentingConcern}
              {'\n'}Assigned clinician: {selectedAppointment.clinician?.name || 'Clinician'}
              {'\n'}Status: {selectedAppointment.status}
            </Text>
          </Panel>
        </View>
      );
    }

    switch (activeTab) {
      case 'patients':
        return <PatientQueue appointments={appointments} onSelect={setSelectedAppointmentId} />;
      case 'register':
        return <RegistrationScreen clinicians={clinicians} onRegistered={onRegistered} />;
      case 'laboratory':
        return <LaboratoryScreen orders={labOrders} onUpdated={refreshData} />;
      case 'pharmacy':
        return <PharmacyScreen appointments={pharmacyAppointments} onUpdated={refreshData} />;
      case 'billing':
        return <BillingScreen items={billingItems} onRefresh={refreshData} />;
      case 'staff':
        return <StaffManagementScreen staff={staff} currentUserId={user.id} onRefresh={refreshData} />;
      case 'catalog':
        return <CatalogManagementScreen items={catalog} onRefresh={refreshData} />;
      default:
        return renderHome();
    }
  }

  if (booting) {
    return (
      <SafeAreaView style={appStyles.loading}>
        <ActivityIndicator color={colors.teal} size="large" />
        <Text style={appStyles.loadingText}>Connecting to Afya Kakuma…</Text>
        <StatusBar style="dark" />
      </SafeAreaView>
    );
  }

  if (!user) {
    return (
      <SafeAreaView style={appStyles.safeArea}>
        <StatusBar style="light" />
        <KeyboardAvoidingView style={appStyles.loginRoot} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={appStyles.loginContent} keyboardShouldPersistTaps="handled">
            <View style={appStyles.loginBrand}>
              <View style={appStyles.brandMark}><Text style={appStyles.brandLetter}>A</Text></View>
              <View>
                <Text style={appStyles.brandName}>Afya Kakuma</Text>
                <Text style={appStyles.brandCaption}>Connected healthcare operations</Text>
              </View>
            </View>
            <View style={appStyles.loginCard}>
              <Eyebrow>STAFF ACCESS</Eyebrow>
              <Text style={appStyles.loginTitle}>Sign in to your workspace</Text>
              <Text style={appStyles.loginDescription}>Use your facility account. Your role determines which clinical tools are available.</Text>
              {loginError ? <Notice>{loginError}</Notice> : null}
              <Field label="Work email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
              <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="password" />
              <ActionButton label="Sign in" onPress={submitLogin} loading={loginPending} disabled={!email.trim() || !password} />
              <Text style={appStyles.loginFooter}>Verified by the existing facility authentication service.</Text>
            </View>
            <Text style={appStyles.networkHint}>Configure EXPO_PUBLIC_API_URL in this app's .env to reach your local or hosted backend.</Text>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={appStyles.safeArea}>
      <StatusBar style="light" />
      <View style={appStyles.header}>
        <View style={appStyles.headerBrand}>
          <View style={appStyles.smallBrandMark}><Text style={appStyles.brandLetter}>A</Text></View>
          <View>
            <Text style={appStyles.headerTitle}>Afya Kakuma</Text>
            <Text style={appStyles.headerSubtitle}>{user.role} workspace</Text>
          </View>
        </View>
        <View style={appStyles.headerActions}>
          <Pressable accessibilityLabel="Refresh dashboard" onPress={() => { void refreshData(); }} style={appStyles.headerIcon}>
            <Text style={appStyles.headerIconText}>↻</Text>
          </Pressable>
          <Pressable accessibilityRole="button" disabled={signingOut} onPress={() => { void submitSignOut(); }} style={appStyles.signOutButton}>
            <Text style={appStyles.signOutText}>{signingOut ? '…' : 'Sign out'}</Text>
          </Pressable>
        </View>
      </View>

      <KeyboardAvoidingView style={appStyles.body} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          contentContainerStyle={appStyles.content}
          keyboardShouldPersistTaps="handled"
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { void refreshData(); }} tintColor={colors.teal} />}
        >
          {dataError ? <Notice>{dataError}</Notice> : null}
          {notice ? <Notice kind="success">{notice}</Notice> : null}
          {renderContent()}
        </ScrollView>
      </KeyboardAvoidingView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={appStyles.tabBar}>
        {tabs.map((tab) => {
          const active = tab.key === activeTab && !selectedAppointment;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={tab.key}
              onPress={() => {
                setSelectedAppointmentId('');
                setActiveTab(tab.key);
                setNotice('');
              }}
              style={[appStyles.tab, active && appStyles.tabActive]}
            >
              <Text style={[appStyles.tabIcon, active && appStyles.tabIconActive]}>{tab.icon}</Text>
              <Text style={[appStyles.tabLabel, active && appStyles.tabLabelActive]}>{tab.label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>
    </SafeAreaView>
  );
}

const queueStyles = StyleSheet.create({
  hero: {
    backgroundColor: colors.ink,
    borderRadius: 22,
    marginBottom: 14,
    overflow: 'hidden',
    padding: 21,
  },
  heroTitle: {
    color: colors.paper,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 37,
    marginTop: 7,
  },
  heroCopy: {
    color: '#C4D8DC',
    fontSize: 13,
    marginTop: 12,
  },
  heroBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#244C56',
    borderRadius: 999,
    marginTop: 12,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  heroBadgeText: {
    color: '#E4F2F1',
    fontSize: 11,
    fontWeight: '700',
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 9,
    marginBottom: 5,
  },
  summaryCard: {
    backgroundColor: colors.paper,
    borderColor: colors.line,
    borderRadius: 15,
    borderWidth: 1,
    flexBasis: '47%',
    flexGrow: 1,
    marginBottom: 9,
    minHeight: 110,
    padding: 13,
  },
  summaryValue: {
    color: colors.tealDark,
    fontSize: 22,
    fontWeight: '900',
  },
  summaryLabel: {
    color: colors.ink,
    fontSize: 12,
    fontWeight: '800',
    marginTop: 6,
  },
  summaryNote: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 4,
  },
  shortcut: {
    alignItems: 'center',
    backgroundColor: '#F8FBFB',
    borderColor: colors.line,
    borderRadius: 12,
    borderWidth: 1,
    flexDirection: 'row',
    paddingHorizontal: 13,
    paddingVertical: 12,
  },
  shortcutIcon: {
    color: colors.teal,
    fontSize: 17,
    fontWeight: '900',
    textAlign: 'center',
    width: 28,
  },
  shortcutLabel: {
    color: colors.ink,
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
    marginLeft: 8,
  },
  shortcutArrow: {
    color: colors.teal,
    fontSize: 23,
  },
  cardTop: {
    alignItems: 'flex-start',
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
  },
  patientName: {
    color: colors.ink,
    fontSize: 16,
    fontWeight: '800',
  },
  patientMeta: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 4,
  },
  concern: {
    color: colors.ink,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 12,
  },
  cardBottom: {
    alignItems: 'center',
    borderTopColor: colors.line,
    borderTopWidth: 1,
    flexDirection: 'row',
    gap: 8,
    justifyContent: 'space-between',
    marginTop: 11,
    paddingTop: 10,
  },
});

const appStyles = StyleSheet.create({
  safeArea: {
    backgroundColor: colors.background,
    flex: 1,
  },
  loading: {
    alignItems: 'center',
    backgroundColor: colors.background,
    flex: 1,
    justifyContent: 'center',
  },
  loadingText: {
    color: colors.muted,
    fontSize: 13,
    marginTop: 12,
  },
  loginRoot: {
    backgroundColor: colors.ink,
    flex: 1,
  },
  loginContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 22,
  },
  loginBrand: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.teal,
    borderRadius: 15,
    height: 49,
    justifyContent: 'center',
    width: 49,
  },
  smallBrandMark: {
    alignItems: 'center',
    backgroundColor: colors.teal,
    borderRadius: 11,
    height: 37,
    justifyContent: 'center',
    width: 37,
  },
  brandLetter: {
    color: colors.paper,
    fontSize: 22,
    fontWeight: '900',
  },
  brandName: {
    color: colors.paper,
    fontSize: 18,
    fontWeight: '900',
  },
  brandCaption: {
    color: '#BBD0D4',
    fontSize: 11,
    marginTop: 3,
  },
  loginCard: {
    backgroundColor: colors.paper,
    borderRadius: 22,
    padding: 20,
  },
  loginTitle: {
    color: colors.ink,
    fontSize: 25,
    fontWeight: '900',
    letterSpacing: -0.5,
    lineHeight: 31,
    marginBottom: 8,
  },
  loginDescription: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginBottom: 18,
  },
  loginFooter: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 14,
    textAlign: 'center',
  },
  networkHint: {
    color: '#BBD0D4',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 16,
    textAlign: 'center',
  },
  header: {
    alignItems: 'center',
    backgroundColor: colors.ink,
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  headerBrand: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 9,
  },
  headerTitle: {
    color: colors.paper,
    fontSize: 15,
    fontWeight: '900',
  },
  headerSubtitle: {
    color: '#BDD1D5',
    fontSize: 10,
    marginTop: 3,
  },
  headerActions: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  headerIcon: {
    alignItems: 'center',
    borderColor: '#42636B',
    borderRadius: 10,
    borderWidth: 1,
    height: 36,
    justifyContent: 'center',
    width: 36,
  },
  headerIconText: {
    color: colors.paper,
    fontSize: 22,
  },
  signOutButton: {
    borderColor: '#42636B',
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  signOutText: {
    color: colors.paper,
    fontSize: 11,
    fontWeight: '700',
  },
  body: {
    flex: 1,
  },
  content: {
    padding: 14,
    paddingBottom: 22,
  },
  tabBar: {
    backgroundColor: colors.paper,
    borderTopColor: colors.line,
    borderTopWidth: 1,
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 8,
  },
  tab: {
    alignItems: 'center',
    borderRadius: 12,
    minWidth: 67,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  tabActive: {
    backgroundColor: colors.pale,
  },
  tabIcon: {
    color: colors.muted,
    fontSize: 16,
    fontWeight: '800',
  },
  tabIconActive: {
    color: colors.tealDark,
  },
  tabLabel: {
    color: colors.muted,
    fontSize: 10,
    fontWeight: '700',
    marginTop: 3,
  },
  tabLabelActive: {
    color: colors.tealDark,
  },
});
