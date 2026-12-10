import { useEffect, useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import { apiPatch, apiPost, type CatalogItem, type ConsultationAppointment } from './api';
import { ActionButton, Badge, ChoiceGroup, colors, Eyebrow, Field, Notice, Panel, SectionTitle } from './components';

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

const symptomTestSuggestions: Record<string, string[]> = {
  'Fever or chills': ['Malaria RDT', 'Blood Smear microscopy'],
  'Fatigue or weakness': ['CBC (Complete Blood Count)'],
  'Painful urination': ['Urinalysis'],
};

function priceLabel(value: number | string | null) {
  if (value === null) return 'Price not set';
  return new Intl.NumberFormat('en-KE', { style: 'currency', currency: 'KES' }).format(Number(value));
}

export function ClinicalScreen({
  appointment,
  catalog,
  onBack,
  onUpdated,
}: {
  appointment: ConsultationAppointment;
  catalog: CatalogItem[];
  onBack: () => void;
  onUpdated: () => Promise<void>;
}) {
  const [symptoms, setSymptoms] = useState<string[]>(appointment.encounter?.symptoms || []);
  const [symptomNotes, setSymptomNotes] = useState(appointment.encounter?.symptomNotes || '');
  const [testName, setTestName] = useState('');
  const [labPriority, setLabPriority] = useState('Routine');
  const [medicineId, setMedicineId] = useState('');
  const [dosage, setDosage] = useState('');
  const [frequency, setFrequency] = useState('');
  const [route, setRoute] = useState('Oral');
  const [duration, setDuration] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [instructions, setInstructions] = useState('');
  const [pendingAction, setPendingAction] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    setSymptoms(appointment.encounter?.symptoms || []);
    setSymptomNotes(appointment.encounter?.symptomNotes || '');
  }, [appointment.id, appointment.encounter?.symptoms, appointment.encounter?.symptomNotes]);

  const activeTests = useMemo(
    () => catalog.filter((item) => item.category === 'Laboratory' && item.isActive && item.unitPrice !== null),
    [catalog],
  );
  const activeMedicines = useMemo(
    () => catalog.filter((item) => item.category === 'Medicine' && item.isActive && item.unitPrice !== null),
    [catalog],
  );
  const suggestedTests = [...new Set(symptoms.flatMap((symptom) => symptomTestSuggestions[symptom] || []))]
    .filter((name) => activeTests.some((item) => item.itemName === name));

  async function saveSymptoms() {
    setError('');
    setNotice('');
    setPendingAction('symptoms');
    try {
      await apiPatch(`/api/consultations/${encodeURIComponent(appointment.id)}`, { symptoms, symptomNotes });
      setNotice('Reported symptoms saved to the clinical record.');
      await onUpdated();
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : 'Unable to save reported symptoms.');
    } finally {
      setPendingAction('');
    }
  }

  async function createLabOrder() {
    setError('');
    setNotice('');
    if (!testName) {
      setError('Select a priced laboratory test first.');
      return;
    }

    setPendingAction('lab');
    try {
      await apiPost(`/api/consultations/${encodeURIComponent(appointment.id)}/lab-orders`, {
        testName,
        priority: labPriority,
        symptoms,
        symptomNotes,
      });
      setNotice(`${testName} was sent to the laboratory queue.`);
      setTestName('');
      await onUpdated();
    } catch (orderError) {
      setError(orderError instanceof Error ? orderError.message : 'Unable to send test to laboratory.');
    } finally {
      setPendingAction('');
    }
  }

  async function sendPrescription() {
    setError('');
    setNotice('');
    const selectedMedicine = activeMedicines.find((item) => item.id === medicineId);
    const numericQuantity = Number(quantity);
    if (!selectedMedicine || !dosage.trim() || !frequency.trim() || !route.trim() || !duration.trim()
      || !Number.isInteger(numericQuantity) || numericQuantity < 1) {
      setError('Select a priced medicine and complete dosage, frequency, route, duration, and quantity.');
      return;
    }

    setPendingAction('prescription');
    try {
      await apiPost(`/api/consultations/${encodeURIComponent(appointment.id)}/prescriptions`, {
        medicines: [{
          catalogItemId: selectedMedicine.id,
          dosage: dosage.trim(),
          frequency: frequency.trim(),
          route: route.trim(),
          duration: duration.trim(),
          quantity: numericQuantity,
          instructions: instructions.trim(),
        }],
      });
      setNotice('Prescription sent to the pharmacy queue.');
      setMedicineId('');
      setDosage('');
      setFrequency('');
      setRoute('Oral');
      setDuration('');
      setQuantity('1');
      setInstructions('');
      await onUpdated();
    } catch (prescriptionError) {
      setError(prescriptionError instanceof Error ? prescriptionError.message : 'Unable to send prescription.');
    } finally {
      setPendingAction('');
    }
  }

  const patient = appointment.patient;
  return (
    <View>
      <ActionButton label="← Back to patient queue" onPress={onBack} variant="secondary" compact />
      <Panel style={{ marginTop: 12 }}>
        <Eyebrow>CLINICIAN CONSULTATION</Eyebrow>
        <SectionTitle title={`${patient.firstName} ${patient.lastName}`} caption={patient.uniqueHealthId} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7, marginBottom: 10 }}>
          <Badge>{patient.age} years · {patient.sex}</Badge>
          <Badge tone={appointment.priority === 'Emergency' ? 'red' : appointment.priority === 'Urgent' ? 'amber' : 'teal'}>
            {appointment.priority}
          </Badge>
          <Badge tone="neutral">{appointment.status}</Badge>
        </View>
        <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 20 }}>
          Presenting concern: {appointment.presentingConcern}
        </Text>
      </Panel>

      <Panel>
        <SectionTitle title="Reported symptoms" caption="Record what the patient reports; suggestions below are advisory only." />
        <ChoiceGroup
          label="Select symptoms"
          multiple
          options={symptomOptions}
          value={symptoms}
          onChange={(value) => setSymptoms(Array.isArray(value) ? value : [value])}
        />
        <Field label="Symptom notes" value={symptomNotes} onChangeText={setSymptomNotes} multiline />
        <ActionButton
          label="Save symptoms"
          onPress={saveSymptoms}
          loading={pendingAction === 'symptoms'}
          disabled={Boolean(pendingAction)}
          variant="secondary"
        />
      </Panel>

      <Panel>
        <SectionTitle title="Laboratory order" caption="Choose a test; symptoms never trigger an automatic order." />
        {suggestedTests.length > 0 ? (
          <Notice kind="info">Commonly associated suggestions: {suggestedTests.join(', ')}. Confirm clinical appropriateness.</Notice>
        ) : null}
        {activeTests.length === 0 ? (
          <Notice kind="info">No active priced laboratory tests are configured by the administrator.</Notice>
        ) : (
          <View style={{ gap: 8, marginBottom: 14 }}>
            {activeTests.map((item) => {
              const selected = testName === item.itemName;
              const suggested = suggestedTests.includes(item.itemName);
              return (
                <Text
                  accessibilityRole="button"
                  key={item.id}
                  onPress={() => setTestName(item.itemName)}
                  style={{
                    backgroundColor: selected ? colors.pale : '#FBFDFD',
                    borderColor: selected ? colors.teal : colors.line,
                    borderRadius: 11,
                    borderWidth: 1,
                    color: colors.ink,
                    overflow: 'hidden',
                    padding: 12,
                  }}
                >
                  {item.itemName}{suggested ? '  ·  Suggested' : ''}
                  {'\n'}<Text style={{ color: colors.muted, fontSize: 12 }}>{priceLabel(item.unitPrice)}</Text>
                </Text>
              );
            })}
          </View>
        )}
        <ChoiceGroup label="Priority" options={['Routine', 'Urgent', 'Critical']} value={labPriority} onChange={(value) => setLabPriority(String(value))} />
        <ActionButton
          label="Send test to laboratory"
          onPress={createLabOrder}
          loading={pendingAction === 'lab'}
          disabled={Boolean(pendingAction) || !activeTests.length}
        />
      </Panel>

      <Panel>
        <SectionTitle title="Prescription" caption="Medicine prices come from the administrator-managed catalogue." />
        {activeMedicines.length === 0 ? (
          <Notice kind="info">No active priced medicines are configured by the administrator.</Notice>
        ) : (
          <View style={{ gap: 8, marginBottom: 14 }}>
            {activeMedicines.map((item) => {
              const selected = medicineId === item.id;
              return (
                <Text
                  accessibilityRole="button"
                  key={item.id}
                  onPress={() => setMedicineId(item.id)}
                  style={{
                    backgroundColor: selected ? colors.pale : '#FBFDFD',
                    borderColor: selected ? colors.teal : colors.line,
                    borderRadius: 11,
                    borderWidth: 1,
                    color: colors.ink,
                    overflow: 'hidden',
                    padding: 12,
                  }}
                >
                  {item.itemName}{'\n'}<Text style={{ color: colors.muted, fontSize: 12 }}>{priceLabel(item.unitPrice)}</Text>
                </Text>
              );
            })}
          </View>
        )}
        <Field label="Dosage" value={dosage} onChangeText={setDosage} placeholder="e.g. 500 mg" />
        <Field label="Frequency" value={frequency} onChangeText={setFrequency} placeholder="e.g. Twice daily" />
        <Field label="Route" value={route} onChangeText={setRoute} placeholder="e.g. Oral" />
        <Field label="Duration" value={duration} onChangeText={setDuration} placeholder="e.g. 5 days" />
        <Field label="Quantity" value={quantity} onChangeText={setQuantity} keyboardType="numeric" />
        <Field label="Instructions (optional)" value={instructions} onChangeText={setInstructions} multiline />
        <ActionButton
          label="Send prescription to pharmacy"
          onPress={sendPrescription}
          loading={pendingAction === 'prescription'}
          disabled={Boolean(pendingAction) || !activeMedicines.length}
        />
      </Panel>

      {error ? <Notice>{error}</Notice> : null}
      {notice ? <Notice kind="success">{notice}</Notice> : null}
    </View>
  );
}
