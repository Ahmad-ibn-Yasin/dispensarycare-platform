import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Constants from 'expo-constants';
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
import { DeviceCoords, requestDeviceLocation } from '../../services/locationService';
import apiClient, { extractApiErrorMessage } from '../../api/client';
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
  const [coords, setCoords] = useState<DeviceCoords | null>(null);
  const [categories, setCategories] = useState<MedicineCategory[]>([]);
  const [medicines, setMedicines] = useState<PublicMedicine[]>([]);
  const [pharmacies, setPharmacies] = useState<PublicPharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updateAvailableVersion, setUpdateAvailableVersion] = useState<string | null>(null);

  useEffect(() => {
    const localVer = Constants.expoConfig?.version || '1.1.0';
    const isNewer = (remote: string, local: string) => {
      const r = remote.split('.').map((n) => parseInt(n, 10) || 0);
      const l = local.split('.').map((n) => parseInt(n, 10) || 0);
      for (let i = 0; i < Math.max(r.length, l.length); i++) {
        if ((r[i] || 0) > (l[i] || 0)) return true;
        if ((r[i] || 0) < (l[i] || 0)) return false;
      }
      return false;
    };
    apiClient
      .get('/health/')
      .then((res) => {
        const latest = res.data?.latest_mobile_version;
        if (latest && isNewer(latest, localVer)) {
          setUpdateAvailableVersion(latest);
        }
      })
      .catch(() => {});
  }, []);

  const loadData = useCallback(
    async (activeCoords: DeviceCoords | null = coords) => {
      try {
        setError(null);
        const cityFallback = !activeCoords && user?.city ? user.city : undefined;
        const [cats, meds, pharms] = await Promise.all([
          fetchCategories(),
          fetchPublicMedicines({
            city: cityFallback,
            lat: activeCoords?.lat,
            lng: activeCoords?.lng,
          }),
          fetchPublicPharmacies({
            city: cityFallback,
            lat: activeCoords?.lat,
            lng: activeCoords?.lng,
          }),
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
    },
    [coords, user?.city]
  );

  useEffect(() => {
    void (async () => {
      const loc = await requestDeviceLocation();
      const active = loc.status === 'granted' && loc.coords ? loc.coords : null;
      if (active) setCoords(active);
      await loadData(active);
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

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
        {/* Compact Top Bar */}
        <View style={styles.topBar}>
          <BrandLogo size="sm" />
          <TouchableOpacity
            onPress={() => navigation.navigate('CartCheckout')}
            style={styles.cartBtn}
            accessibilityLabel="Open shopping cart"
          >
            <Ionicons name="cart-outline" size={21} color={COLORS.primaryDark} />
            {totalCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{totalCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        {updateAvailableVersion && (
          <TouchableOpacity
            style={styles.updateBanner}
            onPress={() =>
              Linking.openURL(
                'https://github.com/Ahmad-ibn-Yasin/dispensarycare-platform/releases/latest/download/DispensaryCare.apk'
              )
            }
          >
            <Ionicons name="cloud-download-outline" size={16} color={COLORS.primaryDark} />
            <Text style={styles.updateBannerText}>
              Update v{updateAvailableVersion} available — Tap to download latest APK
            </Text>
          </TouchableOpacity>
        )}

        {/* Greeting & Search */}
        <View style={styles.heroCard}>
          <View style={styles.heroTopRow}>
            <Text style={styles.greeting}>Hello, {firstName}</Text>
            <View style={styles.locPill}>
              <Ionicons name="location-outline" size={12} color="#A7F3D0" />
              <Text style={styles.locPillText}>
                {coords ? 'Near You' : user?.city || 'All Cities'}
              </Text>
            </View>
          </View>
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

            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>
                  {coords ? 'Nearest Pharmacies' : 'Verified Pharmacies'}
                </Text>
                <TouchableOpacity onPress={() => navigation.navigate('Pharmacies')}>
                  <Text style={styles.seeAll}>See All</Text>
                </TouchableOpacity>
              </View>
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
                      <View style={styles.pharmTop}>
                        <View style={styles.pharmIcon}>
                          <Ionicons name="storefront" size={17} color={COLORS.primary} />
                        </View>
                        {p.distance_km != null && (
                          <Text style={styles.pharmDist}>{p.distance_km.toFixed(1)} km</Text>
                        )}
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
  scroll: { paddingHorizontal: SPACING.lg, paddingTop: SPACING.sm, paddingBottom: 24 },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.md,
  },
  updateBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 9,
    marginBottom: SPACING.sm,
  },
  updateBannerText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primaryDark,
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
    ...SHADOWS.card,
  },
  cartBadge: {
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
  cartBadgeText: { color: COLORS.surface, fontSize: 10, fontWeight: '800' },
  heroCard: {
    backgroundColor: COLORS.primaryDark,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    marginBottom: SPACING.lg,
    ...SHADOWS.card,
  },
  heroTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  greeting: { color: '#A7F3D0', fontSize: 12, fontWeight: '700' },
  locPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADII.full,
  },
  locPillText: { color: '#ECFDF5', fontSize: 11, fontWeight: '700' },
  heroTitle: {
    color: COLORS.surface,
    fontSize: 18,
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
    height: 44,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text },
  goBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.sm,
  },
  goBtnText: { color: COLORS.surface, fontSize: 12, fontWeight: '700' },
  centerLoader: { paddingVertical: 36, alignItems: 'center', gap: 10 },
  loaderText: { fontSize: 13, color: COLORS.textSecondary },
  section: { marginBottom: SPACING.lg },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: SPACING.sm,
  },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  seeAll: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  chipsRow: { gap: SPACING.sm, paddingVertical: 2 },
  categoryChip: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.full,
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  categoryChipText: { fontSize: 12, fontWeight: '700', color: COLORS.text },
  pharmRow: { gap: SPACING.md, paddingVertical: 2 },
  pharmCard: {
    width: 168,
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    ...SHADOWS.card,
  },
  pharmTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  pharmIcon: {
    width: 32,
    height: 32,
    borderRadius: RADII.sm,
    backgroundColor: COLORS.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pharmDist: { fontSize: 11, fontWeight: '800', color: COLORS.primaryDark },
  pharmName: { fontSize: 14, fontWeight: '800', color: COLORS.text },
  pharmCity: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
});
