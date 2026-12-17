import ManagedSettings
import ManagedSettingsUI
import UIKit

@available(iOS 16.0, *)
class ScrollBlockShieldConfiguration: ShieldConfigurationDataSource {

    private let sharedStore = SharedAppGroupStore()

    private func buildConfiguration() -> ShieldConfiguration {
        let copy = sharedStore.loadShieldCopy()
        let icon = UIImage(systemName: copy.mode == "male_cat" ? "eye.fill" : "hand.raised.fill")

        return ShieldConfiguration(
            backgroundBlurStyle: .systemChromeMaterial,
            backgroundColor: UIColor.systemBackground,
            icon: icon,
            title: ShieldConfiguration.Label(
                text: copy.title,
                color: UIColor.label
            ),
            subtitle: ShieldConfiguration.Label(
                text: copy.subtitle,
                color: UIColor.secondaryLabel
            ),
            primaryButtonLabel: ShieldConfiguration.Label(
                text: "Return to Focus",
                color: UIColor.systemBackground
            ),
            primaryButtonBackgroundColor: UIColor.label,
            secondaryButtonLabel: copy.strictMode
                ? nil
                : ShieldConfiguration.Label(
                    text: "Open Focus Challenge",
                    color: UIColor.secondaryLabel
                )
        )
    }

    override func configuration(shielding application: Application) -> ShieldConfiguration {
        buildConfiguration()
    }

    override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration {
        buildConfiguration()
    }

    override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration {
        buildConfiguration()
    }

    override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration {
        buildConfiguration()
    }
}
