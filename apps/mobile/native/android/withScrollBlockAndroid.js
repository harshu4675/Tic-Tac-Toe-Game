const { withAndroidManifest } = require('@expo/config-plugins');

function withScrollBlockAndroid(config) {
  return withAndroidManifest(config, (modConfig) => {
    const manifest = modConfig.modResults.manifest;
    const app = manifest.application?.[0];
    if (!app) return modConfig;

    app.service = app.service || [];
    const hasMonitor = app.service.some(
      (s) => s.$?.['android:name'] === 'com.scrollblock.ai.nativeblocker.AppMonitorForegroundService'
    );
    if (!hasMonitor) {
      app.service.push({
        $: {
          'android:name': 'com.scrollblock.ai.nativeblocker.AppMonitorForegroundService',
          'android:exported': 'false',
          'android:foregroundServiceType': 'specialUse'
        }
      });
    }

    const hasA11y = app.service.some(
      (s) => s.$?.['android:name'] === 'com.scrollblock.ai.nativeblocker.FocusAccessibilityService'
    );
    if (!hasA11y) {
      app.service.push({
        $: {
          'android:name': 'com.scrollblock.ai.nativeblocker.FocusAccessibilityService',
          'android:exported': 'false',
          'android:permission': 'android.permission.BIND_ACCESSIBILITY_SERVICE'
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.accessibilityservice.AccessibilityService' } }]
          }
        ],
        'meta-data': [
          {
            $: {
              'android:name': 'android.accessibilityservice',
              'android:resource': '@xml/accessibility_service_config'
            }
          }
        ]
      });
    }

    app.receiver = app.receiver || [];
    const hasBoot = app.receiver.some(
      (r) => r.$?.['android:name'] === 'com.scrollblock.ai.nativeblocker.BootRestartReceiver'
    );
    if (!hasBoot) {
      app.receiver.push({
        $: {
          'android:name': 'com.scrollblock.ai.nativeblocker.BootRestartReceiver',
          'android:exported': 'false'
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.intent.action.BOOT_COMPLETED' } }]
          }
        ]
      });
    }

    return modConfig;
  });
}

module.exports = withScrollBlockAndroid;
