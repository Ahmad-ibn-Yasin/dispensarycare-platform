import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute } from '@react-navigation/native';
import { fetchCategories, fetchPublicMedicines } from '../../services/marketplaceApi';
import { extractApiErrorMessage } from '../../api/client';
import { MedicineCategory, PublicMedicine } from '../../types';
import { MedicineCard } from '../../components/MedicineCard';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { EmptyState } from '../../components/EmptyState';
import { useCart } from '../../context/CartContext';
import { COLORS, RADII, SPACING } from '../../theme/tokens';

export const MedicineSearchScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const { totalCount } = useCart();

  const [query, setQuery] = useState<string>(route.params?.initialQuery || '');
  const [selectedCategory, setSelectedCategory] = useState<string>(
    route.params?.initialCategory || 'ALL'
  );
  const [pharmacyId, setPharmacyId] = useState<number | undefined>(route.params?.pharmacyId);
  const [pharmacyName, setPharmacyName] = useState<string | undefined>(route.params?.pharmacyName);

  const [categories, setCategories] = useState<MedicineCategory[]>([]);
  const [medicines, setMedicines] = useState<PublicMedicine[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (route.params?.initialQuery !== undefined) {
      setQuery(route.params.initialQuery);
    }
    if (route.params?.initialCategory !== undefined) {
      setSelectedCategory(route.params.initialCategory);
    }
    if (route.params?.pharmacyId !== undefined) {
      setPharmacyId(route.params.pharmacyId);
      setPharmacyName(route.params.pharmacyName);
    }
  }, [route.params]);

  const loadResults = useCallback(async () => {
    try {
      setError(null);
      const [cats, meds] = await Promise.all([
        categories.length === 0 ? fetchCategories() : Promise.resolve(categories),
        fetchPublicMedicines({
          search: query.trim() || undefined,
          category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
          pharmacy_id: pharmacyId,
        }),
      ]);
      if (categories.length === 0) setCategories(cats);
      setMedicines(meds);
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to search medicines right now.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [categories, pharmacyId, query, selectedCategory]);

  useEffect(() => {
    setLoading(true);
    void loadResults();
  }, [selectedCategory, pharmacyId]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Find Medicines</Text>
        <TouchableOpacity
          onPress={() => navigation.navigate('CartCheckout')}
          style={styles.cartBtn}
        >
          <Ionicons name="cart-outline" size={21} color={COLORS.primaryDark} />
          {totalCount > 0 && (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{totalCount}</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Search Bar */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => {
            setLoading(true);
            void loadResults();
          }}
          placeholder="Search medicine name, generic or brand..."
          placeholderTextColor="#94A3B8"
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              setQuery('');
              setLoading(true);
              void fetchPublicMedicines({
                category: selectedCategory !== 'ALL' ? selectedCategory : undefined,
                pharmacy_id: pharmacyId,
              }).then(setMedicines).finally(() => setLoading(false));
            }}
          >
            <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Active Pharmacy Filter Chip */}
      {pharmacyId && (
        <View style={styles.filterBanner}>
          <Text style={styles.filterBannerText}>
            Pharmacy: {pharmacyName || `#${pharmacyId}`}
          </Text>
          <TouchableOpacity
            onPress={() => {
              setPharmacyId(undefined);
              setPharmacyName(undefined);
            }}
          >
            <Text style={styles.clearFilter}>Clear</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Category Chips */}
      <View style={styles.chipsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          <Pressable
            onPress={() => setSelectedCategory('ALL')}
            style={[styles.chip, selectedCategory === 'ALL' && styles.chipActive]}
          >
            <Text style={[styles.chipText, selectedCategory === 'ALL' && styles.chipTextActive]}>
              All
            </Text>
          </Pressable>
          {categories.map((c) => {
            const active = selectedCategory === c.name;
            return (
              <Pressable
                key={c.id}
                onPress={() => setSelectedCategory(c.name)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {c.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.listWrap}>
        <FeedbackBanner type="error" message={error} />
        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={medicines}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void loadResults();
                }}
                tintColor={COLORS.primary}
                colors={[COLORS.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="search-outline"
                title="No Matching Medicines"
                subtitle="Try another keyword, clear your category filter, or check back later."
              />
            }
            renderItem={({ item }) => (
              <MedicineCard
                medicine={item}
                onPress={() => navigation.navigate('MedicineDetail', { medicine: item })}
              />
            )}
          />
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.sm,
    paddingBottom: SPACING.md,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    color: COLORS.text,
  },
  cartBtn: {
    width: 40,
    height: 40,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 17,
    height: 17,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { color: COLORS.surface, fontSize: 10, fontWeight: '800' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 46,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14, color: COLORS.text },
  filterBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    marginTop: SPACING.sm,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  filterBannerText: { fontSize: 12, fontWeight: '700', color: COLORS.primaryDark },
  clearFilter: { fontSize: 12, fontWeight: '800', color: COLORS.danger },
  chipsContainer: { marginTop: SPACING.md, marginBottom: SPACING.sm },
  chipsRow: { paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: RADII.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.surface },
  listWrap: { flex: 1, paddingHorizontal: SPACING.lg },
  listContent: { paddingTop: SPACING.sm, paddingBottom: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
