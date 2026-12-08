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
import { COLORS } from '../theme/tokens';

const AuthStack = createNativeStackNavigator<AuthStackParamList>();
const Tab = createBottomTabNavigator();

const AuthNavigator: React.FC = () => (
  <AuthStack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
    <AuthStack.Screen name="Login" component={LoginScreen} />
    <AuthStack.Screen name="Register" component={RegisterScreen} />
    <AuthStack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
  </AuthStack.Navigator>
);

const CustomerNavigator: React.FC = () => (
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
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />,
      }}
    >
      {() => (
        <Phase1ShellScreen
          title="Customer Marketplace"
          subtitle="Browse medicines & verified pharmacies"
          icon="medkit-outline"
        />
      )}
    </Tab.Screen>
    <Tab.Screen
      name="Search"
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="search-outline" size={size} color={color} />,
      }}
    >
      {() => (
        <Phase1ShellScreen
          title="Find Medicines"
          subtitle="Compare prices across nearby pharmacies"
          icon="search-outline"
        />
      )}
    </Tab.Screen>
    <Tab.Screen
      name="Orders"
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="receipt-outline" size={size} color={color} />,
      }}
    >
      {() => (
        <Phase1ShellScreen
          title="My Orders"
          subtitle="Track pickup and Cash on Delivery orders"
          icon="receipt-outline"
        />
      )}
    </Tab.Screen>
    <Tab.Screen
      name="Profile"
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="person-outline" size={size} color={color} />,
      }}
    >
      {() => (
        <Phase1ShellScreen
          title="Customer Profile"
          subtitle="Manage your DispensaryCare account"
          icon="person-outline"
        />
      )}
    </Tab.Screen>
  </Tab.Navigator>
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

const SuperAdminNavigator: React.FC = () => (
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: COLORS.primary,
      tabBarInactiveTintColor: COLORS.textSecondary,
      tabBarStyle: styles.tabBar,
    }}
  >
    <Tab.Screen
      name="Overview"
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="analytics-outline" size={size} color={color} />,
      }}
    >
      {() => (
        <Phase1ShellScreen
          title="Platform Overview"
          subtitle="DispensaryCare Super Admin governance"
          icon="shield-checkmark-outline"
        />
      )}
    </Tab.Screen>
    <Tab.Screen
      name="Pharmacies"
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="business-outline" size={size} color={color} />,
      }}
    >
      {() => (
        <Phase1ShellScreen
          title="Pharmacy Approvals"
          subtitle="Review pharmacy license applications"
          icon="business-outline"
        />
      )}
    </Tab.Screen>
    <Tab.Screen
      name="Users"
      options={{
        tabBarIcon: ({ color, size }) => <Ionicons name="people-outline" size={size} color={color} />,
      }}
    >
      {() => (
        <Phase1ShellScreen
          title="User Governance"
          subtitle="Customer moderation & audit logs"
          icon="people-outline"
        />
      )}
    </Tab.Screen>
  </Tab.Navigator>
);

export const RootNavigator: React.FC = () => {
  const { user, isAuthenticated, isInitializing } = useAuth();

  if (isInitializing) {
    return (
      <View style={styles.loader}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer>
      {!isAuthenticated || !user ? (
        <AuthNavigator />
      ) : user.role === 'SUPERADMIN' ? (
        <SuperAdminNavigator />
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
