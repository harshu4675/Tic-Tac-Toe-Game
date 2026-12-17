import Foundation
import SwiftUI
import UIKit
import FamilyControls
import ManagedSettings
import DeviceActivity

@available(iOS 16.0, *)
@objc(ScrollBlockScreenTimeModule)
class ScrollBlockScreenTimeModule: NSObject {

    private let store = SharedAppGroupStore()
    private let managedSettings = ManagedSettingsStore()
    private let activityCenter = DeviceActivityCenter()

    @objc static func requiresMainQueueSetup() -> Bool { true }

    @objc func getAuthorizationStatus(
        _ resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        switch AuthorizationCenter.shared.authorizationStatus {
        case .approved:
            resolve("approved")
        case .denied:
            resolve("denied")
        case .notDetermined:
            resolve("notDetermined")
        @unknown default:
            resolve("notDetermined")
        }
    }

    @objc func requestAuthorization(
        _ resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        Task {
            do {
                try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
                resolve("approved")
            } catch {
                resolve("denied")
            }
        }
    }

    @objc func presentActivityPicker(
        _ resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        DispatchQueue.main.async {
            guard let rootVC = UIApplication.shared.connectedScenes
                .compactMap({ $0 as? UIWindowScene })
                .flatMap({ $0.windows })
                .first(where: { $0.isKeyWindow })?.rootViewController else {
                reject("NO_VIEW_CONTROLLER", "Unable to locate root view controller.", nil)
                return
            }

            let initialSelection = self.store.loadSelection()
            let pickerView = ScrollBlockActivityPickerHost(
                selection: initialSelection,
                onFinish: { updated in
                    self.store.saveSelection(updated)
                    rootVC.dismiss(animated: true) {
                        resolve([
                            "selectedApplicationsCount": updated.applicationTokens.count,
                            "selectedCategoriesCount": updated.categoryTokens.count,
                            "selectionId": UUID().uuidString
                        ])
                    }
                }
            )
            let hosting = UIHostingController(rootView: pickerView)
            rootVC.present(hosting, animated: true)
        }
    }

    @objc func applyDailyTargets(
        _ configJson: String,
        resolver resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        guard AuthorizationCenter.shared.authorizationStatus == .approved else {
            reject("UNAUTHORIZED", "Screen Time authorization has not been granted.", nil)
            return
        }

        let selection = store.loadSelection()
        guard !selection.applicationTokens.isEmpty || !selection.categoryTokens.isEmpty else {
            resolve(false)
            return
        }

        var thresholdMinutes = 20
        var mode = "male_cat"
        var strictMode = false
        if let data = configJson.data(using: .utf8),
           let parsed = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            mode = parsed["interruptionMode"] as? String ?? "male_cat"
            if let targets = parsed["targets"] as? [[String: Any]], let first = targets.first {
                thresholdMinutes = max(1, first["dailyLimitMinutes"] as? Int ?? 20)
                strictMode = first["strictMode"] as? Bool ?? false
            }
        }

        store.saveShieldCopy(
            title: "Your 5-minute break became \(thresholdMinutes)+ minutes.",
            subtitle: "ScrollBlock AI paused this app because your daily limit was reached.",
            mode: mode,
            strictMode: strictMode
        )

        let dailySchedule = DeviceActivitySchedule(
            intervalStart: DateComponents(hour: 0, minute: 0),
            intervalEnd: DateComponents(hour: 23, minute: 59),
            repeats: true,
            warningTime: DateComponents(minute: 5)
        )

        let thresholdEvent = DeviceActivityEvent(
            applications: selection.applicationTokens,
            categories: selection.categoryTokens,
            threshold: DateComponents(minute: thresholdMinutes)
        )

        let activityName = DeviceActivityName("com.scrollblock.ai.dailyLimit")
        let eventName = DeviceActivityEvent.Name("com.scrollblock.ai.dailyThreshold")

        do {
            activityCenter.stopMonitoring([activityName])
            try activityCenter.startMonitoring(
                activityName,
                during: dailySchedule,
                events: [eventName: thresholdEvent]
            )
            resolve(true)
        } catch {
            reject("MONITOR_ERROR", error.localizedDescription, error)
        }
    }

    @objc func activateImmediateShield(
        _ payloadJson: String,
        resolver resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        let selection = store.loadSelection()
        if let data = payloadJson.data(using: .utf8),
           let parsed = try? JSONSerialization.jsonObject(with: data) as? [String: Any] {
            store.saveShieldCopy(
                title: parsed["message"] as? String ?? "Go back to your actual goals.",
                subtitle: "ScrollBlock AI Focus Shield is active.",
                mode: parsed["mode"] as? String ?? "male_cat",
                strictMode: parsed["strictMode"] as? Bool ?? false
            )
        }

        managedSettings.shield.applications = selection.applicationTokens.isEmpty ? nil : selection.applicationTokens
        managedSettings.shield.applicationCategories = selection.categoryTokens.isEmpty
            ? nil
            : ShieldSettings.ActivityCategoryPolicy.specific(selection.categoryTokens)
        resolve(true)
    }

    @objc func clearShields(
        _ resolve: @escaping RCTPromiseResolveBlock,
        rejecter reject: @escaping RCTPromiseRejectBlock
    ) {
        activityCenter.stopMonitoring()
        managedSettings.shield.applications = nil
        managedSettings.shield.applicationCategories = nil
        resolve(true)
    }
}

@available(iOS 16.0, *)
private struct ScrollBlockActivityPickerHost: View {
    @State var selection: FamilyActivitySelection
    let onFinish: (FamilyActivitySelection) -> Void

    var body: some View {
        NavigationView {
            FamilyActivityPicker(selection: $selection)
                .navigationTitle("Select Distracting Apps")
                .navigationBarItems(trailing: Button("Save") {
                    onFinish(selection)
                })
        }
    }
}
