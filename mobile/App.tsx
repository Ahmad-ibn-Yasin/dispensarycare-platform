import React, { useState } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { SplashIntroScreen } from './src/screens/SplashIntroScreen';

export default function App() {
  const [showSplash, setShowSplash] = useState(true);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="dark" />
        <RootNavigator />
        {showSplash && (
          <SplashIntroScreen onComplete={() => setShowSplash(false)} />
        )}
      </AuthProvider>
    </SafeAreaProvider>
  );
}
