import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useCart } from '../../context/CartContext';
import { PublicBatch, PublicMedicine } from '../../types';
import { AnimatedButton } from '../../components/AnimatedButton';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { COLORS, RADII, SHADOWS, SPACING } from '../../theme/tokens';

export const MedicineDetailScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const medicine = route.params?.medicine as PublicMedicine;
  const { addItem, replaceCartWithItem } = useCart();

  const availableBatches = useMemo(
    () => (medicine?.batches || []).filter((b) => b.available_stock > 0),
    [medicine]
  );

  const [selectedBatch, setSelectedBatch] = useState<PublicBatch | null>(
    availableBatches[0] || medicine?.batches?.[0] || null
  );
  const [quantity, setQuantity] = useState(1);
  const [addedMsg, setAddedMsg] = useState<string | null>(null);

  if (!medicine) return null;

  const isUnavailable = !selectedBatch || selectedBatch.available_stock <= 0;
  const unitPrice = selectedBatch ? Number(selectedBatch.selling_price) : 0;

  const handleAddToCart = () => {
    if (!selectedBatch || selectedBatch.available_stock <= 0) return;

    const cartItem = {
      batch_id: selectedBatch.id,
      medicine_id: medicine.id,
      medicine_name: medicine.name,
      strength: medicine.strength,
      batch_number: selectedBatch.batch_number,
      expiry_date: selectedBatch.expiry_date,
      unit_price: unitPrice,
      quantity,
      available_stock: selectedBatch.available_stock,
      pharmacy_id: medicine.pharmacy_id,
      pharmacy_name: medicine.pharmacy_name,
      pharmacy_city: medicine.pharmacy_city,
    };

    const res = addItem(cartItem);
    if (!res.ok) {
      Alert.alert(
        'Different Pharmacy Selected',
        `Your cart currently contains items from ${res.conflictPharmacyName}. Replace your cart with ${medicine.pharmacy_name}?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Replace Cart',
            style: 'destructive',
            onPress: () => {
              replaceCartWithItem(cartItem);
              setAddedMsg(`Added ${quantity} × ${medicine.name} to cart.`);
            },
          },
        ]
      );
      return;
    }

    setAddedMsg(`Added ${quantity} × ${medicine.name} to cart.`);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.navigate('CartCheckout')} style={styles.cartLink}>
          <Ionicons name="cart-outline" size={20} color={COLORS.primary} />
          <Text style={styles.cartLinkText}>Cart</Text>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <FeedbackBanner type="success" message={addedMsg} />

        {/* Medicine Info Card */}
        <View style={styles.card}>
          <View style={styles.badgeRow}>
            {medicine.category_name && (
              <View style={styles.catBadge}>
                <Text style={styles.catText}>{medicine.category_name}</Text>
              </View>
            )}
            {medicine.is_prescription_required && (
              <View style={styles.rxBadge}>
                <Text style={styles.rxText}>Prescription Required</Text>
              </View>
            )}
          </View>

          <Text style={styles.name}>
            {medicine.name} {medicine.strength || ''}
          </Text>
          <Text style={styles.generic}>
            {[medicine.generic_name, medicine.brand, medicine.form].filter(Boolean).join(' • ')}
          </Text>

          {medicine.description ? (
            <Text style={styles.desc}>{medicine.description}</Text>
          ) : null}
        </View>

        {/* Pharmacy Info Card */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Dispensing Pharmacy</Text>
          <View style={styles.pharmRow}>
            <Ionicons name="storefront" size={18} color={COLORS.primary} />
            <Text style={styles.pharmName}>{medicine.pharmacy_name}</Text>
          </View>
          <Text style={styles.pharmAddr}>
            {[medicine.pharmacy_address, medicine.pharmacy_area, medicine.pharmacy_city]
              .filter(Boolean)
              .join(', ')}
          </Text>
          {medicine.pharmacy_phone && (
            <Text style={styles.pharmPhone}>Phone: {medicine.pharmacy_phone}</Text>
          )}
        </View>

        {/* Batch Selection */}
        <View style={styles.card}>
          <Text style={styles.sectionLabel}>Available Batches</Text>
          {medicine.batches.length === 0 ? (
            <Text style={styles.emptyBatch}>No active batches available.</Text>
          ) : (
            medicine.batches.map((b) => {
              const selected = selectedBatch?.id === b.id;
              const out = b.available_stock <= 0;
              return (
                <Pressable
                  key={b.id}
                  disabled={out}
                  onPress={() => {
                    setSelectedBatch(b);
                    setQuantity(1);
                  }}
                  style={[
                    styles.batchRow,
                    selected && styles.batchSelected,
                    out && styles.batchDisabled,
                  ]}
                >
                  <View>
                    <Text style={styles.batchNum}>Batch {b.batch_number}</Text>
                    <Text style={styles.batchExp}>Expires: {b.expiry_date}</Text>
                  </View>
                  <View style={styles.batchRight}>
                    <Text style={styles.batchPrice}>PKR {Number(b.selling_price).toFixed(0)}</Text>
                    <Text style={[styles.batchStock, out && { color: COLORS.danger }]}>
                      {out ? 'Out of stock' : `${b.available_stock} available`}
                    </Text>
                  </View>
                </Pressable>
              );
            })
          )}
        </View>

        {/* Quantity & Add to Cart */}
        <View style={styles.card}>
          <View style={styles.qtyRow}>
            <Text style={styles.sectionLabel}>Quantity</Text>
            <View style={styles.stepper}>
              <TouchableOpacity
                disabled={isUnavailable || quantity <= 1}
                onPress={() => setQuantity((q) => Math.max(1, q - 1))}
                style={styles.stepBtn}
              >
                <Ionicons name="remove" size={18} color={COLORS.text} />
              </TouchableOpacity>
              <Text style={styles.qtyVal}>{quantity}</Text>
              <TouchableOpacity
                disabled={isUnavailable || !selectedBatch || quantity >= selectedBatch.available_stock}
                onPress={() =>
                  setQuantity((q) =>
                    selectedBatch ? Math.min(selectedBatch.available_stock, q + 1) : q
                  )
                }
                style={styles.stepBtn}
              >
                <Ionicons name="add" size={18} color={COLORS.text} />
              </TouchableOpacity>
            </View>
          </View>

          <AnimatedButton
            title={
              isUnavailable
                ? 'Currently Out of Stock'
                : `Add to Cart • PKR ${(unitPrice * quantity).toFixed(0)}`
            }
            onPress={handleAddToCart}
            disabled={isUnavailable}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
  },
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  backText: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  cartLink: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  cartLinkText: { fontSize: 14, fontWeight: '700', color: COLORS.primary },
  scroll: { padding: SPACING.lg, paddingBottom: 32, gap: SPACING.md },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  badgeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 8 },
  catBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  catText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },
  rxBadge: {
    backgroundColor: COLORS.warningLight,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  rxText: { fontSize: 11, fontWeight: '700', color: COLORS.warning },
  name: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  generic: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  desc: { fontSize: 13, color: COLORS.text, lineHeight: 20, marginTop: SPACING.md },
  sectionLabel: { fontSize: 13, fontWeight: '800', color: COLORS.text, marginBottom: 8 },
  pharmRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  pharmName: { fontSize: 15, fontWeight: '800', color: COLORS.primaryDark },
  pharmAddr: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4 },
  pharmPhone: { fontSize: 12, color: COLORS.teal, fontWeight: '700', marginTop: 4 },
  emptyBatch: { fontSize: 13, color: COLORS.textSecondary },
  batchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.background,
  },
  batchSelected: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  batchDisabled: { opacity: 0.5 },
  batchNum: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  batchExp: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  batchRight: { alignItems: 'flex-end' },
  batchPrice: { fontSize: 14, fontWeight: '800', color: COLORS.primaryDark },
  batchStock: { fontSize: 11, fontWeight: '700', color: COLORS.primary, marginTop: 2 },
  qtyRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyVal: { fontSize: 16, fontWeight: '800', color: COLORS.text, minWidth: 22, textAlign: 'center' },
});
