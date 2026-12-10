import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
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
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { useCart } from '../../context/CartContext';
import {
  fetchCategories,
  fetchPublicMedicines,
  fetchPublicPharmacies,
} from '../../services/marketplaceApi';
import { extractApiErrorMessage } from '../../api/client';
import { MedicineCategory, PublicMedicine, PublicPharmacy } from '../../types';
import { BrandLogo } from '../../components/BrandLogo';
import { MedicineCard } from '../../components/MedicineCard';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { EmptyState } from '../../components/EmptyState';
import { COLORS, RADII, SHADOWS, SPACING } from '../../theme/tokens';

export const CustomerHomeScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();
  const { totalCount } = useCart();

  const [searchInput, setSearchInput] = useState('');
  const [categories, setCategories] = useState<MedicineCategory[]>([]);
  const [medicines, setMedicines] = useState<PublicMedicine[]>([]);
  const [pharmacies, setPharmacies] = useState<PublicPharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const [cats, meds, pharms] = await Promise.all([
        fetchCategories(),
        fetchPublicMedicines(),
        fetchPublicPharmacies(),
      ]);
      setCategories(cats);
      setMedicines(meds.slice(0, 8));
      setPharmacies(pharms.slice(0, 6));
    } catch (err) {
      setError(extractApiErrorMessage(err, 'Unable to load marketplace data.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSearchSubmit = () => {
    navigation.navigate('Search', { initialQuery: searchInput.trim() });
  };

  const firstName = user?.first_name || user?.username || 'Customer';

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              void loadData();
            }}
            tintColor={COLORS.primary}
            colors={[COLORS.primary]}
          />
        }
      >
        {/* Top Bar */}
        <View style={styles.topBar}>
          <View style={styles.brandRow}>
            <BrandLogo size="sm" />
          </View>
          <TouchableOpacity
            onPress={() => navigation.navigate('CartCheckout')}
            style={styles.cartBtn}
            accessibilityLabel="Open shopping cart"
          >
            <Ionicons name="cart-outline" size={22} color={COLORS.primaryDark} />
            {totalCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{totalCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {/* Greeting & Search */}
        <View style={styles.heroCard}>
          <Text style={styles.greeting}>Hello, {firstName}</Text>
          <Text style={styles.heroTitle}>Find Verified Medicines Nearby</Text>

          <View style={styles.searchBar}>
            <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
            <TextInput
              style={styles.searchInput}
              value={searchInput}
              onChangeText={setSearchInput}
              onSubmitEditing={handleSearchSubmit}
              placeholder="Search Panadol, Augmentin, generic..."
              placeholderTextColor="#94A3B8"
              returnKeyType="search"
            />
            {searchInput.length > 0 && (
              <TouchableOpacity onPress={handleSearchSubmit} style={styles.goBtn}>
                <Text style={styles.goBtnText}>Go</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>

        <FeedbackBanner type="error" message={error} />

        {loading ? (
          <View style={styles.centerLoader}>
            <ActivityIndicator size="large" color={COLORS.primary} />
            <Text style={styles.loaderText}>Loading live pharmacy catalog...</Text>
          </View>
        ) : (
          <>
            {/* Categories */}
            {categories.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeader}>
                  <Text style={styles.sectionTitle}>Categories</Text>
                  <TouchableOpacity onPress={() => navigation.navigate('Search', {})}>
                    <Text style={styles.seeAll}>See All</Text>
                  </TouchableOpacity>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
                  {categories.map((cat) => (
                    <Pressable
                      key={cat.id}
                      onPress={() => navigation.navigate('Search', { initialCategory: cat.name })}
                      style={styles.categoryChip}
                    >
                      <Text style={styles.categoryChipText}>{cat.name}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Verified Pharmacies */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Verified Pharmacies</Text>
              {pharmacies.length === 0 ? (
                <EmptyState
                  icon="storefront-outline"
                  title="No Pharmacies Available"
                  subtitle="Approved pharmacies will appear here once active."
                />
              ) : (
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.pharmRow}>
                  {pharmacies.map((p) => (
                    <Pressable
                      key={p.id}
                      onPress={() =>
                        navigation.navigate('Search', {
                          pharmacyId: p.id,
                          pharmacyName: p.name,
                        })
                      }
                      style={styles.pharmCard}
                    >
                      <View style={styles.pharmIcon}>
                        <Ionicons name="storefront" size={18} color={COLORS.primary} />
                      </View>
                      <Text style={styles.pharmName} numberOfLines={1}>{p.name}</Text>
                      <Text style={styles.pharmCity} numberOfLines={1}>
                        {[p.area, p.city].filter(Boolean).join(', ')}
                      </Text>
                    </Pressable>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Featured Medicines */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Available Medicines</Text>
                <TouchableOpacity onPress={() => navigation.navigate('Search', {})}>
                  <Text style={styles.seeAll}>Browse All</Text>
                </TouchableOpacity>
              </View>
              {medicines.length === 0 ? (
                <EmptyState
                  icon="medkit-outline"
                  title="No Medicines Found"
                  subtitle="Pull down to refresh the live pharmacy catalog."
                />
              ) : (
                medicines.map((med) => (
                  <MedicineCard
                    key={med.id}
                    medicine={med}
                    onPress={() => navigation.navigate('MedicineDetail', { medicine: med })}
                  />
                ))
              )}
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.background },
  scroll: { padding: SPACING.lg, paddingBottom: 32 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  brandRow: {
    alignItems: 'flex-start',
  },
  cartBtn: {
    width: 44,
    height: 44,
    borderRadius: RADII.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
    ...SHADOWS.card,
  },
  cartBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  cartBadgeText: {
    color: COLORS.surface,
    fontSize: 10,
    fontWeight: '800',
  },
  heroCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADII.xl,
    padding: SPACING.xl,
    marginBottom: SPACING.lg,
    ...SHADOWS.card,
  },
  greeting: {
    color: '#A7F3D0',
    fontSize: 13,
    fontWeight: '700',
  },
  heroTitle: {
    color: COLORS.surface,
    fontSize: 20,
    fontWeight: '800',
    marginTop: 4,
    marginBottom: SPACING.md,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.surface,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 46,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: COLORS.text,
  },
  goBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  goBtnText: {
    color: COLORS.surface,
    fontSize: 12,
    fontWeight: '700',
  },
  centerLoader: {
    paddingVertical: 40,
    alignItems: 'center',
    gap: 10,
  },
  loaderText: {
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  section: {
    marginBottom: SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
    marginBottom: 8,
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.primary,
  },
  chipsRow: {
    gap: SPACING.sm,
    paddingVertical: 2,
  },
  categoryChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  categoryChipText: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.text,
  },
  pharmRow: {
    gap: SPACING.md,
    paddingVertical: 2,
  },
  pharmCard: {
    width: 170,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  pharmIcon: {
    width: 34,
    height: 34,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  pharmName: {
    fontSize: 14,
    fontWeight: '800',
    color: COLORS.text,
  },
  pharmCity: {
    fontSize: 12,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
});
