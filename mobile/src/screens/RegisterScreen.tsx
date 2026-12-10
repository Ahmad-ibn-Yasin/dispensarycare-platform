import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { AnimatedButton } from '../components/AnimatedButton';
import { FeedbackBanner } from '../components/FeedbackBanner';
import { extractApiErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { clearPendingRegistration, getPendingRegistration } from '../services/authStorage';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';
import { AuthStackParamList } from './LoginScreen';

type Props = NativeStackScreenProps<AuthStackParamList, 'Register'>;

export const RegisterScreen: React.FC<Props> = ({ navigation }) => {
  const { registerCustomer, verifyOtp, resendOtp, updatePendingEmail } = useAuth();

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [editingEmail, setEditingEmail] = useState(false);
  const [newEmailInput, setNewEmailInput] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [area, setArea] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [otp, setOtp] = useState('');

  const [cooldown, setCooldown] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void getPendingRegistration().then((saved) => {
      if (mounted && saved?.email && saved?.pending_token) {
        setEmail(saved.email);
        setPendingToken(saved.pending_token);
        setStep('otp');
        setInfoMsg(`Resumed pending verification for ${saved.email}.`);
      }
    });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleRegister = async () => {
    if (!fullName.trim() || !email.trim() || !phone.trim() || !city.trim() || !password) {
      setError('Please fill in all required fields.');
      return;
    }
    if (password !== passwordConfirm) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    setError(null);
    setInfoMsg(null);

    try {
      const res = await registerCustomer({
        full_name: fullName.trim(),
        email: email.trim().toLowerCase(),
        phone_number: phone.trim(),
        city: city.trim(),
        area: area.trim(),
        password,
        password_confirm: passwordConfirm,
      });
      setInfoMsg(res.message);
      if (res.pending_token) setPendingToken(res.pending_token);
      setCooldown(res.cooldown_seconds ?? 60);
      setStep('otp');
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Registration failed. Please verify your details.'));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.trim().length < 4) {
      setError('Please enter the 6-digit verification code sent to your email.');
      return;
    }

    setLoading(true);
    setError(null);
    setInfoMsg(null);

    try {
      await verifyOtp(email, otp);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Invalid or expired verification code.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    setLoading(true);
    setError(null);
    setInfoMsg(null);

    try {
      const res = await resendOtp(email);
      setInfoMsg(res.message);
      setCooldown(res.cooldown_seconds || 60);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not resend verification code.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={18} color={COLORS.primaryDark} />
            <Text style={styles.backText}>Back to Sign In</Text>
          </TouchableOpacity>

          <View style={styles.card}>
            <Text style={styles.title}>
              {step === 'form' ? 'Create Customer Account' : 'Verify Your Email'}
            </Text>
            <Text style={styles.subtitle}>
              {step === 'form'
                ? 'One DispensaryCare account works across both web and mobile.'
                : `Enter the 6-digit code sent to ${email.trim().toLowerCase()}`}
            </Text>

            <FeedbackBanner type="error" message={error} />
            <FeedbackBanner type="success" message={infoMsg} />

            {step === 'form' ? (
              <>
                <Text style={styles.label}>Full Name *</Text>
                <TextInput
                  style={styles.input}
                  value={fullName}
                  onChangeText={setFullName}
                  placeholder="e.g., Tariq Mahmood"
                  placeholderTextColor="#94A3B8"
                />

                <Text style={styles.label}>Email Address *</Text>
                <TextInput
                  style={styles.input}
                  value={email}
                  onChangeText={setEmail}
                  placeholder="you@example.com"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  keyboardType="email-address"
                />

                <Text style={styles.label}>Phone Number *</Text>
                <TextInput
                  style={styles.input}
                  value={phone}
                  onChangeText={setPhone}
                  placeholder="03001234567"
                  placeholderTextColor="#94A3B8"
                  keyboardType="phone-pad"
                />

                <View style={styles.row}>
                  <View style={styles.half}>
                    <Text style={styles.label}>City *</Text>
                    <TextInput
                      style={styles.input}
                      value={city}
                      onChangeText={setCity}
                      placeholder="Mianwali"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>
                  <View style={styles.half}>
                    <Text style={styles.label}>Area (Optional)</Text>
                    <TextInput
                      style={styles.input}
                      value={area}
                      onChangeText={setArea}
                      placeholder="PAF Colony"
                      placeholderTextColor="#94A3B8"
                    />
                  </View>
                </View>

                <Text style={styles.label}>Password *</Text>
                <TextInput
                  style={styles.input}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Minimum 8 characters"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                />

                <Text style={styles.label}>Confirm Password *</Text>
                <TextInput
                  style={styles.input}
                  value={passwordConfirm}
                  onChangeText={setPasswordConfirm}
                  placeholder="Re-enter password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry
                />

                <AnimatedButton
                  title="Create Account"
                  onPress={handleRegister}
                  loading={loading}
                  style={styles.submitBtn}
                />
              </>
            ) : (
              <>
                <Text style={styles.label}>6-Digit Verification Code</Text>
                <TextInput
                  style={[styles.input, styles.otpInput]}
                  value={otp}
                  onChangeText={setOtp}
                  placeholder="123456"
                  placeholderTextColor="#94A3B8"
                  keyboardType="number-pad"
                  maxLength={6}
                />

                <AnimatedButton
                  title="Verify & Sign In"
                  onPress={handleVerifyOtp}
                  loading={loading}
                  style={styles.submitBtn}
                />

                <TouchableOpacity
                  onPress={handleResend}
                  disabled={cooldown > 0 || loading}
                  style={styles.resendBtn}
                >
                  <Text
                    style={[
                      styles.resendText,
                      cooldown > 0 && styles.resendDisabled,
                    ]}
                  >
                    {cooldown > 0
                      ? `Resend code in ${cooldown}s`
                      : "Didn't receive code? Resend OTP"}
                  </Text>
                </TouchableOpacity>

                {pendingToken && (
                  <View style={{ marginTop: SPACING.md }}>
                    {!editingEmail ? (
                      <TouchableOpacity
                        onPress={() => {
                          setNewEmailInput(email);
                          setEditingEmail(true);
                        }}
                        style={styles.resendBtn}
                      >
                        <Text style={styles.resendText}>Wrong email? Change Email Address</Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={{ marginTop: SPACING.sm }}>
                        <Text style={styles.label}>Corrected Email Address</Text>
                        <TextInput
                          style={styles.input}
                          value={newEmailInput}
                          onChangeText={setNewEmailInput}
                          autoCapitalize="none"
                          keyboardType="email-address"
                          placeholder="new-email@example.com"
                          placeholderTextColor="#94A3B8"
                        />
                        <AnimatedButton
                          title="Update Email & Send New OTP"
                          variant="outline"
                          loading={loading}
                          onPress={async () => {
                            if (!newEmailInput.includes('@')) {
                              setError('Please enter a valid email address.');
                              return;
                            }
                            setLoading(true);
                            setError(null);
                            setInfoMsg(null);
                            try {
                              const r = await updatePendingEmail(pendingToken, newEmailInput);
                              setEmail(r.email);
                              setEditingEmail(false);
                              setCooldown(r.cooldown_seconds || 60);
                              setInfoMsg(r.message);
                            } catch (e) {
                              setError(extractApiErrorMessage(e, 'Could not update email address.'));
                            } finally {
                              setLoading(false);
                            }
                          }}
                        />
                      </View>
                    )}
                    <TouchableOpacity
                      onPress={async () => {
                        await clearPendingRegistration();
                        setPendingToken(null);
                        setStep('form');
                        setInfoMsg(null);
                        setError(null);
                      }}
                      style={styles.resendBtn}
                    >
                      <Text style={[styles.resendText, { color: COLORS.textSecondary }]}>
                        Start Over
                      </Text>
                    </TouchableOpacity>
                  </View>
                )}
              </>
            )}

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Already have an account? </Text>
              <TouchableOpacity onPress={() => navigation.navigate('Login')}>
                <Text style={styles.footerLink}>Sign In</Text>
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    padding: SPACING.xl,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: SPACING.md,
  },
  backText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primaryDark,
  },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  title: {
    fontSize: 21,
    fontWeight: '800',
    color: COLORS.text,
  },
  subtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SPACING.lg,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 5,
  },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 46,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
  otpInput: {
    textAlign: 'center',
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: 6,
  },
  row: {
    flexDirection: 'row',
    gap: SPACING.md,
  },
  half: {
    flex: 1,
  },
  submitBtn: {
    marginTop: SPACING.xs,
  },
  resendBtn: {
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  resendText: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  resendDisabled: {
    color: COLORS.textSecondary,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: SPACING.lg,
  },
  footerText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  footerLink: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
