import * as Location from 'expo-location';

export interface DeviceCoords {
  lat: number;
  lng: number;
}

export interface LocationResult {
  status: 'granted' | 'denied' | 'unavailable';
  coords: DeviceCoords | null;
  message?: string;
}

export async function requestDeviceLocation(): Promise<LocationResult> {
  try {
    const servicesEnabled = await Location.hasServicesEnabledAsync();
    if (!servicesEnabled) {
      return {
        status: 'unavailable',
        coords: null,
        message: 'Device GPS is turned off. Using your saved or selected city instead.',
      };
    }

    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return {
        status: 'denied',
        coords: null,
        message: 'Location permission denied. You can still browse by city or area.',
      };
    }

    const pos = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });

    return {
      status: 'granted',
      coords: {
        lat: Number(pos.coords.latitude.toFixed(6)),
        lng: Number(pos.coords.longitude.toFixed(6)),
      },
    };
  } catch {
    return {
      status: 'unavailable',
      coords: null,
      message: 'Could not read GPS coordinates. Using saved or selected city instead.',
    };
  }
}
