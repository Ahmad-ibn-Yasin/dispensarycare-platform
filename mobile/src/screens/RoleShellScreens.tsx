import React, { useState } from 'react';
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { BrandLogo } from '../components/BrandLogo';
import { EmptyState } from '../components/EmptyState';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';

export const ActiveIdentityHeader: React.FC = () => {
  const { user, signOut } = useAuth();
  if (!user) return null;

  const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || user.username;
  const isPharmacy = user.role === 'PHARMACY_OWNER' || user.role === 'PHARMACY_EMPLOYEE';
  const roleLabel =
    user.role === 'PHARMACY_OWNER'
      ? 'Pharmacy Owner'
      : user.role === 'PHARMACY_EMPLOYEE'
      ? user.role_name || user.employee_role || 'Pharmacy Staff'
      : user.role === 'SUPERADMIN'
      ? 'Platform Super Admin'
      : 'Customer';

  const confirmLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out of DispensaryCare?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: () => void signOut() },
    ]);
  };

  return (
    <View style={styles.headerCard}>
      <View style={styles.headerTop}>
        <View style={styles.headerBrand}>
          <BrandLogo size="sm" />
        </View>
        <TouchableOpacity onPress={confirmLogout} style={styles.logoutBtn}>
          <Ionicons name="log-out-outline" size={18} color={COLORS.danger} />
          <Text style={styles.logoutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.identityBox}>
        {isPharmacy && user.pharmacy ? (
          <View style={styles.pharmacyPill}>
            <Ionicons name="storefront-outline" size={15} color={COLORS.primaryDark} />
            <Text style={styles.pharmacyName}>{user.pharmacy.name}</Text>
            <View
              style={[
                styles.statusBadge,
                {
                  backgroundColor:
                    user.pharmacy.verification_status === 'APPROVED'
                      ? COLORS.successLight
                      : COLORS.warningLight,
                },
              ]}
            >
              <Text
                style={[
                  styles.statusBadgeText,
                  {
                    color:
                      user.pharmacy.verification_status === 'APPROVED'
                        ? COLORS.primaryDark
                        : COLORS.warning,
                  },
                ]}
              >
                {user.pharmacy.verification_status}
              </Text>
            </View>
          </View>
        ) : null}

        <Text style={styles.userName}>{fullName}</Text>
        <Text style={styles.userMeta}>
          {roleLabel} • {user.email}
        </Text>
      </View>
    </View>
  );
};

interface Phase1ShellScreenProps {
  title: string;
  subtitle: string;
  icon: keyof typeof Ionicons.glyphMap;
}

export const Phase1ShellScreen: React.FC<Phase1ShellScreenProps> = ({
  title,
  subtitle,
  icon,
}) => {
  const { user, refreshProfile } = useAuth();
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refreshProfile();
    setRefreshing(false);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        <ActiveIdentityHeader />

        <View style={styles.sectionCard}>
          <Text style={styles.sectionTitle}>{title}</Text>
          <Text style={styles.sectionSubtitle}>{subtitle}</Text>

          <EmptyState
            icon={icon}
            title={`${title} Ready`}
            subtitle="Authenticated via shared production Supabase backend. Full module screens will be added in Phases 2 & 3."
          />

          {user && (
            <View style={styles.metaGrid}>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Account Role</Text>
                <Text style={styles.metaValue}>{user.role}</Text>
              </View>
              <View style={styles.metaItem}>
                <Text style={styles.metaLabel}>Email Verified</Text>
                <Text style={styles.metaValue}>
                  {user.is_email_verified ? 'Verified' : 'Unverified'}
                </Text>
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, gap: SPACING.lg },
  headerCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  headerBrand: {
    alignItems: 'flex-start',
    transform: [{ scale: 0.9 }],
  },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.dangerLight,
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.danger,
  },
  identityBox: {
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  pharmacyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  pharmacyName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADII.full,
  },
  statusBadgeText: {
    fontSize: 10,
    fontWeight: '800',
  },
  userName: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
  },
  userMeta: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  sectionCard: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: COLORS.text,
  },
  sectionSubtitle: {
    fontSize: 13,
    color: COLORS.textSecondary,
    marginTop: 4,
    marginBottom: SPACING.lg,
  },
  metaGrid: {
    flexDirection: 'row',
    gap: SPACING.md,
    marginTop: SPACING.lg,
  },
  metaItem: {
    flex: 1,
    backgroundColor: COLORS.background,
    borderRadius: RADII.md,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  metaLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: COLORS.textSecondary,
  },
  metaValue: {
    fontSize: 13,
    fontWeight: '800',
    color: COLORS.text,
    marginTop: 4,
  },
});
