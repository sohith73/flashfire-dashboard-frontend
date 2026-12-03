/**
 * Leadership role subtitles: several per role, shown full width.
 *
 * A leadership entry has `subtitle` (the original single line) plus an optional
 * list of `extraSubtitles`. Both are plain text; `**bold**` and `<a>label|url</a>`
 * markup work in each.
 *
 * LOOK
 *   - Two or more subtitles, or a lone subtitle the operator typed a "•" / "-" in
 *     front of: every subtitle is a bullet (same style as the experience points).
 *   - A single plain subtitle keeps its old look (a plain line, no bullet), so
 *     resumes saved before this feature do not change.
 *   - Subtitles sit BELOW the title/date row at full page width. They used to sit
 *     in the left column beside the dates, so they wrapped at about 75% of the
 *     page and left a ragged gap on the right.
 *
 * PDF
 *   The PDF server puts `subtitle` inside the narrow left column and passes HTML
 *   through untouched. So for the PDF REQUEST ONLY, each subtitle is sent as its
 *   own date-less entry (a date-less entry uses the full width). The saved resume
 *   keeps the plain fields. Keep in sync with Utils/optimizedResumePdf.js in the
 *   dashboard backend.
 */

const TYPED_BULLET = /^\s*[•\-–]\s+/;

export interface LeadershipSubtitleHolder {
    id?: string;
    subtitle?: string;
    extraSubtitles?: string[];
}

export interface SubtitleRow {
    text: string;
    bullet: boolean;
}

/** The subtitle rows of one role, in order, with blanks dropped and typed bullets stripped. */
export function leadershipSubtitleRows(item: LeadershipSubtitleHolder): SubtitleRow[] {
    const raw = [item.subtitle ?? "", ...(Array.isArray(item.extraSubtitles) ? item.extraSubtitles : [])]
        .map((s) => String(s ?? ""))
        .filter((s) => s.trim() !== "");
    if (raw.length === 0) return [];
    const bullet = raw.length >= 2 || TYPED_BULLET.test(raw[0]);
    return raw.map((s) => ({ text: s.replace(TYPED_BULLET, "").trim(), bullet }));
}

const rowHtml = (row: SubtitleRow) =>
    row.bullet
        ? `<span style="font-weight:normal;display:block;padding-left:9px;text-indent:-9px;text-align:justify;margin-top:3px;">` +
          `<span style="display:inline-block;width:9px;text-indent:0;">&bull;</span>${row.text}</span>`
        : `<span style="font-weight:normal;display:block;text-align:justify;">${row.text}</span>`;

/** Leadership list for the PDF request: the role, then one date-less entry per subtitle. */
export function withExpandedLeadershipSubtitles<T extends LeadershipSubtitleHolder>(
    items: T[] | undefined | null
): any[] {
    const out: any[] = [];
    for (const item of items || []) {
        const rows = leadershipSubtitleRows(item);
        const { extraSubtitles: _extra, ...rest } = item as any;
        if (rows.length === 0) {
            out.push(rest);
            continue;
        }
        out.push({ ...rest, subtitle: "" });
        rows.forEach((row, i) =>
            out.push({
                id: `${item.id ?? "role"}-sub-${i}`,
                title: rowHtml(row),
                organization: "",
                subtitle: "",
                location: "",
                duration: "",
            })
        );
    }
    return out;
}
