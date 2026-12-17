export const PLATFORM_PERMISSIONS = {
  android: [
    {
      id: 'usage_stats',
      title: 'Usage Access (UsageStatsManager)',
      required: true,
      androidApi: 'android.permission.PACKAGE_USAGE_STATS',
      purpose: 'Measures daily foreground time for the specific distracting applications you select so limits trigger accurately.',
      privacyGuarantee: 'Only aggregated minute totals for your selected apps are read. ScrollBlock AI never reads screen text, videos, or messages.'
    },
    {
      id: 'overlay',
      title: 'Display Over Other Apps',
      required: true,
      androidApi: 'android.permission.SYSTEM_ALERT_WINDOW',
      purpose: 'Renders the Male Cat, Random Object, or Focus Challenge interruption shield when a daily target or focus schedule is exceeded.',
      privacyGuarantee: 'Only activates for your configured target applications when a limit or focus session triggers.'
    },
    {
      id: 'battery_optimization',
      title: 'Battery Optimization Exemption',
      required: false,
      androidApi: 'android.permission.REQUEST_IGNORE_BATTERY_OPTIMIZATIONS',
      purpose: 'Prevents aggressive OEM task killers from stopping the foreground usage monitor and WorkManager resets.',
      privacyGuarantee: 'Uses event-driven low-power polling only while the screen is interactive.'
    },
    {
      id: 'accessibility_optional',
      title: 'Optional Instant Shield Accessibility Service',
      required: false,
      androidApi: 'android.accessibilityservice.AccessibilityService',
      purpose: 'Optional fast app-switch detection via TYPE_WINDOW_STATE_CHANGED with canRetrieveWindowContent explicitly disabled.',
      privacyGuarantee: 'Never captures window content, keystrokes, passwords, or media frames. Completely optional and revocable in Android Settings.'
    }
  ],
  ios: [
    {
      id: 'family_controls',
      title: 'Screen Time Authorization (FamilyControls)',
      required: true,
      iosFramework: 'FamilyControls (AuthorizationCenter.shared.requestAuthorization)',
      purpose: 'Authorizes ScrollBlock AI to shield apps you select through Apple FamilyActivityPicker without exposing your private app list to the app.',
      privacyGuarantee: 'Apple anonymizes selected apps as opaque ApplicationTokens. ScrollBlock AI cannot inspect your browsing or video content.'
    },
    {
      id: 'device_activity',
      title: 'Usage Threshold & Schedule Monitor (DeviceActivity)',
      required: true,
      iosFramework: 'DeviceActivityMonitor Extension',
      purpose: 'Enforces daily usage limits and focus schedules in the background even when ScrollBlock AI is closed.',
      privacyGuarantee: 'Runs inside Apple sandboxed system extension with no network access.'
    },
    {
      id: 'managed_settings',
      title: 'System App Shield (ManagedSettings & ShieldConfiguration)',
      required: true,
      iosFramework: 'ManagedSettings + ShieldConfiguration + ShieldAction',
      purpose: 'Displays a compliant native iOS interruption shield with your chosen ScrollBlock character and challenge deep-link.',
      privacyGuarantee: 'iOS prohibits arbitrary third-party overlays over other apps. ScrollBlock AI uses Apple official Screen Time shielding APIs exclusively.'
    }
  ]
};

export const IOS_PLATFORM_LIMITATIONS = [
  'iOS does not permit arbitrary floating views or animated overlays above third-party applications.',
  'ScrollBlock AI uses FamilyControls, DeviceActivity, ManagedSettings, ShieldConfiguration, and ShieldAction extensions to present native shields.',
  'Production App Store builds require Apple approval for the com.apple.developer.family-controls entitlement.'
];
