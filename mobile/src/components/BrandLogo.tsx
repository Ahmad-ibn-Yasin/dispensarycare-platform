import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

const SIZE_MAP = {
  sm: { img: 36, title: 18, tagline: 11 },
  md: { img: 52, title: 24, tagline: 12 },
  lg: { img: 84, title: 30, tagline: 14 },
} as const;

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showTagline = false,
}) => {
  const dims = SIZE_MAP[size];

  return (
    <View style={styles.container}>
      <View
        style={[
          styles.logoFrame,
          {
            width: dims.img + 12,
            height: dims.img + 12,
            borderRadius: Math.round((dims.img + 12) * 0.26),
          },
        ]}
      >
        <Image
          source={require('../../assets/logo.png')}
          style={{ width: dims.img, height: dims.img }}
          resizeMode="contain"
        />
      </View>

      <Text style={[styles.wordmark, { fontSize: dims.title }]}>
        Dispensary<Text style={styles.wordmarkAccent}>Care</Text>
      </Text>

      {showTagline && (
        <Text style={[styles.tagline, { fontSize: dims.tagline }]}>
          Your Health, Our Care
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  logoFrame: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.12,
    shadowRadius: 10,
    elevation: 3,
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.5,
    color: COLORS.text,
  },
  wordmarkAccent: {
    color: COLORS.primary,
  },
  tagline: {
    marginTop: 4,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
});
