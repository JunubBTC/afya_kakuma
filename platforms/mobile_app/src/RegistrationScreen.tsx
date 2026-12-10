import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { apiPost, type Clinician, type Patient } from './api';
import { ActionButton, ChoiceGroup, colors, Eyebrow, Field, Notice, Panel, SectionTitle, styles } from './components';

interface RegistrationResult {
  patient: Patient;
  appointment: { id: string; presentingConcern: string; scheduledAt: string };
}

export function RegistrationScreen({
  clinicians,
  onRegistered,
}: {
  clinicians: Clinician[];
  onRegistered: (result: RegistrationResult) => void;
}) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [sex, setSex] = useState('Female');
  const [nextOfKin, setNextOfKin] = useState('');
  const [householdCode, setHouseholdCode] = useState('');
  const [presentingConcern, setPresentingConcern] = useState('');
  const [priority, setPriority] = useState('Routine');
  const [room, setRoom] = useState('');
  const [clinicianId, setClinicianId] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  async function submitRegistration() {
    setError('');
    if (!clinicianId) {
      setError('Select a clinician before registering the patient.');
      return;
    }

    setPending(true);
    try {
      const result = await apiPost<RegistrationResult>('/api/consultations', {
        firstName,
        lastName,
        dateOfBirth,
        sex,
        nextOfKin,
        householdCode,
        presentingConcern,
        priority,
        clinicianId,
        room,
      });
      onRegistered(result);
      setFirstName('');
      setLastName('');
      setDateOfBirth('');
      setNextOfKin('');
      setHouseholdCode('');
      setPresentingConcern('');
      setRoom('');
      setClinicianId('');
      setPriority('Routine');
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Unable to register and assign patient.');
    } finally {
      setPending(false);
    }
  }

  return (
    <Panel>
      <Eyebrow>FRONT DESK</Eyebrow>
      <SectionTitle title="Register and assign" caption="Create the patient record and send it directly to the selected clinician." />
      {error ? <Notice>{error}</Notice> : null}
      <Field label="First name" value={firstName} onChangeText={setFirstName} autoComplete="name" />
      <Field label="Last name" value={lastName} onChangeText={setLastName} />
      <Field
        label="Date of birth"
        value={dateOfBirth}
        onChangeText={setDateOfBirth}
        placeholder="YYYY-MM-DD"
        autoCapitalize="none"
      />
      <ChoiceGroup label="Sex" options={['Female', 'Male', 'Other']} value={sex} onChange={(value) => setSex(String(value))} />
      <Field label="Next of kin" value={nextOfKin} onChangeText={setNextOfKin} />
      <Field label="Household code" value={householdCode} onChangeText={setHouseholdCode} autoCapitalize="characters" />
      <Field label="Presenting concern" value={presentingConcern} onChangeText={setPresentingConcern} multiline />
      <ChoiceGroup label="Priority" options={['Routine', 'Urgent', 'Emergency']} value={priority} onChange={(value) => setPriority(String(value))} />
      <Field label="Consultation room (optional)" value={room} onChangeText={setRoom} />

      <View style={{ marginBottom: 14 }}>
        <Text style={{ color: colors.ink, fontSize: 13, fontWeight: '700', marginBottom: 8 }}>Assign clinician</Text>
        {clinicians.length === 0 ? (
          <Notice kind="info">No active clinicians are available. Ask an administrator to configure staff access.</Notice>
        ) : (
          <View style={{ gap: 8 }}>
            {clinicians.map((clinician) => {
              const selected = clinician.id === clinicianId;
              return (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  key={clinician.id}
                  onPress={() => setClinicianId(clinician.id)}
                  style={{
                    backgroundColor: selected ? colors.pale : '#FBFDFD',
                    borderColor: selected ? colors.teal : colors.line,
                    borderRadius: 11,
                    borderWidth: 1,
                    padding: 12,
                  }}
                >
                  <Text style={{ color: colors.ink, fontSize: 14, fontWeight: '700' }}>
                    {clinician.name || 'Clinician'}
                  </Text>
                  <Text style={{ color: colors.muted, fontSize: 12, marginTop: 3 }}>
                    {clinician.department || 'Consultation'}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}
      </View>

      <ActionButton label="Register patient and assign" onPress={submitRegistration} loading={pending} disabled={!clinicians.length} />
    </Panel>
  );
}
