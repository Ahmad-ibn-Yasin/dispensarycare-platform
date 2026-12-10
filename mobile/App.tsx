import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { CartProvider } from './src/context/CartContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SplashIntroScreen } from './src/screens/SplashIntroScreen';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <CartProvider>
          <StatusBar style="dark" />
          <RootNavigator />
          {showSplash && (
            <SplashIntroScreen onComplete={() => setShowSplash(false)} />
          )}
        </CartProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
