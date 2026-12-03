/**
 * Bullets for custom-section content in the downloaded PDF.
 *
 * The on-screen preview (ResumePreview / ResumePreviewMedical) draws each line
 * of a custom section as a bullet. The PDF is drawn by the separate PDF server
 * (/v1/generate-pdf), which prints custom-section lines as plain paragraphs but
 * passes HTML in the content through untouched (verified with a dummy resume:
 * bold `**x**` and `<a>label|url</a>` markup still work inside it). So the
 * bullets are added here, to the PAYLOAD ONLY. The saved resume keeps the plain
 * text the operator typed, so editing, the JSON copy and the preview are not
 * affected.
 *
 * Layout matches the experience points: bullet at the margin, text 9px in,
 * wrapped lines aligned under the text, 3px between points.
 *
 * Keep in sync with Utils/optimizedResumePdf.js in the dashboard backend.
 */

const TYPED_BULLET = /^\s*[•\-–]\s+/;

const row = (text: string) =>
    `<div style="padding-left:9px;text-indent:-9px;margin-bottom:3px;">` +
    `<span style="display:inline-block;width:9px;text-indent:0;">&bull;</span>` +
    `${text}</div>`;

/** One bullet per non-empty line. A bullet the operator typed is not doubled. */
export function bulletizeCustomSectionContent(content: string | undefined | null): string {
    return String(content ?? "")
        .split("\n")
        .map((line) => line.replace(TYPED_BULLET, ""))
        .filter((line) => line.trim() !== "")
        .map(row)
        .join("\n");
}

/** Copy of `sections` with every `content` bulletized. Use only when building the PDF request. */
export function withBulletedCustomSections<T extends { content?: string }>(
    sections: T[] | undefined | null
): T[] {
    return (sections || []).map((s) =>
        typeof s?.content === "string" ? { ...s, content: bulletizeCustomSectionContent(s.content) } : s
    );
}
