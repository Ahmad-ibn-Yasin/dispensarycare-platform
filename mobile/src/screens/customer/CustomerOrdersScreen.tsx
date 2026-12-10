import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { fetchMyOrders } from '../../services/marketplaceApi';
import { extractApiErrorMessage } from '../../api/client';
import { OrderRecord } from '../../types';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { EmptyState } from '../../components/EmptyState';
import { COLORS, RADII, SHADOWS, SPACING } from '../../theme/tokens';

function statusBadgeStyle(status: string) {
  const s = status.toUpperCase();
  if (s === 'COMPLETED' || s === 'CONFIRMED' || s === 'READY') {
    return { bg: COLORS.successLight, text: COLORS.primaryDark };
  }
  if (s === 'REJECTED' || s === 'CANCELLED') {
    return { bg: COLORS.dangerLight, text: COLORS.danger };
  }
  return { bg: COLORS.warningLight, text: COLORS.warning };
}

export const CustomerOrdersScreen: React.FC = () => {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    try {
      setError(null);
      const data = await fetchMyOrders();
      setOrders(data);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load your orders.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>My Orders</Text>
      </View>

      <View style={styles.body}>
        <FeedbackBanner type="error" message={error} />
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={orders}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void loadOrders();
                }}
                tintColor={COLORS.primary}
                colors={[COLORS.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="receipt-outline"
                title="No Orders Yet"
                subtitle="Your pickup and Cash on Delivery orders will appear here."
              />
            }
            renderItem={({ item }) => {
              const st = statusBadgeStyle(item.status);
              return (
                <Pressable onPress={() => setSelectedOrder(item)} style={styles.card}>
                  <View style={styles.rowBetween}>
                    <Text style={styles.orderNum}>{item.order_number}</Text>
                    <View style={[styles.badge, { backgroundColor: st.bg }]}>
                      <Text style={[styles.badgeText, { color: st.text }]}>
                        {item.status.replace(/_/g, ' ')}
                      </Text>
                    </View>
                  </View>

                  <Text style={styles.pharmacy}>{item.pharmacy_name}</Text>
                  <Text style={styles.meta}>
                    {item.fulfillment_type === 'HOME_DELIVERY' ? 'Home Delivery (COD)' : 'Store Pickup'} •{' '}
                    {item.items?.length || 0} item(s)
                  </Text>

                  <View style={styles.footerRow}>
                    <Text style={styles.amount}>PKR {Number(item.total_amount).toFixed(0)}</Text>
                    <View style={styles.trackRow}>
                      <Text style={styles.trackText}>Track Order</Text>
                      <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
                    </View>
                  </View>
                </Pressable>
              );
            }}
          />
        )}
      </View>

      {/* Order Tracking Modal */}
      <Modal
        visible={Boolean(selectedOrder)}
        animationType="slide"
        transparent
        onRequestClose={() => setSelectedOrder(null)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selectedOrder?.order_number}
              </Text>
              <TouchableOpacity onPress={() => setSelectedOrder(null)}>
                <Ionicons name="close" size={24} color={COLORS.text} />
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <ScrollView contentContainerStyle={styles.modalScroll}>
                <Text style={styles.pharmacy}>{selectedOrder.pharmacy_name}</Text>
                <Text style={styles.meta}>
                  Status: {selectedOrder.status.replace(/_/g, ' ')} • Payment: {selectedOrder.payment_status}
                </Text>
                {selectedOrder.delivery_address ? (
                  <Text style={styles.meta}>
                    Delivery: {selectedOrder.delivery_address} {selectedOrder.delivery_city || ''}
                  </Text>
                ) : null}

                <Text style={styles.subHeading}>Items</Text>
                {selectedOrder.items?.map((it) => (
                  <View key={it.id} style={styles.itemLine}>
                    <Text style={styles.itemLineName}>
                      {it.medicine_name} × {it.quantity}
                    </Text>
                    <Text style={styles.itemLinePrice}>
                      PKR {Number(it.subtotal).toFixed(0)}
                    </Text>
                  </View>
                ))}

                <Text style={styles.subHeading}>Order Timeline</Text>
                {selectedOrder.status_history?.length ? (
                  selectedOrder.status_history.map((h) => (
                    <View key={h.id} style={styles.timelineRow}>
                      <View style={styles.dot} />
                      <View style={styles.timelineContent}>
                        <Text style={styles.timelineStatus}>{h.status.replace(/_/g, ' ')}</Text>
                        {h.notes ? <Text style={styles.timelineNotes}>{h.notes}</Text> : null}
                        <Text style={styles.timelineDate}>
                          {new Date(h.created_at).toLocaleString()}
                        </Text>
                      </View>
                    </View>
                  ))
                ) : (
                  <Text style={styles.meta}>No status updates recorded yet.</Text>
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: SPACING.lg, paddingVertical: SPACING.md },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  body: { flex: 1, paddingHorizontal: SPACING.lg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingBottom: 24 },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  orderNum: { fontSize: 15, fontWeight: '800', color: COLORS.text },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADII.full },
  badgeText: { fontSize: 10, fontWeight: '800' },
  pharmacy: { fontSize: 14, fontWeight: '700', color: COLORS.primaryDark, marginTop: 6 },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 3 },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  amount: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  trackRow: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  trackText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(23,43,53,0.45)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: COLORS.surface,
    borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl,
    maxHeight: '80%',
    padding: SPACING.xl,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  modalTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  modalScroll: { paddingBottom: 24 },
  subHeading: { fontSize: 14, fontWeight: '800', color: COLORS.text, marginTop: SPACING.lg, marginBottom: 8 },
  itemLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  itemLineName: { fontSize: 13, color: COLORS.text, fontWeight: '600' },
  itemLinePrice: { fontSize: 13, color: COLORS.primaryDark, fontWeight: '700' },
  timelineRow: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: COLORS.primary,
    marginTop: 4,
  },
  timelineContent: { flex: 1 },
  timelineStatus: { fontSize: 13, fontWeight: '700', color: COLORS.text },
  timelineNotes: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  timelineDate: { fontSize: 11, color: '#94A3B8', marginTop: 2 },
});
