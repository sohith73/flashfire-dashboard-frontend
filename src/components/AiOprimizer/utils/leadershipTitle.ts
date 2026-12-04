/**
 * Weight of a leadership title line.
 *
 * A title is bold by default. When it carries **bold** markers the writer is
 * choosing the bold part themselves ("**Label:** description"), so the line is
 * normal weight and only the marked words are bold. Bolding the whole line made
 * the markers do nothing.
 *
 * The PDF engine applies the same rule (_title_weight in optimized_server.py),
 * so the preview and the downloaded PDF match. Keep them in sync.
 */
const BOLD_MARKER = /\*\*\{(.*?)\}\*\*|\*\*(.+?)\*\*/;

export function leadershipTitleWeight(title: string | undefined | null): "normal" | "bold" {
    return BOLD_MARKER.test(String(title ?? "")) ? "normal" : "bold";
}
