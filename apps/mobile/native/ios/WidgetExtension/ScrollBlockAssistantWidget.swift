import WidgetKit
import SwiftUI

@available(iOS 16.0, *)
struct ScrollBlockWidgetEntry: TimelineEntry {
    let date: Date
    let remainingMinutes: Int
    let focusScore: Int
    let streakDays: Int
}

@available(iOS 16.0, *)
struct ScrollBlockTimelineProvider: TimelineProvider {
    private let sharedStore = SharedAppGroupStore()

    func placeholder(in context: Context) -> ScrollBlockWidgetEntry {
        ScrollBlockWidgetEntry(date: Date(), remainingMinutes: 25, focusScore: 86, streakDays: 4)
    }

    func getSnapshot(in context: Context, completion: @escaping (ScrollBlockWidgetEntry) -> Void) {
        let snap = sharedStore.loadWidgetSnapshot()
        completion(
            ScrollBlockWidgetEntry(
                date: Date(),
                remainingMinutes: snap.remainingMinutes,
                focusScore: snap.focusScore,
                streakDays: snap.streakDays
            )
        )
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<ScrollBlockWidgetEntry>) -> Void) {
        let snap = sharedStore.loadWidgetSnapshot()
        let entry = ScrollBlockWidgetEntry(
            date: Date(),
            remainingMinutes: snap.remainingMinutes,
            focusScore: snap.focusScore,
            streakDays: snap.streakDays
        )
        let nextRefresh = Calendar.current.date(byAdding: .minute, value: 15, to: Date()) ?? Date()
        completion(Timeline(entries: [entry], policy: .after(nextRefresh)))
    }
}

@available(iOS 16.0, *)
struct ScrollBlockAssistantWidgetView: View {
    let entry: ScrollBlockWidgetEntry

    var body: some View {
        VStack(alignment: .leading, spacing: 6) {
            Text("SCROLLBLOCK AI")
                .font(.system(size: 10, weight: .semibold, design: .monospaced))
                .foregroundColor(.secondary)
            Text("\(entry.remainingMinutes)m left")
                .font(.system(size: 22, weight: .semibold, design: .monospaced))
                .foregroundColor(.primary)
            Text("Score \(entry.focusScore)/100 | \(entry.streakDays)d streak")
                .font(.system(size: 11))
                .foregroundColor(.secondary)
            Spacer()
            Link(destination: URL(string: "scrollblock://assistant")!) {
                Text("Quick AI Intervene")
                    .font(.system(size: 11, weight: .medium))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 6)
                    .background(Color.primary)
                    .foregroundColor(Color(UIColor.systemBackground))
                    .cornerRadius(8)
            }
        }
        .padding(12)
    }
}

@available(iOS 16.0, *)
struct ScrollBlockAssistantWidget: Widget {
    let kind: String = "ScrollBlockAssistantWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: ScrollBlockTimelineProvider()) { entry in
            ScrollBlockAssistantWidgetView(entry: entry)
        }
        .configurationDisplayName("ScrollBlock Focus Assistant")
        .description("View remaining daily scrolling allowance and trigger an AI focus intervention.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
