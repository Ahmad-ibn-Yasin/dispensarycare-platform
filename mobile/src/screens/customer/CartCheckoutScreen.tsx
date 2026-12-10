import React, { useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import { createOrder } from '../../services/marketplaceApi';
import { extractApiErrorMessage } from '../../api/client';
import { AnimatedButton } from '../../components/AnimatedButton';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { EmptyState } from '../../components/EmptyState';
import { COLORS, RADII, SHADOWS, SPACING } from '../../theme/tokens';

export const CartCheckoutScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { items, pharmacyId, pharmacyName, subtotal, updateQuantity, removeItem, clearCart } =
    useCart();

  const [fulfillmentType, setFulfillmentType] = useState<'PICKUP' | 'HOME_DELIVERY'>('PICKUP');
  const [contactPhone, setContactPhone] = useState(user?.phone_number || '');
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [deliveryCity, setDeliveryCity] = useState(user?.city || '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleCheckout = async () => {
    if (submitting || !pharmacyId || items.length === 0) return;

    if (!user?.is_email_verified) {
      setError('Please verify your email address in your Profile before placing an order.');
      return;
    }
    if (!contactPhone.trim() || contactPhone.trim().length < 7) {
      setError('Please enter a valid contact phone number for order confirmation.');
      return;
    }
    if (fulfillmentType === 'HOME_DELIVERY' && !deliveryAddress.trim()) {
      setError('Street address is required for Home Delivery (Cash on Delivery).');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const order = await createOrder({
        pharmacy_id: pharmacyId,
        fulfillment_type: fulfillmentType,
        delivery_address: fulfillmentType === 'HOME_DELIVERY' ? deliveryAddress.trim() : '',
        delivery_city: fulfillmentType === 'HOME_DELIVERY' ? deliveryCity.trim() : '',
        contact_phone: contactPhone.trim(),
        customer_notes: notes.trim(),
        items: items.map((i) => ({ batch_id: i.batch_id, quantity: i.quantity })),
      });
      clearCart();
      Alert.alert(
        'Order Placed',
        `Order ${order.order_number} has been submitted (${order.status.replace(/_/g, ' ')}).`,
        [
          {
            text: 'Track Order',
            onPress: () => navigation.navigate('CustomerTabs', { screen: 'Orders' }),
          },
        ]
      );
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Could not place your order. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={20} color={COLORS.text} />
          <Text style={styles.backText}>Cart & Checkout</Text>
        </TouchableOpacity>
        {items.length > 0 && (
          <TouchableOpacity onPress={clearCart}>
            <Text style={styles.clearText}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        <FeedbackBanner type="error" message={error} />

        {items.length === 0 ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              icon="cart-outline"
              title="Your Cart is Empty"
              subtitle="Browse verified pharmacies and add medicines to place an order."
            />
            <AnimatedButton
              title="Browse Medicines"
              onPress={() => navigation.navigate('CustomerTabs', { screen: 'Search' })}
              style={{ marginTop: SPACING.lg }}
            />
          </View>
        ) : (
          <>
            {!user?.is_email_verified && (
              <FeedbackBanner
                type="info"
                message="Email verification is required before checkout. Open Profile to verify your email."
              />
            )}

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Order from {pharmacyName}</Text>
              {items.map((item) => (
                <View key={item.batch_id} style={styles.itemRow}>
                  <View style={styles.itemInfo}>
                    <Text style={styles.itemName}>
                      {item.medicine_name} {item.strength || ''}
                    </Text>
                    <Text style={styles.itemMeta}>
                      Batch {item.batch_number} • PKR {item.unit_price.toFixed(0)} each
                    </Text>
                  </View>
                  <View style={styles.qtyBox}>
                    <TouchableOpacity
                      onPress={() => updateQuantity(item.batch_id, item.quantity - 1)}
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="remove" size={15} color={COLORS.text} />
                    </TouchableOpacity>
                    <Text style={styles.qtyText}>{item.quantity}</Text>
                    <TouchableOpacity
                      onPress={() => updateQuantity(item.batch_id, item.quantity + 1)}
                      style={styles.qtyBtn}
                    >
                      <Ionicons name="add" size={15} color={COLORS.text} />
                    </TouchableOpacity>
                    <TouchableOpacity
                      onPress={() => removeItem(item.batch_id)}
                      style={styles.trashBtn}
                    >
                      <Ionicons name="trash-outline" size={16} color={COLORS.danger} />
                    </TouchableOpacity>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.card}>
              <Text style={styles.sectionTitle}>Fulfillment & Payment (Cash)</Text>
              <View style={styles.toggleRow}>
                <Pressable
                  onPress={() => setFulfillmentType('PICKUP')}
                  style={[styles.toggleBtn, fulfillmentType === 'PICKUP' && styles.toggleActive]}
                >
                  <Ionicons
                    name="walk-outline"
                    size={16}
                    color={fulfillmentType === 'PICKUP' ? COLORS.surface : COLORS.textSecondary}
                  />
                  <Text
                    style={[
                      styles.toggleText,
                      fulfillmentType === 'PICKUP' && styles.toggleTextActive,
                    ]}
                  >
                    Store Pickup
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setFulfillmentType('HOME_DELIVERY')}
                  style={[
                    styles.toggleBtn,
                    fulfillmentType === 'HOME_DELIVERY' && styles.toggleActive,
                  ]}
                >
                  <Ionicons
                    name="bicycle-outline"
                    size={16}
                    color={
                      fulfillmentType === 'HOME_DELIVERY' ? COLORS.surface : COLORS.textSecondary
                    }
                  />
                  <Text
                    style={[
                      styles.toggleText,
                      fulfillmentType === 'HOME_DELIVERY' && styles.toggleTextActive,
                    ]}
                  >
                    Cash on Delivery
                  </Text>
                </Pressable>
              </View>

              <Text style={styles.label}>Contact Phone *</Text>
              <TextInput
                style={styles.input}
                value={contactPhone}
                onChangeText={setContactPhone}
                placeholder="03001234567"
                placeholderTextColor="#94A3B8"
                keyboardType="phone-pad"
              />

              {fulfillmentType === 'HOME_DELIVERY' && (
                <>
                  <Text style={styles.label}>Delivery Address *</Text>
                  <TextInput
                    style={styles.input}
                    value={deliveryAddress}
                    onChangeText={setDeliveryAddress}
                    placeholder="House, street, sector/colony"
                    placeholderTextColor="#94A3B8"
                  />
                  <Text style={styles.label}>City</Text>
                  <TextInput
                    style={styles.input}
                    value={deliveryCity}
                    onChangeText={setDeliveryCity}
                    placeholder="e.g., Mianwali"
                    placeholderTextColor="#94A3B8"
                  />
                </>
              )}

              <Text style={styles.label}>Notes (Optional)</Text>
              <TextInput
                style={styles.input}
                value={notes}
                onChangeText={setNotes}
                placeholder="Any delivery or pickup instructions"
                placeholderTextColor="#94A3B8"
              />
            </View>

            <View style={styles.card}>
              <View style={styles.totalRow}>
                <Text style={styles.totalLabel}>Total (Cash)</Text>
                <Text style={styles.totalVal}>PKR {subtotal.toFixed(0)}</Text>
              </View>
              <AnimatedButton
                title="Place Order"
                onPress={handleCheckout}
                loading={submitting}
                disabled={submitting}
              />
            </View>
          </>
        )}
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
  backBtn: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  backText: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  clearText: { fontSize: 13, fontWeight: '700', color: COLORS.danger },
  scroll: { padding: SPACING.lg, paddingBottom: 32, gap: SPACING.md },
  emptyWrap: { marginTop: SPACING.xl },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.text, marginBottom: SPACING.md },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  itemInfo: { flex: 1, paddingRight: SPACING.sm },
  itemName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  itemMeta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  qtyBox: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  qtyBtn: {
    width: 28,
    height: 28,
    borderRadius: RADII.sm,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: { fontSize: 13, fontWeight: '800', minWidth: 18, textAlign: 'center' },
  trashBtn: { padding: 4, marginLeft: 4 },
  toggleRow: {
    flexDirection: 'row',
    backgroundColor: COLORS.surfaceMuted,
    borderRadius: RADII.md,
    padding: 4,
    marginBottom: SPACING.md,
    gap: 4,
  },
  toggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    borderRadius: RADII.sm,
    gap: 6,
  },
  toggleActive: { backgroundColor: COLORS.primary },
  toggleText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  toggleTextActive: { color: COLORS.surface },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.text, marginBottom: 5 },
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
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  totalLabel: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  totalVal: { fontSize: 20, fontWeight: '800', color: COLORS.primaryDark },
});
