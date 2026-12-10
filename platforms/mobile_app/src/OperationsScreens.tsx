import { useState } from 'react';
import { Alert, Switch, Text, View } from 'react-native';
import {
  apiDelete,
  apiPatch,
  apiPost,
  type BillingItem,
  type CatalogItem,
  type ConsultationAppointment,
  type LabOrder,
  type StaffAccount,
} from './api';
import { ActionButton, Badge, ChoiceGroup, colors, Eyebrow, Field, Notice, Panel, SectionTitle } from './components';

function patientName(patient: { firstName: string; lastName: string }) {
  return `${patient.firstName} ${patient.lastName}`;
}

function formatCurrency(value: number | string | null | undefined) {
  if (value === null || value === undefined) return 'Not priced';
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES' }).format(Number(value));
}

export function LaboratoryScreen({
  orders,
  onUpdated,
}: {
  orders: LabOrder[];
  onUpdated: () => Promise<void>;
}) {
  const [results, setResults] = useState<Record<string, string>>({});
  const [critical, setCritical] = useState<Record<string, boolean>>({});
  const [savingId, setSavingId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function saveResult(order: LabOrder) {
    const resultValue = results[order.id]?.trim();
    if (!resultValue) {
      setError('Enter the result before saving.');
      return;
    }
    setError('');
    setNotice('');
    setSavingId(order.id);
    try {
      await apiPatch(`/api/lab-orders/${encodeURIComponent(order.id)}`, {
        resultValue,
        isCriticalValue: critical[order.id] || false,
      });
      setResults((current) => ({ ...current, [order.id]: '' }));
      setNotice(`Result saved for ${order.testName}.`);
      await onUpdated();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save the laboratory result.');
    } finally {
      setSavingId('');
    }
  }

  return (
    <View>
      <Panel>
        <Eyebrow>LABORATORY</Eyebrow>
        <SectionTitle title="Test queue" caption={`${orders.length} pending ${orders.length === 1 ? 'test' : 'tests'}`} />
        {error ? <Notice>{error}</Notice> : null}
        {notice ? <Notice kind="success">{notice}</Notice> : null}
        {orders.length === 0 ? <Notice kind="info">There are no pending laboratory orders.</Notice> : null}
      </Panel>
      {orders.map((order) => {
        const patient = order.encounter.patient;
        const clinician = order.encounter.consultationAppointment?.clinician;
        return (
          <Panel key={order.id}>
            <View style={{ alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '800' }}>{order.testName}</Text>
                <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                  {patientName(patient)} · {patient.uniqueHealthId}
                </Text>
              </View>
              <Badge tone={order.priority === 'Critical' ? 'red' : order.priority === 'Urgent' ? 'amber' : 'teal'}>
                {order.priority}
              </Badge>
            </View>
            <Text style={{ color: colors.muted, fontSize: 12, marginVertical: 10 }}>
              {order.testType} · Ordered {clinician?.name ? `by ${clinician.name}` : 'by clinician'}
            </Text>
            <Text style={{ color: colors.tealDark, fontSize: 12, fontWeight: '700', marginBottom: 10 }}>
              Test price: {formatCurrency(order.unitPrice)}
            </Text>
            <Field
              label="Result / interpretation"
              value={results[order.id] || ''}
              onChangeText={(value) => setResults((current) => ({ ...current, [order.id]: value }))}
              multiline
            />
            <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 14 }}>
              <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '700' }}>Critical value</Text>
              <Switch
                accessibilityLabel="Mark result as a critical value"
                onValueChange={(value) => setCritical((current) => ({ ...current, [order.id]: value }))}
                thumbColor={critical[order.id] ? colors.red : undefined}
                value={critical[order.id] || false}
              />
            </View>
            <ActionButton
              label="Save result"
              onPress={() => saveResult(order)}
              loading={savingId === order.id}
              disabled={Boolean(savingId)}
            />
          </Panel>
        );
      })}
    </View>
  );
}

export function PharmacyScreen({
  appointments,
  onUpdated,
}: {
  appointments: ConsultationAppointment[];
  onUpdated: () => Promise<void>;
}) {
  const [dispensingId, setDispensingId] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function dispense(appointment: ConsultationAppointment) {
    setError('');
    setNotice('');
    setDispensingId(appointment.id);
    try {
      const result = await apiPatch<{ dispensedCount: number; amount: string; paymentMethod: string }>(
        `/api/pharmacy/orders/${encodeURIComponent(appointment.id)}`,
        { action: 'pay-and-dispense', paymentMethod },
      );
      setNotice(`${formatCurrency(result.amount)} payment recorded via ${result.paymentMethod}; ${result.dispensedCount} medicine${result.dispensedCount === 1 ? '' : 's'} dispensed.`);
      try {
        await onUpdated();
      } catch (refreshError) {
        setError(`Payment was recorded and medicines were dispensed, but the queue could not refresh: ${refreshError instanceof Error ? refreshError.message : 'try again shortly'}`);
      }
    } catch (dispenseError) {
      setError(dispenseError instanceof Error ? dispenseError.message : 'Unable to complete pharmacy handoff.');
    } finally {
      setDispensingId('');
    }
  }

  return (
    <View>
      <Panel>
        <Eyebrow>PHARMACY</Eyebrow>
        <SectionTitle title="Prescription queue" caption={`${appointments.length} pending patient ${appointments.length === 1 ? 'handoff' : 'handoffs'}`} />
        {error ? <Notice>{error}</Notice> : null}
        {notice ? <Notice kind="success">{notice}</Notice> : null}
        {appointments.length === 0 ? <Notice kind="info">There are no pending prescriptions.</Notice> : null}
      </Panel>
      {appointments.map((appointment) => {
        const patient = appointment.patient;
        const prescriptions = appointment.encounter?.prescriptions || [];
        const total = prescriptions.reduce((sum, prescription) => sum + Number(prescription.unitPrice || 0) * prescription.quantity, 0);
        const hasUnpricedMedicine = prescriptions.some((prescription) => prescription.unitPrice === null || prescription.unitPrice === undefined);
        return (
          <Panel key={appointment.id}>
            <SectionTitle
              title={patientName(patient)}
              caption={`${patient.uniqueHealthId} · ${patient.age} years · ${patient.sex}`}
              right={<Badge>{prescriptions.length} items</Badge>}
            />
            <View style={{ gap: 9, marginBottom: 14 }}>
              {prescriptions.map((prescription) => (
                <View key={prescription.id} style={{ borderBottomColor: colors.line, borderBottomWidth: 1, paddingBottom: 9 }}>
                  <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '700' }}>{prescription.drugName}</Text>
                  <Text style={{ color: colors.muted, fontSize: 12, lineHeight: 18, marginTop: 3 }}>
                    {prescription.dosage} · {prescription.frequency} · {prescription.route} · {prescription.duration} · Qty {prescription.quantity}
                  </Text>
                  <Text style={{ color: colors.tealDark, fontSize: 12, fontWeight: '700', marginTop: 3 }}>
                    {formatCurrency(prescription.unitPrice)} each
                  </Text>
                </View>
              ))}
            </View>
            <View style={{ backgroundColor: colors.pale, borderRadius: 12, marginBottom: 12, padding: 12 }}>
              <Text style={{ color: colors.ink, fontSize: 12, fontWeight: '800' }}>TOTAL DUE · {formatCurrency(total)}</Text>
              <Text style={{ color: colors.muted, fontSize: 11, lineHeight: 16, marginTop: 4 }}>
                Record payment received here. This demo does not connect to a payment gateway.
              </Text>
            </View>
            <ChoiceGroup
              label="Payment received by"
              options={['Cash', 'M-Pesa']}
              value={paymentMethod}
              onChange={(value) => setPaymentMethod(String(value))}
            />
            <ActionButton
              label="Record payment and dispense"
              onPress={() => {
                Alert.alert(
                  'Confirm payment and dispensing',
                  `Confirm ${formatCurrency(total)} received via ${paymentMethod}, then dispense the listed medicines to ${patientName(patient)}?`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Confirm', onPress: () => { void dispense(appointment); } },
                  ],
                );
              }}
              loading={dispensingId === appointment.id}
              disabled={Boolean(dispensingId) || prescriptions.length === 0 || hasUnpricedMedicine || total <= 0}
            />
          </Panel>
        );
      })}
    </View>
  );
}

export function BillingScreen({
  items,
  onRefresh,
}: {
  items: BillingItem[];
  onRefresh: () => Promise<void>;
}) {
  const total = items.reduce((sum, item) => sum + (item.total || 0), 0);
  return (
    <View>
      <Panel>
        <Eyebrow>BILLING</Eyebrow>
        <SectionTitle title="Charges and services" caption="Medicine and laboratory charges from the shared facility records." />
        <View style={{ backgroundColor: colors.pale, borderRadius: 14, marginBottom: 14, padding: 14 }}>
          <Text style={{ color: colors.muted, fontSize: 12, fontWeight: '700' }}>RECORDED TOTAL</Text>
          <Text style={{ color: colors.tealDark, fontSize: 25, fontWeight: '900', marginTop: 4 }}>{formatCurrency(total)}</Text>
        </View>
        <ActionButton label="Refresh billing" onPress={() => { void onRefresh(); }} variant="secondary" compact />
      </Panel>
      {items.length === 0 ? (
        <Panel><Notice kind="info">No medicine or laboratory charges are recorded yet.</Notice></Panel>
      ) : items.map((item) => (
        <Panel key={`${item.category}-${item.id}`}>
          <View style={{ alignItems: 'flex-start', flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '800' }}>{item.itemName}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 4 }}>
                {item.patientName} · {item.uniqueHealthId}
              </Text>
            </View>
            <Badge tone={item.category === 'Medicine' ? 'green' : 'teal'}>{item.category}</Badge>
          </View>
          <Text style={{ color: colors.muted, fontSize: 12, marginTop: 9 }}>
            Qty {item.quantity} · {item.status}
          </Text>
          <Text style={{ color: colors.ink, fontSize: 16, fontWeight: '800', marginTop: 5 }}>
            {formatCurrency(item.total)}
          </Text>
        </Panel>
      ))}
    </View>
  );
}

export function StaffManagementScreen({
  staff,
  currentUserId,
  onRefresh,
}: {
  staff: StaffAccount[];
  currentUserId: string;
  onRefresh: () => Promise<void>;
}) {
  const roleDepartments: Record<string, string[]> = {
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
  const roles = Object.keys(roleDepartments);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('CHW');
  const [department, setDepartment] = useState(roleDepartments.CHW[0]);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function createStaff() {
    setError('');
    setNotice('');
    try {
      await apiPost('/api/staff', { name, email, password, role, department });
      setName('');
      setEmail('');
      setPassword('');
      setNotice(`Staff account created for ${name}.`);
      await onRefresh();
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Unable to create staff account.');
    }
  }

  async function updateStatus(account: StaffAccount) {
    const status = account.status === 'Active' ? 'Inactive' : 'Active';
    setBusyId(account.id);
    setError('');
    setNotice('');
    try {
      await apiPatch(`/api/staff/${encodeURIComponent(account.id)}`, { status });
      setNotice(`${account.name} ${status === 'Active' ? 'activated' : 'deactivated'}.`);
      await onRefresh();
    } catch (statusError) {
      setError(statusError instanceof Error ? statusError.message : 'Unable to update staff account.');
    } finally {
      setBusyId('');
    }
  }

  async function deleteAccount(account: StaffAccount) {
    setBusyId(account.id);
    setError('');
    setNotice('');
    try {
      await apiDelete(`/api/staff/${encodeURIComponent(account.id)}`);
      setNotice(`${account.name} was deleted.`);
      await onRefresh();
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete staff account.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <View>
      <Panel>
        <Eyebrow>ADMINISTRATION</Eyebrow>
        <SectionTitle title="Staff accounts" caption="Manage access using the existing administrator-protected API." />
        {error ? <Notice>{error}</Notice> : null}
        {notice ? <Notice kind="success">{notice}</Notice> : null}
        <ActionButton label="Refresh staff list" onPress={() => { void onRefresh(); }} variant="secondary" compact />
      </Panel>
      {staff.map((account) => (
        <Panel key={account.id}>
          <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.ink, fontSize: 15, fontWeight: '800' }}>{account.name}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{account.email}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{account.role} · {account.department}</Text>
            </View>
            <Badge tone={account.status === 'Active' ? 'green' : 'neutral'}>{account.status}</Badge>
          </View>
          <View style={{ flexDirection: 'row', gap: 9, marginTop: 13 }}>
            <ActionButton
              label={account.status === 'Active' ? 'Deactivate' : 'Activate'}
              onPress={() => { void updateStatus(account); }}
              variant="secondary"
              compact
              disabled={account.id === currentUserId || Boolean(busyId)}
            />
            <ActionButton
              label="Delete"
              onPress={() => {
                Alert.alert(
                  'Delete staff account?',
                  `Permanently delete ${account.name}'s account? Clinical records can prevent deletion.`,
                  [
                    { text: 'Cancel', style: 'cancel' },
                    { text: 'Delete', style: 'destructive', onPress: () => { void deleteAccount(account); } },
                  ],
                );
              }}
              variant="danger"
              compact
              disabled={account.id === currentUserId || Boolean(busyId)}
            />
          </View>
        </Panel>
      ))}
      <Panel>
        <SectionTitle title="Create staff login" caption="Passwords must be at least 12 characters." />
        <Field label="Full name" value={name} onChangeText={setName} />
        <Field label="Work email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
        <ChoiceGroup
          label="Role"
          options={roles}
          value={role}
          onChange={(value) => {
            const nextRole = String(value);
            setRole(nextRole);
            setDepartment(roleDepartments[nextRole][0]);
          }}
        />
        <ChoiceGroup
          label="Department"
          options={roleDepartments[role]}
          value={department}
          onChange={(value) => setDepartment(String(value))}
        />
        <ActionButton label="Create account" onPress={() => { void createStaff(); }} disabled={!name.trim() || !email.trim() || password.length < 12} />
      </Panel>
    </View>
  );
}

export function CatalogManagementScreen({
  items,
  onRefresh,
}: {
  items: CatalogItem[];
  onRefresh: () => Promise<void>;
}) {
  const [category, setCategory] = useState<'Medicine' | 'Laboratory'>('Medicine');
  const [itemName, setItemName] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  const [editingItem, setEditingItem] = useState<{ id: string; category: 'Medicine' | 'Laboratory'; itemName: string; unitPrice: string } | null>(null);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function createItem() {
    setError('');
    setNotice('');
    try {
      await apiPost('/api/billing/catalog', {
        category,
        itemName: itemName.trim(),
        unitPrice: unitPrice.trim() || null,
      });
      setNotice(`${itemName.trim()} added to the price catalogue.`);
      setItemName('');
      setUnitPrice('');
      try {
        await onRefresh();
      } catch (refreshError) {
        setError(`Item was added, but the catalogue could not refresh: ${refreshError instanceof Error ? refreshError.message : 'try again shortly'}`);
      }
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : 'Unable to add catalogue item.');
    }
  }

  async function savePrice(item: CatalogItem) {
    if (!editingItem || editingItem.id !== item.id) return;
    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      await apiPatch(`/api/billing/catalog/${encodeURIComponent(item.id)}`, {
        itemName: editingItem.itemName.trim(),
        category: editingItem.category,
        unitPrice: editingItem.unitPrice.trim() || null,
      });
      setNotice(`${editingItem.itemName.trim()} updated.`);
      setEditingItem(null);
      try {
        await onRefresh();
      } catch (refreshError) {
        setError(`Item was updated, but the catalogue could not refresh: ${refreshError instanceof Error ? refreshError.message : 'try again shortly'}`);
      }
    } catch (priceError) {
      setError(priceError instanceof Error ? priceError.message : 'Unable to update catalogue price.');
    } finally {
      setBusyId('');
    }
  }

  async function deleteItem(item: CatalogItem) {
    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      await apiDelete(`/api/billing/catalog/${encodeURIComponent(item.id)}`);
      setNotice(`${item.itemName} deleted from the catalogue.`);
      try {
        await onRefresh();
      } catch (refreshError) {
        setError(`Item was deleted, but the catalogue could not refresh: ${refreshError instanceof Error ? refreshError.message : 'try again shortly'}`);
      }
    } catch (deleteError) {
      setError(deleteError instanceof Error ? deleteError.message : 'Unable to delete catalogue item.');
    } finally {
      setBusyId('');
    }
  }

  async function toggleActive(item: CatalogItem) {
    setBusyId(item.id);
    setError('');
    setNotice('');
    try {
      await apiPatch(`/api/billing/catalog/${encodeURIComponent(item.id)}`, { isActive: !item.isActive });
      setNotice(`${item.itemName} ${item.isActive ? 'deactivated' : 'activated'}.`);
      try {
        await onRefresh();
      } catch (refreshError) {
        setError(`Item status changed, but the catalogue could not refresh: ${refreshError instanceof Error ? refreshError.message : 'try again shortly'}`);
      }
    } catch (toggleError) {
      setError(toggleError instanceof Error ? toggleError.message : 'Unable to update catalogue item.');
    } finally {
      setBusyId('');
    }
  }

  return (
    <View>
      <Panel>
        <Eyebrow>ADMINISTRATION</Eyebrow>
        <SectionTitle title="Price catalogue" caption="Illustrative sample prices; only administrators can manage this catalogue." />
        {error ? <Notice>{error}</Notice> : null}
        {notice ? <Notice kind="success">{notice}</Notice> : null}
        <Notice kind="info">Prices are for this project demo only and are not clinical or prescribing guidance.</Notice>
        <ChoiceGroup
          label="Category"
          options={['Medicine', 'Laboratory']}
          value={category}
          onChange={(value) => setCategory(value as 'Medicine' | 'Laboratory')}
        />
        <Field label="Item name" value={itemName} onChangeText={setItemName} />
        <Field label="Unit price in KES (optional)" value={unitPrice} onChangeText={setUnitPrice} keyboardType="numeric" />
        <ActionButton label="Add catalogue item" onPress={() => { void createItem(); }} disabled={!itemName.trim()} />
      </Panel>

      <Panel>
        <SectionTitle title="Current prices" right={<ActionButton label="Refresh" onPress={() => { void onRefresh(); }} variant="secondary" compact />} />
        {items.length === 0 ? <Notice kind="info">No catalogue items have been added.</Notice> : null}
        {items.map((item) => (
          <View key={item.id} style={{ borderBottomColor: colors.line, borderBottomWidth: 1, paddingBottom: 13, paddingTop: 10 }}>
            {editingItem?.id === item.id ? (
              <View>
                <ChoiceGroup
                  label="Category"
                  options={['Medicine', 'Laboratory']}
                  value={editingItem.category}
                  onChange={(value) => setEditingItem((current) => current ? { ...current, category: String(value) as 'Medicine' | 'Laboratory' } : current)}
                />
                <Field label="Item name" value={editingItem.itemName} onChangeText={(value) => setEditingItem((current) => current ? { ...current, itemName: value } : current)} />
                <Field label="Unit price in KES" value={editingItem.unitPrice} onChangeText={(value) => setEditingItem((current) => current ? { ...current, unitPrice: value } : current)} keyboardType="numeric" />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <ActionButton label="Save changes" onPress={() => { void savePrice(item); }} compact loading={busyId === item.id} disabled={busyId === item.id || !editingItem.itemName.trim()} />
                  <ActionButton label="Cancel" onPress={() => setEditingItem(null)} variant="secondary" compact disabled={Boolean(busyId)} />
                </View>
              </View>
            ) : (
              <>
                <View style={{ alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '800' }}>{item.itemName}</Text>
                    <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>{item.category} · {item.isActive ? 'Active' : 'Inactive'}</Text>
                  </View>
                  <Badge tone={item.isActive ? 'green' : 'neutral'}>{formatCurrency(item.unitPrice)}</Badge>
                </View>
                <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                  <ActionButton label="Edit" onPress={() => setEditingItem({
                    id: item.id,
                    category: item.category,
                    itemName: item.itemName,
                    unitPrice: item.unitPrice === null ? '' : String(item.unitPrice),
                  })} variant="secondary" compact disabled={Boolean(busyId)} />
                  <ActionButton
                    label={item.isActive ? 'Deactivate' : 'Activate'}
                    onPress={() => { void toggleActive(item); }}
                    variant="secondary"
                    compact
                    disabled={Boolean(busyId)}
                  />
                  <ActionButton
                    label="Delete"
                    onPress={() => Alert.alert('Delete catalogue item', `Permanently delete ${item.itemName}? Existing prescription and test price snapshots will remain.`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Delete', style: 'destructive', onPress: () => { void deleteItem(item); } },
                    ])}
                    variant="secondary"
                    compact
                    disabled={Boolean(busyId)}
                  />
                </View>
              </>
            )}
          </View>
        ))}
      </Panel>
    </View>
  );
}
