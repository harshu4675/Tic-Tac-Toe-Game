import ManagedSettings
import UserNotifications

@available(iOS 16.0, *)
class ScrollBlockShieldAction: ShieldActionDelegate {

    private let sharedStore = SharedAppGroupStore()

    override func handle(
        action: ShieldAction,
        for application: ApplicationToken,
        completionHandler: @escaping (ShieldActionResponse) -> Void
    ) {
        switch action {
        case .primaryButtonPressed:
            completionHandler(.close)
        case .secondaryButtonPressed:
            let copy = sharedStore.loadShieldCopy()
            if copy.strictMode {
                completionHandler(.close)
                return
            }
            scheduleChallengeDeepLinkNotification()
            completionHandler(.defer)
        @unknown default:
            completionHandler(.close)
        }
    }

    override func handle(
        action: ShieldAction,
        for category: ActivityCategoryToken,
        completionHandler: @escaping (ShieldActionResponse) -> Void
    ) {
        completionHandler(action == .primaryButtonPressed ? .close : .defer)
    }

    private func scheduleChallengeDeepLinkNotification() {
        let content = UNMutableNotificationContent()
        content.title = "ScrollBlock Focus Challenge"
        content.body = "Tap to open ScrollBlock AI and complete a Focus Challenge or review your targets."
        content.userInfo = ["deepLink": "scrollblock://focus"]

        let request = UNNotificationRequest(
            identifier: "scrollblock.challenge.prompt",
            content: content,
            trigger: UNTimeIntervalNotificationTrigger(timeInterval: 1, repeats: false)
        )
        UNUserNotificationCenter.current().add(request)
    }
}
