import type { PropsWithChildren, ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

export const colors = {
  ink: '#16333D',
  muted: '#667D85',
  teal: '#087F8C',
  tealDark: '#075F6A',
  pale: '#E8F4F2',
  line: '#DCE7E8',
  paper: '#FFFFFF',
  background: '#F3F7F7',
  amber: '#A7630B',
  amberPale: '#FFF4DF',
  red: '#B33B42',
  redPale: '#FCEBED',
  green: '#1C775D',
  greenPale: '#E6F4ED',
};

export function Panel({ children, style }: PropsWithChildren<{ style?: object }>) {
  return <View style={[styles.panel, style]}>{children}</View>;
}

export function Eyebrow({ children }: PropsWithChildren) {
  return <Text style={styles.eyebrow}>{children}</Text>;
}

export function SectionTitle({
  title,
  caption,
  right,
}: {
  title: string;
  caption?: string;
  right?: ReactNode;
}) {
  return (
    <View style={styles.sectionHeading}>
      <View style={styles.sectionHeadingText}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {caption ? <Text style={styles.sectionCaption}>{caption}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  secureTextEntry,
  multiline,
  autoCapitalize,
  autoComplete,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'email-address' | 'numeric' | 'phone-pad';
  secureTextEntry?: boolean;
  multiline?: boolean;
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  autoComplete?: 'email' | 'name' | 'off' | 'password' | 'new-password';
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCapitalize={autoCapitalize ?? 'sentences'}
        autoComplete={autoComplete}
        keyboardType={keyboardType ?? 'default'}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8B9DA2"
        secureTextEntry={secureTextEntry}
        style={[styles.input, multiline && styles.multilineInput]}
        value={value}
      />
    </View>
  );
}

export function ChoiceGroup({
  label,
  options,
  value,
  onChange,
  multiple = false,
}: {
  label: string;
  options: string[];
  value: string | string[];
  onChange: (value: string | string[]) => void;
  multiple?: boolean;
}) {
  const selected = Array.isArray(value) ? value : [value];
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <View style={styles.choiceWrap}>
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              key={option}
              onPress={() => {
                if (!multiple) {
                  onChange(option);
                } else {
                  const next = active
                    ? selected.filter((item) => item !== option)
                    : [...selected, option];
                  onChange(next);
                }
              }}
              style={[styles.choice, active && styles.choiceActive]}
            >
              <Text style={[styles.choiceText, active && styles.choiceTextActive]}>{option}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ActionButton({
  label,
  onPress,
  variant = 'primary',
  disabled = false,
  loading = false,
  compact = false,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'danger';
  disabled?: boolean;
  loading?: boolean;
  compact?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'danger' && styles.buttonDanger,
        compact && styles.buttonCompact,
        (disabled || loading) && styles.buttonDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'secondary' ? colors.teal : colors.paper} size="small" />
      ) : (
        <Text
          style={[
            styles.buttonText,
            variant === 'secondary' && styles.buttonTextSecondary,
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}

export function Notice({
  children,
  kind = 'error',
}: PropsWithChildren<{ kind?: 'error' | 'success' | 'info' }>) {
  return (
    <View
      accessibilityRole={kind === 'error' ? 'alert' : 'text'}
      style={[
        styles.notice,
        kind === 'success' && styles.noticeSuccess,
        kind === 'info' && styles.noticeInfo,
      ]}
    >
      <Text
        style={[
          styles.noticeText,
          kind === 'success' && styles.noticeSuccessText,
          kind === 'info' && styles.noticeInfoText,
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

export function Badge({
  children,
  tone = 'teal',
}: PropsWithChildren<{ tone?: 'teal' | 'amber' | 'red' | 'green' | 'neutral' }>) {
  return (
    <View
      style={[
        styles.badge,
        tone === 'amber' && styles.badgeAmber,
        tone === 'red' && styles.badgeRed,
        tone === 'green' && styles.badgeGreen,
        tone === 'neutral' && styles.badgeNeutral,
      ]}
    >
      <Text
        style={[
          styles.badgeText,
          tone === 'amber' && styles.badgeAmberText,
          tone === 'red' && styles.badgeRedText,
          tone === 'green' && styles.badgeGreenText,
          tone === 'neutral' && styles.badgeNeutralText,
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

export const styles = StyleSheet.create({
  panel: {
    backgroundColor: colors.paper,
    borderColor: colors.line,
    borderRadius: 18,
    borderWidth: 1,
    marginBottom: 14,
    padding: 16,
  },
  eyebrow: {
    color: colors.teal,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: 6,
  },
  sectionHeading: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionHeadingText: {
    flex: 1,
  },
  sectionTitle: {
    color: colors.ink,
    fontSize: 17,
    fontWeight: '800',
  },
  sectionCaption: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 3,
  },
  field: {
    marginBottom: 14,
  },
  fieldLabel: {
    color: colors.ink,
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 7,
  },
  input: {
    backgroundColor: '#FBFDFD',
    borderColor: colors.line,
    borderRadius: 11,
    borderWidth: 1,
    color: colors.ink,
    fontSize: 15,
    minHeight: 48,
    paddingHorizontal: 13,
    paddingVertical: 11,
  },
  multilineInput: {
    minHeight: 88,
    textAlignVertical: 'top',
  },
  choiceWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  choice: {
    backgroundColor: '#F8FBFB',
    borderColor: colors.line,
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  choiceActive: {
    backgroundColor: colors.pale,
    borderColor: colors.teal,
  },
  choiceText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: '700',
  },
  choiceTextActive: {
    color: colors.tealDark,
  },
  button: {
    alignItems: 'center',
    backgroundColor: colors.teal,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 48,
    paddingHorizontal: 17,
    paddingVertical: 12,
  },
  buttonSecondary: {
    backgroundColor: colors.pale,
    borderColor: '#C4DFDC',
    borderWidth: 1,
  },
  buttonDanger: {
    backgroundColor: colors.red,
  },
  buttonCompact: {
    alignSelf: 'flex-start',
    minHeight: 39,
    paddingHorizontal: 13,
    paddingVertical: 9,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  buttonText: {
    color: colors.paper,
    fontSize: 14,
    fontWeight: '800',
  },
  buttonTextSecondary: {
    color: colors.tealDark,
  },
  notice: {
    backgroundColor: colors.redPale,
    borderColor: '#F0C9CD',
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 14,
    padding: 12,
  },
  noticeSuccess: {
    backgroundColor: colors.greenPale,
    borderColor: '#C8E7D7',
  },
  noticeInfo: {
    backgroundColor: colors.amberPale,
    borderColor: '#F0D8AE',
  },
  noticeText: {
    color: colors.red,
    fontSize: 13,
    lineHeight: 19,
  },
  noticeSuccessText: {
    color: colors.green,
  },
  noticeInfoText: {
    color: colors.amber,
  },
  badge: {
    alignSelf: 'flex-start',
    backgroundColor: colors.pale,
    borderRadius: 999,
    paddingHorizontal: 9,
    paddingVertical: 5,
  },
  badgeAmber: {
    backgroundColor: colors.amberPale,
  },
  badgeRed: {
    backgroundColor: colors.redPale,
  },
  badgeGreen: {
    backgroundColor: colors.greenPale,
  },
  badgeNeutral: {
    backgroundColor: '#EEF2F3',
  },
  badgeText: {
    color: colors.tealDark,
    fontSize: 11,
    fontWeight: '800',
  },
  badgeAmberText: {
    color: colors.amber,
  },
  badgeRedText: {
    color: colors.red,
  },
  badgeGreenText: {
    color: colors.green,
  },
  badgeNeutralText: {
    color: colors.muted,
  },
});
