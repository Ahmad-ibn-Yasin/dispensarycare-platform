import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';
import { BrandLogo } from '../components/BrandLogo';

interface SplashIntroScreenProps {
  onComplete: () => void;
}

export const SplashIntroScreen: React.FC<SplashIntroScreenProps> = ({ onComplete }) => {
  const logoScale = useRef(new Animated.Value(0.82)).current;
  const logoOpacity = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const containerOpacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.timing(logoOpacity, {
          toValue: 1,
          duration: 500,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.spring(logoScale, {
          toValue: 1,
          friction: 6,
          tension: 70,
          useNativeDriver: true,
        }),
      ]),
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.04,
          duration: 280,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 280,
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(350),
      Animated.timing(containerOpacity, {
        toValue: 0,
        duration: 260,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onComplete();
    });
  }, [containerOpacity, logoOpacity, logoScale, onComplete, pulse]);

  return (
    <Animated.View style={[styles.container, { opacity: containerOpacity }]}>
      <View style={styles.glowCircle} />
      <Animated.View
        style={{
          opacity: logoOpacity,
          transform: [{ scale: Animated.multiply(logoScale, pulse) }],
        }}
      >
        <BrandLogo size="lg" showTagline />
      </Animated.View>
      <Text style={styles.subtitle}>Connecting Patients & Licensed Pharmacies</Text>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
    zIndex: 50,
  },
  glowCircle: {
    position: 'absolute',
    width: 260,
    height: 260,
    borderRadius: 130,
    backgroundColor: COLORS.primaryLight,
    opacity: 0.75,
  },
  subtitle: {
    marginTop: 14,
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.teal,
    letterSpacing: 0.2,
  },
});
