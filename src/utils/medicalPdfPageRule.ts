/**
 * How long a medical resume PDF may be, and who is allowed to download one that
 * misses the mark.
 *
 * WHY THIS EXISTS
 * ---------------
 * A medical resume is a two-page deliverable. Three-page PDFs were reaching
 * clients and interns anyway, from two different directions:
 *
 *   - the dashboard's Select PDF Scale modal warned "Resume currently spans 3
 *     pages" and left the green Download PDF button fully enabled, because the
 *     page-count gate read `isOperator && ...` and a client is not an operator.
 *     The warning was advice nobody had to take.
 *
 *   - the resume maker never counted pages at all. Its modal painted every
 *     count above 1 as "Ready to download!", and its blue toolbar Download PDF
 *     button generated and saved a PDF without opening the modal at all.
 *
 * ASYMMETRIC ON PURPOSE
 * ---------------------
 * Too MANY pages blocks everyone. Anyone looking at the modal can drag the
 * scale slider down until the preview fits, so the rule is always satisfiable
 * and nobody needs an escape hatch.
 *
 * Too FEW pages is a quality gate, enforced only where `enforceMinimum` is set
 * (operators on the dashboard). An operator can edit the content until it fills
 * two pages; a client cannot. Applying the minimum to a client would leave the
 * Download button permanently dead on a resume they are not allowed to rewrite.
 *
 * AN UNKNOWN PAGE COUNT FAILS OPEN
 * --------------------------------
 * pageCount is null when pdf.js could not parse the PDF - its worker is fetched
 * from a CDN, so that is a real failure mode and not a hypothetical one. A parse
 * failure must not take the Download button away from everybody, so the count is
 * treated as advisory when it is missing. Every path that can produce a count
 * therefore counts the real bytes rather than trusting a cached number.
 */

/** A medical resume is exactly this many pages. */
export const REQUIRED_MEDICAL_PDF_PAGES = 2;

/** The 3-page template (V=3) reuses the medical layout and is exactly this many pages. */
export const REQUIRED_THREE_PAGE_PDF_PAGES = 3;

export type MedicalGateReason = "too-many" | "too-few";

export interface MedicalDownloadGate {
     /** True when this PDF must not be saved. */
     blocked: boolean;
     reason: MedicalGateReason | null;
     /** Replacement for the "Download PDF" button label, or null to keep it. */
     label: string | null;
     /** One sentence saying what to do about it, for a toast or warning panel. */
     message: string | null;
}

const OPEN: MedicalDownloadGate = { blocked: false, reason: null, label: null, message: null };

/**
 * Decide whether a medical resume PDF of `pageCount` pages may be downloaded.
 *
 * Pure: no DOM, no storage, no network. Every caller - button state, button
 * label, warning panel, and the guard inside the download handler - derives from
 * this one function so they cannot disagree with each other.
 *
 * @param pageCount           pages in the PDF, or null/undefined if unknown
 * @param opts.enforceMinimum also block PDFs SHORTER than the required length
 */
export function medicalDownloadGate(
     pageCount: number | null | undefined,
     opts: { enforceMinimum?: boolean; requiredPages?: number } = {}
): MedicalDownloadGate {
     const REQUIRED_PAGES = opts.requiredPages ?? REQUIRED_MEDICAL_PDF_PAGES;
     if (typeof pageCount !== "number" || !Number.isFinite(pageCount)) return OPEN;

     if (pageCount > REQUIRED_PAGES) {
          return {
               blocked: true,
               reason: "too-many",
               label: `Please scale down to ${REQUIRED_PAGES} pages`,
               message:
                    `A resume of this template must fit in ${REQUIRED_PAGES} pages. ` +
                    `This one spans ${pageCount}. Reduce the scale until the preview shows ` +
                    `${REQUIRED_PAGES} pages, then download.`,
          };
     }

     if (opts.enforceMinimum && pageCount < REQUIRED_PAGES) {
          return {
               blocked: true,
               reason: "too-few",
               label: `Showing ${pageCount} page${pageCount === 1 ? "" : "s"} - increase scale`,
               message:
                    `A resume of this template should fill ${REQUIRED_PAGES} pages. ` +
                    `Increase the scale until the preview reaches ${REQUIRED_PAGES} pages.`,
          };
     }

     return OPEN;
}

/** Minimal shape of pdfjs-dist that countPdfPages needs, so this file imports nothing. */
type PdfJsLike = {
     getDocument: (src: { data: ArrayBuffer }) => { promise: Promise<{ numPages: number }> };
};

/**
 * Page count of a PDF blob, or null when it cannot be read.
 *
 * Counting the bytes that are about to be saved is the only check that cannot be
 * fooled by stale component state: a preview blob can outlive the page count
 * that was measured from it, and a freshly generated PDF has never been measured
 * at all.
 */
export async function countPdfPages(blob: Blob, pdfjs: PdfJsLike): Promise<number | null> {
     try {
          const arrayBuffer = await blob.arrayBuffer();
          const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;
          return pdf.numPages;
     } catch (err) {
          console.error("[medicalPdfPageRule] could not read page count:", err);
          return null;
     }
}

/**
 * Largest scale (0.5 - 1.5, step 0.02, the same grid as the scale slider and the
 * Speedy Apply server) whose PDF still fits `target` pages.
 *
 * Used where nobody is looking at a slider (the job card's direct download for a
 * client). `render(scale)` resolves to { blob, pages }. Pages only grow with
 * scale, so this is a binary search. Returns fits=false with the smallest-scale
 * PDF when even 0.5 spills, and fits=null when pages cannot be counted (fails
 * open, like the rest of this file).
 */
export async function findScaleForPages(
     render: (scale: number) => Promise<{ blob: Blob; pages: number | null }>,
     target: number
): Promise<{ blob: Blob; pages: number | null; scale: number; fits: boolean | null }> {
     const MIN = 0.5;
     const STEP = 0.02;
     const top = Math.round((1.5 - MIN) / STEP);
     const scaleAt = (i: number) => Math.round((MIN + i * STEP) * 100) / 100;
     const seen = new Map<number, { blob: Blob; pages: number | null }>();
     const at = async (i: number) => {
          if (!seen.has(i)) seen.set(i, await render(scaleAt(i)));
          return seen.get(i)!;
     };
     const fits = (r: { pages: number | null }) => r.pages !== null && r.pages <= target;
     const done = (i: number, r: { blob: Blob; pages: number | null }, ok: boolean | null = true) => ({
          blob: r.blob,
          pages: r.pages,
          scale: scaleAt(i),
          fits: ok,
     });

     const start = Math.round((1.0 - MIN) / STEP);
     const first = await at(start);
     if (first.pages === null) return done(start, first, null);

     let lo: number;
     let hi: number;
     if (fits(first)) {
          lo = start;
          const max = await at(top);
          if (max.pages === null) return done(top, max, null);
          if (fits(max)) return done(top, max);
          hi = top;
     } else {
          hi = start;
          const min = await at(0);
          if (min.pages === null) return done(0, min, null);
          if (!fits(min)) return done(0, min, false);
          lo = 0;
     }
     while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          const r = await at(mid);
          if (r.pages === null) return done(mid, r, null);
          if (fits(r)) lo = mid;
          else hi = mid;
     }
     return done(lo, await at(lo));
}
