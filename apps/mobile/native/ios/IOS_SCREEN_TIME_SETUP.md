# iOS Screen Time & FamilyControls Production Setup

## Official Apple APIs Used
- `FamilyControls` (`AuthorizationCenter.shared.requestAuthorization(for: .individual)` and `FamilyActivityPicker`)
- `DeviceActivity` (`DeviceActivityCenter`, `DeviceActivitySchedule`, `DeviceActivityEvent`, `DeviceActivityMonitor`)
- `ManagedSettings` (`ManagedSettingsStore().shield.applications`)
- `ManagedSettingsUI` (`ShieldConfigurationDataSource`, `ShieldActionDelegate`)
- `WidgetKit` (`ScrollBlockAssistantWidget`)

## Platform Limitations (Honest OS Constraints)
1. iOS strictly forbids third-party apps from drawing floating animated overlays above other installed applications.
2. Any attempt to fake floating windows over Instagram or TikTok on iOS violates App Store Review Guidelines and is technically impossible in production iOS.
3. ScrollBlock AI therefore implements Apple's official system shielding stack: `DeviceActivityMonitor` applies `ManagedSettings` shields at the exact usage threshold or focus schedule boundary, `ShieldConfigurationExtension` renders the monochrome ScrollBlock shield copy & icon, and `ShieldActionExtension` cleanly closes the app or prompts the user into ScrollBlock AI's Focus Challenge.

## Required Apple Entitlements & Xcode Targets
1. Request the **Family Controls (Distribution)** entitlement for `com.scrollblock.ai` via Apple Developer Portal (`com.apple.developer.family-controls`). Development signing works on physical iOS 16+ devices immediately for testing.
2. Enable App Group `group.com.scrollblock.ai.shared` on the main app target and ALL four extensions:
   - `DeviceActivityMonitorExtension` (`ScrollBlockActivityMonitor.swift`)
   - `ShieldConfigurationExtension` (`ScrollBlockShieldConfiguration.swift`)
   - `ShieldActionExtension` (`ScrollBlockShieldAction.swift`)
   - `WidgetExtension` (`ScrollBlockAssistantWidget.swift`)
3. Include `Shared/SharedAppGroupStore.swift` in the Compile Sources build phase of the main app target and every extension target.
