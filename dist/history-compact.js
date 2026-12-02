import { getHistory, getCompactedHistory, groupByChannel, renderHistory } from './history.js';
import { isHistorySyncReady, syncHistoryNow } from './history-sync.js';
export function compactOldestHistory(count = 50) {
    const history = getHistory();
    if (history.length === 0)
        return;
    const toCompactCount = Math.min(count, history.length);
    const kept = history.slice(0, history.length - toCompactCount);
    const oldest = history.slice(history.length - toCompactCount);
    const existingCompacted = getCompactedHistory();
    const existingEntries = (existingCompacted?.channels ?? []).flatMap(ch => ch.videos.map(v => ({
        kind: 'youtube',
        videoData: v.videoData,
        dateViewed: v.dateViewed,
        wasWatchLater: v.wasWatchLater,
        progress: v.progress
    })));
    const oldestYouTube = oldest.filter((e) => e.kind === 'youtube');
    const mergedById = [...existingEntries, ...oldestYouTube].reduce((acc, entry) => {
        const id = entry.videoData.video_id;
        const prev = acc[id];
        if (!prev || entry.dateViewed > prev.dateViewed) {
            acc[id] = entry;
        }
        return acc;
    }, {});
    const compacted = {
        compactedAt: new Date().toISOString(),
        channels: groupByChannel(Object.values(mergedById), "count")
    };
    localStorage.setItem("compactedHistory", JSON.stringify(compacted));
    localStorage.setItem("history", JSON.stringify(kept));
    renderHistory();
    if (isHistorySyncReady()) {
        syncHistoryNow();
    }
}
