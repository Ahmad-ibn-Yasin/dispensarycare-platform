import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import mobileApiClient from './src/api/client';

export default function App() {
  const [healthStatus, setHealthStatus] = useState<string>('Checking...');
  const [dbStatus, setDbStatus] = useState<string>('...');
  const [loading, setLoading] = useState<boolean>(true);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await mobileApiClient.get('/health/');
      setHealthStatus(res.data.status);
      setDbStatus(res.data.database);
    } catch (e: any) {
      setHealthStatus('Offline / Connecting');
      setDbStatus('Waiting for host API');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="light" />
      <ScrollView contentContainerStyle={styles.content}>
        
        {/* Brand Header */}
        <View style={styles.header}>
          <Text style={styles.brandTitle}>Dispensary<Text style={styles.brandAccent}>Care</Text></Text>
          <Text style={styles.tagline}>Your Medicine, Your Pharmacy, One Platform.</Text>
        </View>

        {/* Status Card */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>System Connectivity</Text>
          <View style={styles.row}>
            <Text style={styles.label}>Backend API:</Text>
            <Text style={[styles.value, healthStatus === 'online' ? styles.online : styles.offline]}>
              {healthStatus.toUpperCase()}
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Database:</Text>
            <Text style={styles.value}>{dbStatus}</Text>
          </View>
          <TouchableOpacity style={styles.button} onPress={fetchHealth} disabled={loading}>
            {loading ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <Text style={styles.buttonText}>Ping Backend</Text>
            )}
          </TouchableOpacity>
        </View>

        {/* Features Preview */}
        <View style={styles.card}>
          <Text style={styles.cardHeader}>Mobile Platform Modules</Text>
          <Text style={styles.bullet}>• Search nearby pharmacies via OpenStreetMap</Text>
          <Text style={styles.bullet}>• Search & compare medicine prices across stores</Text>
          <Text style={styles.bullet}>• Order for pickup or Home Delivery (Cash)</Text>
          <Text style={styles.bullet}>• Pharmacy Owner Mobile Quick Stats & Alerts</Text>
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Namal University Mianwali • Semester 05 ENT Project</Text>
        </View>

      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a',
  },
  content: {
    padding: 20,
    alignItems: 'center',
  },
  header: {
    marginTop: 30,
    marginBottom: 25,
    alignItems: 'center',
  },
  brandTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
  },
  brandAccent: {
    color: '#38bdf8',
  },
  tagline: {
    fontSize: 12,
    color: '#94a3b8',
    marginTop: 6,
  },
  card: {
    backgroundColor: '#1e293b',
    borderRadius: 16,
    padding: 18,
    width: '100%',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#334155',
  },
  cardHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#f8fafc',
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    color: '#94a3b8',
    fontSize: 14,
  },
  value: {
    color: '#e2e8f0',
    fontSize: 14,
    fontWeight: '600',
  },
  online: {
    color: '#34d399',
  },
  offline: {
    color: '#fbbf24',
  },
  button: {
    backgroundColor: '#0284c7',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 12,
  },
  buttonText: {
    color: '#ffffff',
    fontWeight: '600',
    fontSize: 14,
  },
  bullet: {
    color: '#cbd5e1',
    fontSize: 13,
    marginBottom: 6,
    lineHeight: 18,
  },
  footer: {
    marginTop: 20,
    paddingVertical: 10,
  },
  footerText: {
    color: '#64748b',
    fontSize: 11,
    textAlign: 'center',
  },
});
