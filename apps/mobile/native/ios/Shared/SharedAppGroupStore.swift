import Foundation
import FamilyControls

@available(iOS 16.0, *)
public final class SharedAppGroupStore {
    public static let appGroupId = "group.com.scrollblock.ai.shared"
    private let defaults: UserDefaults

    public init() {
        self.defaults = UserDefaults(suiteName: Self.appGroupId) ?? .standard
    }

    public func saveSelection(_ selection: FamilyActivitySelection) {
        if let data = try? JSONEncoder().encode(selection) {
            defaults.set(data, forKey: Keys.familySelection)
        }
    }

    public func loadSelection() -> FamilyActivitySelection {
        guard let data = defaults.data(forKey: Keys.familySelection),
              let decoded = try? JSONDecoder().decode(FamilyActivitySelection.self, from: data) else {
            return FamilyActivitySelection()
        }
        return decoded
    }

    public func saveShieldCopy(title: String, subtitle: String, mode: String, strictMode: Bool) {
        defaults.set(title, forKey: Keys.shieldTitle)
        defaults.set(subtitle, forKey: Keys.shieldSubtitle)
        defaults.set(mode, forKey: Keys.interruptionMode)
        defaults.set(strictMode, forKey: Keys.strictMode)
    }

    public func loadShieldCopy() -> (title: String, subtitle: String, mode: String, strictMode: Bool) {
        let title = defaults.string(forKey: Keys.shieldTitle) ?? "Bro, ab kitni reels dekhega?"
        let subtitle = defaults.string(forKey: Keys.shieldSubtitle) ?? "Daily target reached. Close this app and return to your real goals."
        let mode = defaults.string(forKey: Keys.interruptionMode) ?? "male_cat"
        let strict = defaults.bool(forKey: Keys.strictMode)
        return (title, subtitle, mode, strict)
    }

    public func saveWidgetSnapshot(remainingMinutes: Int, focusScore: Int, streakDays: Int) {
        defaults.set(remainingMinutes, forKey: Keys.widgetRemainingMinutes)
        defaults.set(focusScore, forKey: Keys.widgetFocusScore)
        defaults.set(streakDays, forKey: Keys.widgetStreakDays)
    }

    public func loadWidgetSnapshot() -> (remainingMinutes: Int, focusScore: Int, streakDays: Int) {
        (
            defaults.integer(forKey: Keys.widgetRemainingMinutes),
            defaults.integer(forKey: Keys.widgetFocusScore),
            defaults.integer(forKey: Keys.widgetStreakDays)
        )
    }

    private enum Keys {
        static let familySelection = "sb_family_selection_v1"
        static let shieldTitle = "sb_shield_title"
        static let shieldSubtitle = "sb_shield_subtitle"
        static let interruptionMode = "sb_interruption_mode"
        static let strictMode = "sb_strict_mode"
        static let widgetRemainingMinutes = "sb_widget_remaining_minutes"
        static let widgetFocusScore = "sb_widget_focus_score"
        static let widgetStreakDays = "sb_widget_streak_days"
    }
}
