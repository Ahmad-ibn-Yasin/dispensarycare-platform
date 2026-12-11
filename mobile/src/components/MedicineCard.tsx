import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PublicMedicine } from '../types';
import { COLORS, RADII, SHADOWS, SPACING } from '../theme/tokens';

interface MedicineCardProps {
  medicine: PublicMedicine;
  onPress: () => void;
}

export const MedicineCard: React.FC<MedicineCardProps> = ({ medicine, onPress }) => {
  const isOut = medicine.availability_status === 'OUT_OF_STOCK' || medicine.total_available_stock <= 0;
  const isLimited = medicine.availability_status === 'LIMITED_STOCK';

  const badgeBg = isOut
    ? COLORS.dangerLight
    : isLimited
    ? COLORS.warningLight
    : COLORS.successLight;
  const badgeColor = isOut
    ? COLORS.danger
    : isLimited
    ? COLORS.warning
    : COLORS.primaryDark;
  const badgeLabel = isOut
    ? 'Out of Stock'
    : isLimited
    ? `Low Stock (${medicine.total_available_stock})`
    : `In Stock (${medicine.total_available_stock})`;

  const priceText =
    medicine.min_price !== null
      ? `PKR ${medicine.min_price.toFixed(0)}`
      : 'Price N/A';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
    >
      <View style={styles.topRow}>
        <View style={styles.titleWrap}>
          <Text style={styles.name} numberOfLines={1}>
            {medicine.name} {medicine.strength ? `• ${medicine.strength}` : ''}
          </Text>
          <Text style={styles.generic} numberOfLines={1}>
            {[medicine.generic_name, medicine.brand].filter(Boolean).join(' • ') || 'Standard Formulation'}
          </Text>
        </View>
        <View style={[styles.badge, { backgroundColor: badgeBg }]}>
          <Text style={[styles.badgeText, { color: badgeColor }]}>{badgeLabel}</Text>
        </View>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.pharmacyRow}>
          <Ionicons name="storefront-outline" size={14} color={COLORS.teal} />
          <Text style={styles.pharmacyText} numberOfLines={1}>
            {medicine.pharmacy_name} ({medicine.pharmacy_city})
            {medicine.distance_km != null ? ` • ${medicine.distance_km.toFixed(1)} km` : ''}
          </Text>
        </View>
        {medicine.is_prescription_required && (
          <View style={styles.rxPill}>
            <Text style={styles.rxText}>Rx</Text>
          </View>
        )}
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.price}>{priceText}</Text>
        <View style={styles.ctaRow}>
          <Text style={styles.ctaText}>{isOut ? 'View Info' : 'View & Order'}</Text>
          <Ionicons name="chevron-forward" size={15} color={COLORS.primary} />
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  pressed: {
    opacity: 0.92,
    transform: [{ scale: 0.99 }],
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: SPACING.sm,
  },
  titleWrap: {
    flex: 1,
  },
  name: {
    fontSize: 15,
    fontWeight: '800',
    color: COLORS.text,
  },
  generic: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  pharmacyRow: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  pharmacyText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    flex: 1,
  },
  rxPill: {
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: RADII.sm,
    marginLeft: 6,
  },
  rxText: {
    fontSize: 10,
    fontWeight: '800',
    color: COLORS.warning,
  },
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
  },
  price: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.primaryDark,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ctaText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
});
