import axios from 'axios';
import { Platform } from 'react-native';

// Android Emulator connects to host computer via 10.0.2.2
// Real devices connect via computer's LAN IP address
const DEFAULT_HOST = Platform.OS === 'android' ? 'http://10.0.2.2:8000/api' : 'http://localhost:8000/api';

export const API_BASE_URL = DEFAULT_HOST;

export const mobileApiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

export default mobileApiClient;
