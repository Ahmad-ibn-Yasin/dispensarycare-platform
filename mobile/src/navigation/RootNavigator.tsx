import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/AuthContext';
import { AuthStackParamList, LoginScreen } from '../screens/LoginScreen';
import { RegisterScreen } from '../screens/RegisterScreen';
import { ForgotPasswordScreen } from '../screens/ForgotPasswordScreen';
import { Phase1ShellScreen } from '../screens/RoleShellScreens';
import { CustomerHomeScreen } from '../screens/customer/CustomerHomeScreen';
import { MedicineSearchScreen } from '../screens/customer/MedicineSearchScreen';
import { PharmaciesScreen } from '../screens/customer/PharmaciesScreen';
import { MedicineDetailScreen } from '../screens/customer/MedicineDetailScreen';
import { CartCheckoutScreen } from '../screens/customer/CartCheckoutScreen';
import { CustomerOrdersScreen } from '../screens/customer/CustomerOrdersScreen';
import { CustomerProfileScreen } from '../screens/customer/CustomerProfileScreen';
import { COLORS } from '../theme/tokens';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const CustomerStack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

const AuthNavigator: React.FC = () => (
  <AuthStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <AuthStack.Screen name="Login" component={LoginScreen} />
    <AuthStack.Screen name="Register" component={RegisterScreen} />
    <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
  </AuthStack.Navigator>
);

const CustomerTabs: React.FC = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textSecondary,
      tabBarStyle: styles.tabBar,
    }}
  >
    <Tab.Screen
      name="Home"
      component={CustomerHomeScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="Search"
      component={MedicineSearchScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="search-outline" size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="Pharmacies"
      component={PharmaciesScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="storefront-outline" size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="Orders"
      component={CustomerOrdersScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" size={size} color={color} />,
      }}
    />
    <Tab.Screen
      name="Profile"
      component={CustomerProfileScreen}
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
      }}
    />
  </Tab.Navigator>
);

const CustomerNavigator: React.FC = () => (
  <CustomerStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <CustomerStack.Screen name="CustomerTabs" component={CustomerTabs} />
    <CustomerStack.Screen name="MedicineDetail" component={MedicineDetailScreen} />
    <CustomerStack.Screen name="CartCheckout" component={CartCheckoutScreen} />
  </CustomerStack.Navigator>
);

const PharmacyNavigator: React.FC = () => {
  const { user } = useAuth();
  const isOwner = user?.role === 'PHARMACY_OWNER';
  const perms = user?.permissions;

  const canInventory = isOwner || Boolean(perms?.can_manage_inventory);
  const canOrders = isOwner || Boolean(perms?.can_manage_orders || perms?.can_confirm_phone_orders);
  const canSales = isOwner || Boolean(perms?.can_process_sales);

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary,
        tabBarInactiveTintColor: COLORS.textSecondary,
        tabBarStyle: styles.tabBar,
      }}
    >
      <Tab.Screen
        name="Dashboard"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" size={size} color={color} />,
        }}
      >
        {() => (
          <Phase1ShellScreen
            title="Pharmacy Dashboard"
            subtitle="Active pharmacy operations & RBAC summary"
            icon="storefront-outline"
          />
        )}
      </Tab.Screen>

      {canInventory && (
        <Tab.Screen
          name="Inventory"
          options={{
            tabBarIcon: ({ color, size }) => <Ionicons name="cube-outline" size={size} color={color} />,
          }}
        >
          {() => (
            <Phase1ShellScreen
              title="Inventory & Batches"
              subtitle="Manage medicines, batches & stock alerts"
              icon="cube-outline"
            />
          )}
        </Tab.Screen>
      )}

      {canOrders && (
        <Tab.Screen
          name="Orders"
          options={{
            tabBarIcon: ({ color, size }) => <Ionicons name="cart-outline" size={size} color={color} />,
          }}
        >
          {() => (
            <Phase1ShellScreen
              title="Incoming Orders"
              subtitle="Phone confirmation & order fulfillment"
              icon="cart-outline"
            />
          )}
        </Tab.Screen>
      )}

      {canSales && (
        <Tab.Screen
          name="POS"
          options={{
            tabBarIcon: ({ color, size }) => <Ionicons name="cash-outline" size={size} color={color} />,
          }}
        >
          {() => (
            <Phase1ShellScreen
              title="Counter POS & Sales"
              subtitle="Process walk-in pharmacy sales"
              icon="cash-outline"
            />
          )}
        </Tab.Screen>
      )}

      <Tab.Screen
        name="Account"
        options={{
          tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" size={size} color={color} />,
        }}
      >
        {() => (
          <Phase1ShellScreen
            title="Pharmacy Account"
            subtitle="Staff permissions & pharmacy profile"
            icon="settings-outline"
          />
        )}
      </Tab.Screen>
    </Tab.Navigator>
  );
};

export const RootNavigator: React.FC = () => {
  const { user, isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  const isAllowedMobileRole =
    user?.role === 'CUSTOMER' ||
    user?.role === 'PHARMACY_OWNER' ||
    user?.role === 'PHARMACY_EMPLOYEE';

  return (
    <NavigationContainer>
      {!isAuthenticated || !user || !isAllowedMobileRole ? (
        <AuthNavigator />
      ) : user.role === 'PHARMACY_OWNER' || user.role === 'PHARMACY_EMPLOYEE' ? (
        <PharmacyNavigator />
      ) : (
        <CustomerNavigator />
      )}
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBar: {
    backgroundColor: COLORS.surface,
    borderTopColor: COLORS.border,
    height: 62,
    paddingBottom: 6,
    paddingTop: 6,
  },
});
