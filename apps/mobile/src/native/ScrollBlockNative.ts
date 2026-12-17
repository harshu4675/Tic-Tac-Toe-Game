import { NativeModules, Platform } from 'react-native';

export interface PermissionSnapshot {
  platform: 'android' | 'ios' | 'unsupported';
  nativeModuleAvailable: boolean;
  usageStatsGranted: boolean;
  overlayGranted: boolean;
  batteryOptimizationIgnored: boolean;
  accessibilityEnabled: boolean;
  iosScreenTimeStatus: 'notDetermined' | 'approved' | 'denied' | 'unavailable';
}

export interface DailyAppUsageItem {
  packageName: string;
  foregroundMinutes: number;
  lastTimeUsedMs: number;
}

export interface NativeTargetConfig {
  appKey: string;
  appName: string;
  androidPackage: string;
  iosBundleId: string;
  dailyLimitMinutes: number;
  strictMode: boolean;
  enabled: boolean;
  focusSchedules: Array<{
    days: number[];
    startTime: string;
    endTime: string;
    enabled: boolean;
  }>;
}

const AndroidModule = NativeModules.ScrollBlockUsageModule;
const IOSModule = NativeModules.ScrollBlockScreenTimeModule;

export const ScrollBlockNative = {
  isNativeAvailable(): boolean {
    if (Platform.OS === 'android') return Boolean(AndroidModule);
    if (Platform.OS === 'ios') return Boolean(IOSModule);
    return false;
  },

  async getPermissionSnapshot(): Promise<PermissionSnapshot> {
    if (Platform.OS === 'android' && AndroidModule) {
      const [usageStatsGranted, overlayGranted, batteryOptimizationIgnored, accessibilityEnabled] =
        await Promise.all([
          AndroidModule.hasUsageStatsPermission(),
          AndroidModule.hasOverlayPermission(),
          AndroidModule.isIgnoringBatteryOptimizations(),
          AndroidModule.isAccessibilityServiceEnabled()
        ]);
      return {
        platform: 'android',
        nativeModuleAvailable: true,
        usageStatsGranted: Boolean(usageStatsGranted),
        overlayGranted: Boolean(overlayGranted),
        batteryOptimizationIgnored: Boolean(batteryOptimizationIgnored),
        accessibilityEnabled: Boolean(accessibilityEnabled),
        iosScreenTimeStatus: 'unavailable'
      };
    }

    if (Platform.OS === 'ios' && IOSModule) {
      const status = await IOSModule.getAuthorizationStatus();
      return {
        platform: 'ios',
        nativeModuleAvailable: true,
        usageStatsGranted: status === 'approved',
        overlayGranted: status === 'approved',
        batteryOptimizationIgnored: true,
        accessibilityEnabled: false,
        iosScreenTimeStatus: status
      };
    }

    return {
      platform: Platform.OS === 'android' || Platform.OS === 'ios' ? Platform.OS : 'unsupported',
      nativeModuleAvailable: false,
      usageStatsGranted: false,
      overlayGranted: false,
      batteryOptimizationIgnored: false,
      accessibilityEnabled: false,
      iosScreenTimeStatus: 'unavailable'
    };
  },

  async openUsageStatsSettings(): Promise<boolean> {
    if (Platform.OS === 'android' && AndroidModule) {
      return AndroidModule.openUsageStatsSettings();
    }
    return false;
  },

  async openOverlaySettings(): Promise<boolean> {
    if (Platform.OS === 'android' && AndroidModule) {
      return AndroidModule.openOverlaySettings();
    }
    return false;
  },

  async requestBatteryOptimizationExemption(): Promise<boolean> {
    if (Platform.OS === 'android' && AndroidModule) {
      return AndroidModule.requestBatteryOptimizationExemption();
    }
    return false;
  },

  async openAccessibilitySettings(): Promise<boolean> {
    if (Platform.OS === 'android' && AndroidModule) {
      return AndroidModule.openAccessibilitySettings();
    }
    return false;
  },

  async requestIOSScreenTimeAuthorization(): Promise<'approved' | 'denied' | 'unavailable'> {
    if (Platform.OS === 'ios' && IOSModule) {
      return IOSModule.requestAuthorization();
    }
    return 'unavailable';
  },

  async presentIOSFamilyActivityPicker(): Promise<{ selectedApplicationsCount: number; selectionId: string } | null> {
    if (Platform.OS === 'ios' && IOSModule) {
      return IOSModule.presentActivityPicker();
    }
    return null;
  },

  async getAndroidDailyUsage(packageNames: string[]): Promise<DailyAppUsageItem[]> {
    if (Platform.OS === 'android' && AndroidModule) {
      return AndroidModule.getDailyAppUsage(packageNames);
    }
    return [];
  },

  async syncNativeTargetsAndStartMonitoring(payload: {
    targets: NativeTargetConfig[];
    interruptionMode: string;
    intensity: string;
    language: string;
    emergencyCooldownMinutes: number;
  }): Promise<boolean> {
    const serialized = JSON.stringify(payload);
    if (Platform.OS === 'android' && AndroidModule) {
      return AndroidModule.startMonitoring(serialized);
    }
    if (Platform.OS === 'ios' && IOSModule) {
      return IOSModule.applyDailyTargets(serialized);
    }
    return false;
  },

  async stopMonitoring(): Promise<boolean> {
    if (Platform.OS === 'android' && AndroidModule) {
      return AndroidModule.stopMonitoring();
    }
    if (Platform.OS === 'ios' && IOSModule) {
      return IOSModule.clearShields();
    }
    return false;
  },

  async triggerNativeShield(payload: {
    appName: string;
    mode: string;
    message: string;
    minutesUsed: number;
    dailyLimit: number;
    strictMode: boolean;
  }): Promise<boolean> {
    const serialized = JSON.stringify(payload);
    if (Platform.OS === 'android' && AndroidModule) {
      return AndroidModule.triggerInterruptionShield(serialized);
    }
    if (Platform.OS === 'ios' && IOSModule) {
      return IOSModule.activateImmediateShield(serialized);
    }
    return false;
  }
};
