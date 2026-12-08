import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, RADII, SPACING } from '../theme/tokens';

interface FeedbackBannerProps {
  type: 'error' | 'success' | 'info';
  message: string | null;
}

export const FeedbackBanner: React.FC<FeedbackBannerProps> = ({ type, message }) => {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(-6)).current;

  useEffect(() => {
    if (message) {
      opacity.setValue(0);
      translateY.setValue(-6);
      Animated.parallel([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(translateY, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [message, opacity, translateY]);

  if (!message) return null;

  const palette =
    type === 'error'
      ? { bg: COLORS.dangerLight, border: '#FECACA', text: COLORS.danger, icon: 'alert-circle' as const }
      : type === 'success'
      ? { bg: COLORS.successLight, border: '#A7F3D0', text: COLORS.primaryDark, icon: 'checkmark-circle' as const }
      : { bg: COLORS.primaryLight, border: '#99F6E4', text: COLORS.teal, icon: 'information-circle' as const };

  return (
    <Animated.View
      style={[
        styles.banner,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity,
          transform: [{ translateY }],
        },
      ]}
    >
      <Ionicons name={palette.icon} size={18} color={palette.text} style={styles.icon} />
      <View style={styles.textWrap}>
        <Text style={[styles.text, { color: palette.text }]}>{message}</Text>
      </View>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderWidth: 1,
    borderRadius: RADII.md,
    padding: SPACING.md,
    marginBottom: SPACING.md,
  },
  icon: {
    marginRight: 8,
    marginTop: 1,
  },
  textWrap: {
    flex: 1,
  },
  text: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '600',
  },
});
