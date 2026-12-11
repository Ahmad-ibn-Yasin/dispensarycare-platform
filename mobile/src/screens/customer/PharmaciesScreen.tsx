import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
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
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import { fetchPublicPharmacies } from '../../services/marketplaceApi';
import { DeviceCoords, requestDeviceLocation } from '../../services/locationService';
import { extractApiErrorMessage } from '../../api/client';
import { PublicPharmacy } from '../../types';
import { FeedbackBanner } from '../../components/FeedbackBanner';
import { EmptyState } from '../../components/EmptyState';
import { COLORS, RADII, SHADOWS, SPACING } from '../../theme/tokens';

const CITIES = ['ALL', 'Mianwali', 'Lahore', 'Islamabad', 'Rawalpindi', 'Karachi', 'Peshawar'];

export const PharmaciesScreen: React.FC = () => {
  const navigation = useNavigation<any>();
  const { user } = useAuth();

  const [query, setQuery] = useState('');
  const [city, setCity] = useState<string>(user?.city || 'ALL');
  const [coords, setCoords] = useState<DeviceCoords | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [locating, setLocating] = useState(false);

  const [pharmacies, setPharmacies] = useState<PublicPharmacy[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadPharmacies = useCallback(
    async (activeCoords: DeviceCoords | null = coords, activeCity: string = city) => {
      try {
        setError(null);
        const list = await fetchPublicPharmacies({
          search: query.trim() || undefined,
          city: activeCity !== 'ALL' ? activeCity : undefined,
          lat: activeCoords?.lat,
          lng: activeCoords?.lng,
        });
        setPharmacies(list);
      } catch (err) {
        setError(extractApiErrorMessage(err, 'Unable to load verified pharmacies.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [city, coords, query]
  );

  const handleUseCurrentLocation = useCallback(async () => {
    setLocating(true);
    setGeoMsg(null);
    const res = await requestDeviceLocation();
    setLocating(false);
    if (res.status === 'granted' && res.coords) {
      setCoords(res.coords);
      setCity('ALL');
      setLoading(true);
      await loadPharmacies(res.coords, 'ALL');
    } else {
      setGeoMsg(res.message || 'Location unavailable. Showing city results.');
      setLoading(true);
      await loadPharmacies(null, city);
    }
  }, [city, loadPharmacies]);

  useEffect(() => {
    void handleUseCurrentLocation();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Verified Pharmacies</Text>
          <Text style={styles.subtitle}>
            {coords
              ? 'Sorted nearest to your current location'
              : city !== 'ALL'
              ? `Showing pharmacies in ${city}`
              : 'Showing all verified pharmacies'}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => void handleUseCurrentLocation()}
          disabled={locating}
          style={[styles.gpsBtn, coords && styles.gpsBtnActive]}
        >
          <Ionicons
            name="locate"
            size={16}
            color={coords ? COLORS.surface : COLORS.primary}
          />
          <Text style={[styles.gpsText, coords && styles.gpsTextActive]}>
            {locating ? 'Locating...' : coords ? 'GPS On' : 'Near Me'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={styles.searchWrap}>
        <Ionicons name="search-outline" size={18} color={COLORS.textSecondary} />
        <TextInput
          style={styles.input}
          value={query}
          onChangeText={setQuery}
          onSubmitEditing={() => {
            setLoading(true);
            void loadPharmacies();
          }}
          placeholder="Search pharmacy name, area, or street..."
          placeholderTextColor="#94A3B8"
          returnKeyType="search"
        />
        {query.length > 0 && (
          <TouchableOpacity
            onPress={() => {
              setQuery('');
              setLoading(true);
              void fetchPublicPharmacies({
                city: city !== 'ALL' ? city : undefined,
                lat: coords?.lat,
                lng: coords?.lng,
              })
                .then(setPharmacies)
                .finally(() => setLoading(false));
            }}
          >
            <Ionicons name="close-circle" size={18} color={COLORS.textSecondary} />
          </TouchableOpacity>
        )}
      </View>

      {/* City Selector Chips */}
      <View style={styles.chipsWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {CITIES.map((c) => {
            const active = city === c;
            return (
              <Pressable
                key={c}
                onPress={() => {
                  setCity(c);
                  if (c !== 'ALL') setCoords(null);
                  setLoading(true);
                  void loadPharmacies(c !== 'ALL' ? null : coords, c);
                }}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {c === 'ALL' ? 'All Cities' : c}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.listWrap}>
        <FeedbackBanner type="info" message={geoMsg} />
        <FeedbackBanner type="error" message={error} />

        {loading ? (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={pharmacies}
            keyExtractor={(item) => String(item.id)}
            contentContainerStyle={styles.listContent}
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={() => {
                  setRefreshing(true);
                  void loadPharmacies();
                }}
                tintColor={COLORS.primary}
                colors={[COLORS.primary]}
              />
            }
            ListEmptyComponent={
              <EmptyState
                icon="storefront-outline"
                title="No Pharmacies Found"
                subtitle="Try selecting All Cities or clearing your search."
              />
            }
            renderItem={({ item }) => (
              <View style={styles.card}>
                <View style={styles.cardTop}>
                  <View style={styles.cardTitleWrap}>
                    <Text style={styles.pharmName}>{item.name}</Text>
                    <Text style={styles.pharmLoc}>
                      {[item.area, item.city].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                  {item.distance_km != null ? (
                    <View style={styles.distBadge}>
                      <Ionicons name="navigate-outline" size={12} color={COLORS.primaryDark} />
                      <Text style={styles.distText}>{item.distance_km.toFixed(1)} km</Text>
                    </View>
                  ) : (
                    <View style={styles.verifiedBadge}>
                      <Ionicons name="shield-checkmark" size={12} color={COLORS.primaryDark} />
                      <Text style={styles.verifiedText}>Verified</Text>
                    </View>
                  )}
                </View>

                <Text style={styles.address}>{item.address}</Text>
                {(item.opening_time || item.closing_time) && (
                  <Text style={styles.hours}>
                    Hours: {item.opening_time?.slice(0, 5)} – {item.closing_time?.slice(0, 5)}
                  </Text>
                )}

                <View style={styles.actionsRow}>
                  {item.phone_number ? (
                    <TouchableOpacity
                      onPress={() => void Linking.openURL(`tel:${item.phone_number}`)}
                      style={styles.callBtn}
                    >
                      <Ionicons name="call-outline" size={15} color={COLORS.primaryDark} />
                      <Text style={styles.callText}>Call</Text>
                    </TouchableOpacity>
                  ) : null}
                  <TouchableOpacity
                    onPress={() =>
                      navigation.navigate('Search', {
                        pharmacyId: item.id,
                        pharmacyName: item.name,
                      })
                    }
                    style={styles.browseBtn}
                  >
                    <Text style={styles.browseText}>View Medicines</Text>
                    <Ionicons name="chevron-forward" size={15} color={COLORS.surface} />
                  </TouchableOpacity>
                </View>
              </View>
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
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  gpsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: RADII.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.primary,
  },
  gpsBtnActive: { backgroundColor: COLORS.primary },
  gpsText: { fontSize: 12, fontWeight: '700', color: COLORS.primary },
  gpsTextActive: { color: COLORS.surface },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: SPACING.lg,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    height: 44,
    gap: 8,
  },
  input: { flex: 1, fontSize: 14, color: COLORS.text },
  chipsWrap: { marginTop: SPACING.md, marginBottom: SPACING.sm },
  chipsRow: { paddingHorizontal: SPACING.lg, gap: SPACING.sm },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADII.full,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.textSecondary },
  chipTextActive: { color: COLORS.surface },
  listWrap: { flex: 1, paddingHorizontal: SPACING.lg },
  listContent: { paddingTop: SPACING.xs, paddingBottom: 24 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: {
    backgroundColor: COLORS.surface,
    borderRadius: RADII.lg,
    padding: SPACING.lg,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.md,
    ...SHADOWS.card,
  },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 },
  cardTitleWrap: { flex: 1 },
  pharmName: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  pharmLoc: { fontSize: 12, fontWeight: '600', color: COLORS.teal, marginTop: 2 },
  distBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  distText: { fontSize: 11, fontWeight: '800', color: COLORS.primaryDark },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: COLORS.successLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADII.full,
  },
  verifiedText: { fontSize: 11, fontWeight: '700', color: COLORS.primaryDark },
  address: { fontSize: 13, color: COLORS.textSecondary, marginTop: SPACING.sm },
  hours: { fontSize: 12, color: COLORS.textSecondary, marginTop: 4 },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
    marginTop: SPACING.md,
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  callBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primaryLight,
  },
  callText: { fontSize: 13, fontWeight: '700', color: COLORS.primaryDark },
  browseBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 9,
    borderRadius: RADII.md,
    backgroundColor: COLORS.primary,
  },
  browseText: { fontSize: 13, fontWeight: '700', color: COLORS.surface },
});
