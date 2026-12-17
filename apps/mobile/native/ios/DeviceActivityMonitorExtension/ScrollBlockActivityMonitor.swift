import DeviceActivity
import ManagedSettings
import FamilyControls

@available(iOS 16.0, *)
class ScrollBlockActivityMonitor: DeviceActivityMonitor {
    private let managedSettings = ManagedSettingsStore()
    private let sharedStore = SharedAppGroupStore()

    override func intervalDidStart(for activity: DeviceActivityName) {
        super.intervalDidStart(for: activity)
        if activity.rawValue == "com.scrollblock.ai.focusSchedule" {
            applyShieldFromSelection()
        }
    }

    override func intervalDidEnd(for activity: DeviceActivityName) {
        super.intervalDidEnd(for: activity)
        managedSettings.shield.applications = nil
        managedSettings.shield.applicationCategories = nil
    }

    override func eventDidReachThreshold(_ event: DeviceActivityEvent.Name, activity: DeviceActivityName) {
        super.eventDidReachThreshold(event, activity: activity)
        applyShieldFromSelection()
    }

    override func eventWillReachThresholdWarning(_ event: DeviceActivityEvent.Name, activity: DeviceActivityName) {
        super.eventWillReachThresholdWarning(event, activity: activity)
        sharedStore.saveShieldCopy(
            title: "5 minutes left before shield lock",
            subtitle: "Wrap up your feed session before ScrollBlock AI locks this app.",
            mode: "male_cat",
            strictMode: false
        )
    }

    private func applyShieldFromSelection() {
        let selection = sharedStore.loadSelection()
        if !selection.applicationTokens.isEmpty {
            managedSettings.shield.applications = selection.applicationTokens
        }
        if !selection.categoryTokens.isEmpty {
            managedSettings.shield.applicationCategories =
                ShieldSettings.ActivityCategoryPolicy.specific(selection.categoryTokens)
        }
    }
}
