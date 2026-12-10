import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/AuthContext';
import { extractApiErrorMessage } from '../../api/client';
import { AnimatedButton } from '../../components/AnimatedButton';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { COLORS, RADII, SHADOWS, SPACING } from '../../theme/tokens';

export const CustomerProfileScreen: React.FC = () => {
  const { user, updateProfile, changePassword, resendOtp, verifyOtp, signOut } = useAuth();

  const [firstName, setFirstName] = useState(user?.first_name || '');
  const [lastName, setLastName] = useState(user?.last_name || '');
  const [phone, setPhone] = useState(user?.phone_number || '');
  const [city, setCity] = useState(user?.city || '');
  const [area, setArea] = useState(user?.area || '');
  const [address, setAddress] = useState(user?.address || '');

  const [curPassword, setCurPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [otpInput, setOtpInput] = useState('');
  const [showOtpBox, setShowOtpBox] = useState(false);

  const [saving, setSaving] = useState(false);
  const [changingPw, setChangingPw] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  if (!user) return null;

  const handleSaveProfile = async () => {
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await updateProfile({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        phone_number: phone.trim(),
        city: city.trim(),
        area: area.trim(),
        address: address.trim(),
      });
      setMsg('Profile updated and synchronized with DispensaryCare.');
    } catch (e) {
      setErr(extractApiErrorMessage(e, 'Could not update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (!curPassword || !newPassword || newPassword !== confirmPassword) {
      setErr('Please enter your current password and matching new passwords.');
      return;
    }
    setChangingPw(true);
    setMsg(null);
    setErr(null);
    try {
      const m = await changePassword(curPassword, newPassword, confirmPassword);
      setCurPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setMsg(m);
    } catch (e) {
      setErr(extractApiErrorMessage(e, 'Could not change password.'));
    } finally {
      setChangingPw(false);
    }
  };

  const handleSendOtp = async () => {
    setMsg(null);
    setErr(null);
    try {
      const res = await resendOtp(user.email);
      setShowOtpBox(true);
      setMsg(res.message);
    } catch (e) {
      setErr(extractApiErrorMessage(e, 'Could not send verification code.'));
    }
  };

  const handleVerifyOtp = async () => {
    setMsg(null);
    setErr(null);
    try {
      const res = await verifyOtp(user.email, otpInput);
      setShowOtpBox(false);
      setOtpInput('');
      setMsg(res.message);
    } catch (e) {
      setErr(extractApiErrorMessage(e, 'Invalid or expired verification code.'));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <View style={styles.headerRow}>
          <Text style={styles.title}>Profile & Security</Text>
          <TouchableOpacity
            onPress={() =>
              Alert.alert('Sign Out', 'Sign out of DispensaryCare?', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
              ])
            }
            style={styles.logoutBtn}
          >
            <Ionicons name="log-out-outline" size={16} color={COLORS.danger} />
            <Text style={styles.logoutText}>Sign Out</Text>
          </TouchableOpacity>
        </View>

        <FeedbackBanner type="error" message={err} />
        <FeedbackBanner type="success" message={msg} />

        {/* Email Verification Status */}
        <View style={styles.card}>
          <Text style={styles.emailText}>{user.email}</Text>
          <View style={styles.verRow}>
            <Ionicons
              name={user.is_email_verified ? 'checkmark-circle' : 'alert-circle'}
              size={16}
              color={user.is_email_verified ? COLORS.primary : COLORS.warning}
            />
            <Text
              style={[
                styles.verText,
                { color: user.is_email_verified ? COLORS.primaryDark : COLORS.warning },
              ]}
            >
              {user.is_email_verified ? 'Email Verified' : 'Email Unverified (Required for Checkout)'}
            </Text>
          </View>
          {!user.is_email_verified && (
            <View style={{ marginTop: SPACING.md }}>
              {!showOtpBox ? (
                <AnimatedButton title="Send Verification OTP" variant="outline" onPress={handleSendOtp} />
              ) : (
                <>
                  <TextInput
                    style={styles.input}
                    value={otpInput}
                    onChangeText={setOtpInput}
                    placeholder="Enter 6-digit OTP"
                    keyboardType="number-pad"
                    maxLength={6}
                  />
                  <AnimatedButton title="Verify Email" onPress={handleVerifyOtp} />
                </>
              )}
            </View>
          )}
        </View>

        {/* Edit Profile */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          <Text style={styles.label}>First Name</Text>
          <TextInput style={styles.input} value={firstName} onChangeText={setFirstName} />
          <Text style={styles.label}>Last Name</Text>
          <TextInput style={styles.input} value={lastName} onChangeText={setLastName} />
          <Text style={styles.label}>Phone Number</Text>
          <TextInput style={styles.input} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <Text style={styles.label}>City</Text>
          <TextInput style={styles.input} value={city} onChangeText={setCity} />
          <Text style={styles.label}>Area</Text>
          <TextInput style={styles.input} value={area} onChangeText={setArea} />
          <Text style={styles.label}>Address</Text>
          <TextInput style={styles.input} value={address} onChangeText={setAddress} />
          <AnimatedButton title="Save Profile" onPress={handleSaveProfile} loading={saving} />
        </View>

        {/* Change Password */}
        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Change Password</Text>
          <Text style={styles.label}>Current Password</Text>
          <TextInput style={styles.input} value={curPassword} onChangeText={setCurPassword} secureTextEntry />
          <Text style={styles.label}>New Password</Text>
          <TextInput style={styles.input} value={newPassword} onChangeText={setNewPassword} secureTextEntry />
          <Text style={styles.label}>Confirm New Password</Text>
          <TextInput style={styles.input} value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
          <AnimatedButton
            title="Update Password"
            variant="secondary"
            onPress={handleChangePassword}
            loading={changingPw}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, paddingBottom: 32, gap: SPACING.md },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: COLORS.dangerLight,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  logoutText: { fontSize: 12, fontWeight: '700', color: COLORS.danger },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  emailText: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  verRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 },
  verText: { fontSize: 12, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.md },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  input: {
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    fontSize: 14,
    color: COLORS.text,
    marginBottom: SPACING.md,
  },
});
