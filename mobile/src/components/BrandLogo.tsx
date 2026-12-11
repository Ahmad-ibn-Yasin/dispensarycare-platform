import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { COLORS } from '../theme/tokens';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

const SIZE_MAP = {
  sm: { box: 40, img: 36, title: 18, tagline: 10 },
  md: { box: 52, img: 46, title: 22, tagline: 11 },
  lg: { box: 76, img: 68, title: 28, tagline: 13 },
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
            width: dims.box,
            height: dims.box,
            borderRadius: Math.round(dims.box * 0.25),
          },
        ]}
      >
        <Image
          source={require('../../assets/logo.png')}
          style={{ width: dims.img, height: dims.img }}
          resizeMode="contain"
        />
      </View>

      <View style={styles.textWrap}>
        <Text style={[styles.wordmark, { fontSize: dims.title }]}>
          Dispensary<Text style={styles.wordmarkAccent}>Care</Text>
        </Text>

        {showTagline && (
          <Text style={[styles.tagline, { fontSize: dims.tagline }]}>
            Your Health, Our Care
          </Text>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoFrame: {
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: '#D1FAE5',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 2,
  },
  textWrap: {
    justifyContent: 'center',
  },
  wordmark: {
    fontWeight: '800',
    letterSpacing: -0.4,
    color: COLORS.text,
  },
  wordmarkAccent: {
    color: COLORS.primary,
  },
  tagline: {
    marginTop: 1,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
});
