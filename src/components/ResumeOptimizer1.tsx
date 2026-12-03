// import { ArrowLeftCircle, DownloadCloud } from "lucide-react";
// import React, { useEffect, useState } from "react";

// type PendingType = "optimized" | "coverLetter" | null;

// type Entry = {
//   jobRole: string;
//   companyName: string;
//   jobLink?: string;
//   url: string;
//   createdAt?: string | Date;
//   jobId?: string;
// };

// // Cloudinary sometimes serves PDFs under `image/upload`.
// // For iframes, we want the original bytes. Convert to `raw/upload`.
// // const toRawPdfUrl = (url: string | null) =>
// //   url ? url.replace("/image/upload/", "/raw/upload/") : url;
// const toRawPdfUrl = (url: any): string | null => {
//   if (!url) return null;

//   // if already a string
//   if (typeof url === "string") {
//     return url.replace("/image/upload/", "/raw/upload/");
//   }

//   // if object with secure_url
//   if (typeof url === "object" && url.secure_url) {
//     return url.secure_url.replace("/image/upload/", "/raw/upload/");
//   }

//   return null; // fallback
// };


// const fmtDate = (d?: string | Date) =>
//   d ? new Date(d).toLocaleDateString(undefined, { month: "short", day: "2-digit", year: "numeric" }) : "—";

// // Small download icon (no external deps)
// const DownloadIcon = () => (
//   <svg viewBox="0 0 24 24" className="w-5 h-5" fill="currentColor">
//     <path d="M12 3a1 1 0 011 1v9.586l2.293-2.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4A1 1 0 118.707 11.293L11 13.586V4a1 1 0 011-1z"></path>
//     <path d="M5 18a1 1 0 011-1h12a1 1 0 110 2H6a1 1 0 01-1-1z"></path>
//   </svg>
// );

// export default function DocumentUpload() {
//   const [activeTab, setActiveTab] = useState<"base" | "optimized" | "cover">("base");

//   const [baseResume, setBaseResume] = useState("");
//   const [optimizedList, setOptimizedList] = useState<Entry[]>([]);
//   const [coverList, setCoverList] = useState<Entry[]>([]);

//   const [showMetaModal, setShowMetaModal] = useState<PendingType>(null);
//   const [pendingUploadType, setPendingUploadType] = useState<PendingType>(null);
//   const [selectedFile, setSelectedFile] = useState<File | null>(null);
//   const [isUploading, setIsUploading] = useState(false);
//   const [metadata, setMetadata] = useState({ jobRole: "", companyName: "", jobLink: "" });

//   // Preview state
//   const [previewMode, setPreviewMode] = useState<boolean>(true); // true = show iframe; false = list/upload (table)
//   const [activePreviewUrl, setActivePreviewUrl] = useState<string | null>(null);
//   const [iframeError, setIframeError] = useState<string | null>(null);

//   // ---- helpers ----
//   const readAuth = () => {
//     const storedAuth = localStorage.getItem("userAuth");
//     if (!storedAuth) {
//       alert("Not logged in");
//       return null;
//     }
//     try {
//       return JSON.parse(storedAuth);
//     } catch {
//       alert("Auth data corrupted. Please login again.");
//       return null;
//     }
//   };

//   // Merge into existing userAuth: replace userDetails, keep/refresh token, preserve other keys
// const writeAuth = (serverUser: any, token?: string) => {
//   const existingRaw = localStorage.getItem("userAuth");
//   const existing = existingRaw ? JSON.parse(existingRaw) : {};
//   const finalToken = token || existing?.token || "";

//   const updated = {
//     ...existing,             // keep any other fields living in userAuth
//     userDetails: serverUser, // replace with latest server copy
//     token: finalToken,       // prefer provided token, else keep old
//   };

//   localStorage.setItem("userAuth", JSON.stringify(updated));
// };


//   const uploadToCloudinary = async (file: File) => {
//     const isPdf = file.type === "application/pdf";
//     const formData = new FormData();
//     formData.append("file", file);
//     formData.append("upload_preset", import.meta.env.VITE_CLOUDINARY_CLOUD_PRESET_PDF);

//     // Use the correct endpoint for PDFs so we get a clean PDF URL
//     const resource = isPdf ? "raw" : "auto";
//     const res = await fetch(
//       `https://api.cloudinary.com/v1_1/${import.meta.env.VITE_CLOUDINARY_CLOUD_NAME}/${resource}/upload`,
//       { method: "POST", body: formData }
//     );
//     if (!res.ok) throw new Error("Cloudinary upload failed");
//     const data = await res.json();
//     if (!data?.secure_url) throw new Error("No secure_url returned");

//     const url: string = isPdf
//       ? (data.secure_url as string).replace("/image/upload/", "/raw/upload/")
//       : (data.secure_url as string);

//     return url;
//   };

//   const persistToBackend = async (payload: any) => {
//     const res = await fetch(`${import.meta.env.VITE_API_BASE_URL}/api/plans/select`, {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify(payload),
//     });
//     if (!res.ok) throw new Error("Backend save failed");
//     return res.json(); // -> { userDetails: {..., resumeLink, optimizedResumes, coverLetters } }
//   };

//   // ---- initialization (hydrate from userAuth) ----
//   useEffect(() => {
//     const parsed = readAuth();
//     if (!parsed) return;
//     const u = parsed.userDetails || {};
//     setBaseResume(u.resumeLink || "");
//     setOptimizedList(Array.isArray(u.optimizedResumes) ? u.optimizedResumes : []);
//     setCoverList(Array.isArray(u.coverLetters) ? u.coverLetters : []);
//   }, []);

//   // Default preview per tab (only when in preview mode AND no preview selected yet)
//   useEffect(() => {
//     if (!previewMode) return;
//     if (activePreviewUrl) return; // don't override a user-selected preview
//     setIframeError(null);

//     let defaultUrl: string | null = null;
//     if (activeTab === "base") defaultUrl = baseResume || null;
//     else if (activeTab === "optimized") defaultUrl = optimizedList[0]?.url || null;
//     else if (activeTab === "cover") defaultUrl = coverList[0]?.url || null;

//     setActivePreviewUrl(toRawPdfUrl(defaultUrl));
//   }, [
//     activeTab,
//     baseResume,
//     optimizedList,
//     coverList,
//     previewMode,
//     activePreviewUrl,
//   ]);

//   // ---- handlers ----
//   const handleFileUpload = async (
//     e: React.ChangeEvent<HTMLInputElement>,
//     type: "base" | "optimized" | "coverLetter"
//   ) => {
//     const file = e.target.files?.[0];
//     e.currentTarget.value = ""; // allow reselecting same file
//     if (!file) return;

//     if (type !== "base" && !baseResume) {
//       alert("Please upload Base Resume first.");
//       return;
//     }

//     if (type === "base") {
//       await uploadBaseResume(file);
//       setPreviewMode(true);
//       return;
//     }

//     // For optimized/coverLetter: open metadata modal (with Skip option)
//     setSelectedFile(file);
//     setPendingUploadType(type);
//     setShowMetaModal(type);
//   };

//   const uploadBaseResume = async (file: File) => {
//     if (isUploading) return;
//     setIsUploading(true);
//     try {
//       const uploadedURL = await uploadToCloudinary(file);

//       const parsed = readAuth();
//       if (!parsed) return;

//       const payload = {
//         token: parsed.token,
//         userDetails: parsed.userDetails,
//         resumeLink: uploadedURL, // base resume (no metadata)
//       };

//      const backendData = await persistToBackend(payload);
// const serverUser = backendData.userDetails || parsed.userDetails;

// // Persist and hydrate from server (merge style)
// writeAuth(serverUser, parsed.token);


//       setBaseResume(serverUser.resumeLink || uploadedURL);
//       setOptimizedList(Array.isArray(serverUser.optimizedResumes) ? serverUser.optimizedResumes : []);
//       setCoverList(Array.isArray(serverUser.coverLetters) ? serverUser.coverLetters : []);

//       // Show preview immediately (ensure raw URL)
//       setPreviewMode(true);
//       setActivePreviewUrl(toRawPdfUrl(serverUser.resumeLink || uploadedURL));
//       setIframeError(null);

//       alert("✅ Base resume uploaded successfully!");
//     } catch (err) {
//       console.error(err);
//       alert("Upload failed.");
//     } finally {
//       setIsUploading(false);
//     }
//   };

//   // Save with or without metadata
//   const handleMetadataSubmit = async (e?: React.FormEvent<HTMLFormElement>, skip = false) => {
//     if (e) e.preventDefault();
//     if (!selectedFile || !pendingUploadType) return;
//     if (isUploading) return;

//     setIsUploading(true);
//     try {
//       const uploadedURL = await uploadToCloudinary(selectedFile);
//       const parsed = readAuth();
//       if (!parsed) return;

//       const entry: Entry = skip
//         ? { jobRole: "", companyName: "", jobLink: "", url: uploadedURL, createdAt: new Date().toISOString() }
//         : { ...metadata, url: uploadedURL, createdAt: new Date().toISOString() };

//       const payload: any = {
//         token: parsed.token,
//         userDetails: parsed.userDetails,
//         resumeLink: baseResume,
//       };

//       if (pendingUploadType === "optimized") {
//         payload.optimizedResumeEntry = entry;
//       } else {
//         payload.coverLetterEntry = entry;
//       }

//       const backendData = await persistToBackend(payload);
// const serverUser = backendData.userDetails || parsed.userDetails;

// // Persist and hydrate from server (merge style)
// writeAuth(serverUser, parsed.token);


//       setBaseResume(serverUser.resumeLink || baseResume);
//       setOptimizedList(Array.isArray(serverUser.optimizedResumes) ? serverUser.optimizedResumes : []);
//       setCoverList(Array.isArray(serverUser.coverLetters) ? serverUser.coverLetters : []);

//       // Immediately preview the doc we just uploaded
//       setPreviewMode(true);
//       setActivePreviewUrl(toRawPdfUrl(uploadedURL));
//       setIframeError(null);

//       alert(`✅ ${pendingUploadType === "optimized" ? "Optimized resume" : "Cover letter"} uploaded successfully!`);

//       // reset modal state
//       setMetadata({ jobRole: "", companyName: "", jobLink: "" });
//       setShowMetaModal(null);
//       setPendingUploadType(null);
//       setSelectedFile(null);
//     } catch (err) {
//       console.error(err);
//       alert("Upload failed.");
//     } finally {
//       setIsUploading(false);
//     }
//   };

//   // ---- Reusable Table (list view when View All Docs) ----
//   const DocsTable = ({
//     items,
//     category,
//     onPick,
//   }: {
//     items: Entry[];
//     category: "Resume" | "Cover Letter" | "Base";
//     onPick: (item: Entry) => void;
//   }) => (
//     <div className="border rounded-lg overflow-hidden">
//       <div className="grid grid-cols-12 bg-gray-100 text-sm font-bold px-4 py-3 ">
//         <div className="col-span-6">Title</div>
//         <div className="col-span-2">Category</div>
//         <div className="col-span-2">Created On</div>
//         <div className="col-span-1">Job links</div>
//         <div className="col-span-1 text-right">Quick actions</div>
//       </div>

//       {items.length === 0 ? (
//         <div className="px-4 py-6 text-sm text-gray-500">No documents yet.</div>
//       ) : (
//         <ul className="divide-y flex flex-col flex-col-reverse">
//           {items.map((it, i) => (
//             <li
//               key={i}
//               className="grid grid-cols-12 items-center px-4 py-4 hover:bg-gray-50 cursor-pointer"
//               onClick={() => onPick(it)}
//               title="Click to preview"
//             >
//               <div className="col-span-6 min-w-0">
//                 <p className="truncate">
//                   {(it.jobRole || "—") + " at " + (it.companyName || "—")}
//                 </p>
//               </div>
//               <div className="col-span-2">{category}</div>
//               <div className="col-span-2">{fmtDate(it.createdAt)}</div>
//               <div className="col-span-1">
//                 {it.jobLink ? (
//                   <a
//                     href={it.jobLink.startsWith('http') ? it.jobLink : `https://${it.jobLink}`}
//                     target="_blank"
//                     rel="noopener noreferrer"
//                     className="text-blue-600 hover:underline"
//                   >
//                     Click Here
//                   </a>
//                 ) : (
//                   '--'
//                 )}
//               </div>              
//               <div className="col-span-1 flex justify-end">
//                 <a
//                   href={toRawPdfUrl(it.url) || it.url}
//                   target="_blank"
//                   rel="noreferrer"
//                   className="text-gray-700 hover:text-blue-600"
//                   onClick={(e) => e.stopPropagation()}
//                   title="Download"
//                 >
//                   <DownloadIcon />
//                 </a>
//               </div>
//             </li>
//           ))}
//         </ul>
//       )}
//     </div>
//   );

//   // ---- Reusable Preview Panel (iframe) ----
//   const PreviewPanel = ({ url, onChange }: { url: string; onChange: () => void }) => {
//     if (!url) return null;
//     const src = `${url}#toolbar=1&navpanes=0&scrollbar=1`; // tweak viewer UI

//     return (
//       <div className="flex flex-col items-center">
//         <div className="border shadow mb-4 w-full max-w-3xl h-[80vh] bg-gray-50">

//           <iframe
//             key={url} // force reload when URL changes
//             title="pdf-preview"
//             src={src}
//             className="w-full h-full"
//             onLoad={() => setIframeError(null)}
//           />
//         </div>

//         {iframeError && (
//           <div className="text-sm text-red-600 mb-2">
//             Couldn’t preview this PDF here. You can still download it below.
//           </div>
//         )}

//         <div className="flex gap-2">
//           <a
//             href={url}
//             target="_blank"
//             rel="noreferrer"
//             className="bg-blue-600 text-white px-4 py-2 rounded"
//           >
//             Download
//           </a> 
//           <button onClick={onChange} className="bg-blue-500 hover:bg-blue-700 text-white px-4 py-2 rounded">
//             View All Docs
//           </button>
//         </div>
//       </div>
//     );
//   };

//   // ---- UI ----
//   return (
//     <div className="max-w-5xl mx-auto p-4">
//       <div className="grid grid-cols-12 gap-4 h-fit overflow-y-scroll">
//         {/* Left sidebar */}
//         <aside className="col-span-12 md:col-span-3 fixed top-25 ml-4 w-1/5 left-0 ">
//           <div className="bg-white rounded-lg shadow border">
//             <h2 className="px-4 py-3 font-semibold border-b">Documents</h2>
//             <nav className="flex md:flex-col">
//               <button
//                 className={`px-4 py-3 text-left w-full hover:bg-gray-50 ${activeTab === "base" ? "bg-blue-50 text-blue-700 font-medium" : ""}`}
//                 onClick={() => {
//                   setActiveTab("base");
//                   setPreviewMode(true);
//                   setActivePreviewUrl(null);
//                 }}
//               >
//                 Base Resume
//               </button>
//               <button
//                 className={`px-4 py-3 text-left w-full hover:bg-gray-50 ${activeTab === "optimized" ? "bg-blue-50 text-blue-700 font-medium" : ""}`}
//                 onClick={() => {
//                   setActiveTab("optimized");
//                   setPreviewMode(false);
//                   setActivePreviewUrl(null);
//                 }}
//               >
//                 Optimized Resumes
//               </button>
//               <button
//                 className={`px-4 py-3 text-left w-full hover:bg-gray-50 ${activeTab === "cover" ? "bg-blue-50 text-blue-700 font-medium" : ""}`}
//                 onClick={() => {
//                   setActiveTab("cover");
//                   setPreviewMode(false);
//                   setActivePreviewUrl(null);
//                 }}
//               >
//                 Cover Letters
//               </button>
//             </nav>
//           </div>
//         </aside>

//         {/* Main content */}
//         <main className="col-span-12 md:col-span-9 w-3/4 fixed right-10">
//           <div className="bg-white rounded-lg shadow border p-4 w-[70vw] h-[90vh] overflow-y-scroll">
//             {/* BASE TAB */}
//             {activeTab === "base" && (
//               <section>
//                 <div className="flex items-center justify-between mb-3">
//                   <h3 className="text-lg font-semibold">Base Resume</h3>
//                   {baseResume && previewMode && (
//                     <button
//                       className="px-3 py-1.5 rounded bg-blue-500 hover:bg-blue-700 text-white text-sm"
//                       onClick={() => setPreviewMode(false)}
//                     ><ArrowLeftCircle />
//                       View All Docs
//                     </button>
//                   )}
//                 </div>

//                 {baseResume && previewMode ? (
//                   <PreviewPanel
//                     url={toRawPdfUrl(activePreviewUrl || baseResume) as string}
//                     onChange={() => setPreviewMode(false)}
//                   />
//                 ) : (
//                   <>
//                     {/* Base table (single row if exists) */}
//                     {baseResume ? (
//                       <DocsTable
//                         items={[
//                           {
//                             jobRole: "Base Resume",
//                             companyName: "",
//                             url: baseResume,
//                             createdAt: undefined,
//                           },
//                         ]}
//                         category="Base"
//                         onPick={(it) => {
//                           setActivePreviewUrl(toRawPdfUrl(it.url)!);
//                           setPreviewMode(true);
//                           setIframeError(null);
//                         }}
//                       />
//                     ) : (
//                       <p className="text-sm text-gray-500 mb-4">No base resume uploaded yet.</p>
//                     )}

//                     <div className="mt-4">
//                       <label className="inline-flex items-center gap-2 cursor-pointer">
//                         <span className="text-sm font-medium">Upload / Replace Base Resume</span>
//                         <input
//                           type="file"
//                           className="hidden"
//                           accept="application/pdf,.pdf"
//                           onChange={(e) => handleFileUpload(e, "base")}
//                           disabled={isUploading}
//                         />
//                         <span className="px-3 py-1.5 rounded bg-blue-600 text-white text-sm">Choose File</span>
//                       </label>
//                     </div>
//                   </>
//                 )}
//               </section>
//             )}

//             {/* OPTIMIZED TAB */}
//             {activeTab === "optimized" && (
//               <section>
//                 <div className="flex items-center justify-between mb-3">
//                   <h3 className="text-lg font-semibold">Optimized Resumes</h3>
//                   {previewMode ? (
//                     // <div className="flex gap-4 px-3 py-1.5 rounded">
//                     //   <button type="button" className="p-2 m-2 rounded bg-blue-400 hover:bg-blue-700 flex"><a href=""><DownloadCloud /> Download  </a></button>
//                     <button
//                       className="p-2 m-2 rounded bg-blue-500 hover:bg-blue-700 text-white text-sm"
//                       onClick={() => setPreviewMode(false)}
//                     ><ArrowLeftCircle />
//                       View All Docs
//                     </button>
//                     // </div>
//                   ) : (
//                     <label className="inline-flex items-center gap-2 cursor-pointer">
//                       <span className="text-sm font-medium">Upload New</span>
//                       <input
//                         type="file"
//                         className="hidden"
//                         accept="application/pdf,.pdf"
//                         onChange={(e) => handleFileUpload(e, "optimized")}
//                         disabled={isUploading}
//                       />
//                       <span className="px-3 py-1.5 rounded bg-blue-600 text-white text-sm">Choose File</span>
//                     </label>
//                   )}
//                 </div>

//                 {optimizedList.length === 0 ? (
//                   <p className="text-sm text-gray-500">No optimized resumes yet.</p>
//                 ) : previewMode && activePreviewUrl ? (
//                   <PreviewPanel
//                     url={toRawPdfUrl(activePreviewUrl) as string}
//                     onChange={() => setPreviewMode(false)}
//                   />
//                 ) : (
//                   <DocsTable
//                     items={optimizedList}
//                     category="Resume"
//                     onPick={(it) => {
//                       setActivePreviewUrl(toRawPdfUrl(it.url)!);
//                       setPreviewMode(true);
//                       setIframeError(null);
//                     }}
//                   />
//                 )}
//               </section>
//             )}

//             {/* COVER TAB */}
//             {activeTab === "cover" && (
//               <section>
//                 <div className="flex items-center justify-between mb-3">
//                   <h3 className="text-lg font-semibold">Cover Letters</h3>
//                   {previewMode ? (
//                     <button
//                       className="px-3 py-1.5 rounded bg-blue-500 hover:bg-blue-700 text-white text-sm"
//                       onClick={() => setPreviewMode(false)}
//                     ><ArrowLeftCircle />
//                       View All Docs
//                     </button>
//                   ) : (
//                     <label className="inline-flex items-center gap-2 cursor-pointer">
//                       <span className="text-sm font-medium">Upload New</span>
//                       <input
//                         type="file"
//                         className="hidden"
//                         accept="application/pdf,.pdf"
//                         onChange={(e) => handleFileUpload(e, "coverLetter")}
//                         disabled={isUploading}
//                       />
//                       <span className="px-3 py-1.5 rounded bg-blue-600 text-white text-sm">Choose File</span>
//                     </label>
//                   )}
//                 </div>

//                 {coverList.length === 0 ? (
//                   <p className="text-sm text-gray-500">No cover letters yet.</p>
//                 ) : previewMode && activePreviewUrl ? (
//                   <PreviewPanel
//                     url={toRawPdfUrl(activePreviewUrl) as string}
//                     onChange={() => setPreviewMode(false)}
//                   />
//                 ) : (
//                   <DocsTable
//                     items={coverList}
//                     category="Cover Letter"
//                     onPick={(it) => {
//                       setActivePreviewUrl(toRawPdfUrl(it.url)!);
//                       setPreviewMode(true);
//                       setIframeError(null);
//                     }}
//                   />
//                 )}
//               </section>
//             )}
//           </div>
//         </main>
//       </div>

//       {/* Metadata modal */}
//       {showMetaModal && (
//         <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50" role="dialog" aria-modal="true">
//           <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-4">
//             <div className="flex items-center justify-between mb-2">
//               <h2 className="text-lg font-semibold">
//                 {showMetaModal === "optimized" ? "Optimized Resume Details" : "Cover Letter Details"}
//               </h2>
//               <button
//                 type="button"
//                 className="text-gray-500 hover:text-gray-800"
//                 onClick={() => {
//                   if (!isUploading) {
//                     setShowMetaModal(null);
//                     setPendingUploadType(null);
//                     setSelectedFile(null);
//                     setMetadata({ jobRole: "", companyName: "", jobLink: "" });
//                   }
//                 }}
//                 aria-label="Close"
//               >
//                 ✕
//               </button>
//             </div>

//             <form onSubmit={(e) => handleMetadataSubmit(e, false)} className="space-y-3">
//               <div>
//                 <label className="block text-sm font-medium">Job Role</label>
//                 <input
//                   type="text"
//                   value={metadata.jobRole}
//                   onChange={(e) => setMetadata((prev) => ({ ...prev, jobRole: e.target.value }))}
//                   className="w-full border p-2 rounded"
//                   disabled={isUploading}
//                   placeholder="e.g., Data Analyst"
//                 />
//               </div>
//               <div>
//                 <label className="block text-sm font-medium">Company Name</label>
//                 <input
//                   type="text"
//                   value={metadata.companyName}
//                   onChange={(e) => setMetadata((prev) => ({ ...prev, companyName: e.target.value }))}
//                   className="w-full border p-2 rounded"
//                   disabled={isUploading}
//                   placeholder="e.g., Acme Corp"
//                 />
//               </div>
//               <div>
//                 <label className="block text-sm font-medium">Job Link</label>
//                 <input
//                   type="url"
//                   value={metadata.jobLink}
//                   onChange={(e) => setMetadata((prev) => ({ ...prev, jobLink: e.target.value }))}
//                   className="w-full border p-2 rounded"
//                   disabled={isUploading}
//                   placeholder="https://careers.example.com/job/123"
//                 />
//               </div>

//               <div className="flex gap-2 pt-1">
//                 <button type="submit" disabled={isUploading} className="bg-blue-600 text-white px-4 py-2 rounded w-1/2">
//                   {isUploading ? "Uploading..." : "Save & Upload"}
//                 </button>
//                 <button
//                   type="button"
//                   disabled={isUploading}
//                   onClick={() => handleMetadataSubmit(undefined, true)}
//                   className="bg-gray-600 text-white px-4 py-2 rounded w-1/2"
//                 >
//                   {isUploading ? "Uploading..." : "Skip Metadata"}
//                 </button>
//               </div>
//             </form>
//           </div>
//         </div>
//       )}
//     </div>
//   );
// }

import { ArrowLeftCircle, ExternalLink, Mail, FileText, Eye, Pencil, Trash2, Download, Upload } from "lucide-react";
import React, { useEffect, useState, useContext, useMemo } from "react";
import { UserContext } from '../state_management/UserContext.js';
import { ResumePreview } from './AiOprimizer/components/ResumePreview.tsx';
// import { ResumePreview1 } from './AiOprimizer/components/ResumePreview1.tsx';
import { ResumePreviewMedical } from './AiOprimizer/components/ResumePreviewMedical.tsx';
import { useOperationsStore, isOpsRole } from "../state_management/Operations.ts";
import { PAGE_HEADER_BAR, PAGE_HEADER_INNER, PAGE_MAIN } from "../styles/layout.ts";

type Entry = {
  jobRole: string;
  companyName: string;
  jobLink?: string;
  url: string;
  link?: string;
  createdAt?: string | Date;
  jobId?: string;
  jobID?: string;
  hasResume?: boolean;
  isJobBased?: boolean;
  isAttached?: boolean;
  name: string;
  title?: string;
  version?: number;
  resumeData?: any;
  showSummary?: boolean;
  showProjects?: boolean;
  showLeadership?: boolean;
  showSkills?: boolean;
  showPublications?: boolean;
  sectionOrder?: string[];
};

// Cloudinary sometimes serves PDFs under `image/upload`.
// For iframes, we want the original bytes. Convert to `raw/upload`.
// Cloudinary sometimes serves PDFs under `image/upload`.
// For preview (iframe), use `/raw/upload/`
// For download, add `/fl_attachment/`
// Turn an arbitrary label into a safe, readable file name (no extension).
function sanitizeFileName(name?: string): string {
  return (name || "document")
    .trim()
    .replace(/\.pdf$/i, "")
    .replace(/[^a-zA-Z0-9-_]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 80) || "document";
}

// Build a friendly download name for a document entry, e.g. "Manav_Patel_Cover_Letter".
// Placeholder names that carry no real identity — treat these as "no name" so
// we fall back to the client's name (e.g. an entry literally named "Cover_Letter").
const GENERIC_DOC_NAMES = new Set([
  "",
  "document",
  "cover_letter",
  "coverletter",
  "transcript",
  "resume",
  "untitled",
  "untitled_resume",
  "unnamed",
]);

function buildDownloadName(
  it: { name?: string; jobRole?: string; companyName?: string; title?: string },
  category: "Resume" | "Cover Letter" | "Base" | "Transcript",
  clientName?: string
): string {
  const suffix =
    category === "Cover Letter"
      ? "Cover_Letter"
      : category === "Transcript"
      ? "Transcript"
      : "Resume";

  const client = sanitizeFileName(clientName || "");
  const clientIsReal = client && !GENERIC_DOC_NAMES.has(client.toLowerCase());

  // The entry's own label, ignored when it's just a generic placeholder.
  const rawEntry =
    it?.name?.trim() ||
    it?.title?.trim() ||
    [it?.jobRole, it?.companyName].filter(Boolean).join("_") ||
    "";
  let entry = sanitizeFileName(rawEntry);
  if (GENERIC_DOC_NAMES.has(entry.toLowerCase())) entry = "";

  // Prefer the client name as the identity. Keep a meaningful entry label too
  // (e.g. a job-specific resume), prefixed with the client name when it isn't
  // already part of it.
  let base: string;
  if (clientIsReal && entry && !entry.toLowerCase().includes(client.toLowerCase())) {
    base = `${client}_${entry}`;
  } else {
    base = entry || client || "document";
  }

  // Avoid doubling the suffix (e.g. an entry already ending in "_Cover_Letter").
  if (base.toLowerCase().endsWith(suffix.toLowerCase())) {
    return base;
  }
  return `${base}_${suffix}`;
}

// Build a same-backend proxy URL that serves the PDF with a friendly
// Content-Disposition filename. The browser's built-in PDF viewer uses that
// header for its own download button, so previews saved from the inline viewer
// get the client name instead of the raw Cloudinary id. `dl` forces download.
function toDocProxyUrl(rawUrl: string, fileName: string, dl = false): string {
  const apiBase = import.meta.env.VITE_API_BASE_URL;
  if (!apiBase || !rawUrl) return rawUrl;
  const q = `url=${encodeURIComponent(rawUrl)}&name=${encodeURIComponent(sanitizeFileName(fileName))}${dl ? "&dl=1" : ""}`;
  return `${apiBase}/doc-proxy?${q}`;
}

function toRawPdfUrl(
  resume: string | { url?: string; link?: string },
  opts: { download?: boolean; fileName?: string } = {}
) {
  let pdfUrl = "";

  if (typeof resume === "string") {
    pdfUrl = resume;
  } else if (resume && typeof resume === "object") {
    pdfUrl = resume.link || resume.url || "";
  }

  if (!pdfUrl) return "";

  if (opts.download) {
    const flag = opts.fileName
      ? `fl_attachment:${sanitizeFileName(opts.fileName)}`
      : "fl_attachment";
    return pdfUrl.replace("/upload/", `/upload/${flag}/`);
  }
  return pdfUrl.replace("/upload/", "/upload/"); // ✅ preview inline
}


// const fmtDate = (d?: string | Date) =>
//   d
//     ? new Date(d).toLocaleDateString(undefined, {
//       month: "short",
//       day: "2-digit",
//       year: "numeric",
//     })
//     : "—";


type DocumentTabId = "base" | "optimized" | "cover" | "transcript" | "portfolio";

interface DocumentUploadProps {
  documentCategory?: DocumentTabId | null;
  onDocumentCategoryChange?: (category: DocumentTabId | null) => void;
}

export default function DocumentUpload({ documentCategory = null, onDocumentCategoryChange }: DocumentUploadProps = {}) {
  const [activeTab, setActiveTabState] = useState<DocumentTabId | null>(documentCategory);
  // Keep in sync with the sidebar's "Job tracker" document sub-links.
  useEffect(() => {
    setActiveTabState(documentCategory);
  }, [documentCategory]);
  const setActiveTab = (tab: DocumentTabId | null) => {
    setActiveTabState(tab);
    onDocumentCategoryChange?.(tab);
  };
  // const [fileNamePrompt, setFileNamePrompt] = useState<string>("");
  const context = useContext(UserContext);
  // Friendly download name for a doc, falling back to the viewed client's name
  // when the entry itself carries no stored name.
  const dlName = (
    it: any,
    category: "Resume" | "Cover Letter" | "Base" | "Transcript"
  ) => {
    let clientName = context?.userDetails?.name || "";
    if (!clientName) {
      try {
        clientName = JSON.parse(localStorage.getItem("userAuth") || "{}")?.userDetails?.name || "";
      } catch {
        clientName = "";
      }
    }
    return buildDownloadName(it || {}, category, clientName);
  };
  const [baseResume, setBaseResume] = useState<any[]>([]);
  // Structured "attached" base resume (parsed JSON assigned via ResumeIndex).
  // When present we show a "Base Resume" row that opens the same structured
  // preview (ResumePreview / ResumePreviewMedical) used for optimized resumes.
  const [baseResumeData, setBaseResumeData] = useState<any>(null);
  const [optimizedList, setOptimizedList] = useState<Entry[]>([]);
  const [coverList, setCoverList] = useState<Entry[]>([]);
  const [transcriptList, setTranscriptList] = useState<any[]>([]);
  const [portfolioList, setPortfolioList] = useState<{ name: string; url: string; createdAt?: string }[]>([]);
  const [newPortfolioName, setNewPortfolioName] = useState("");
  const [newPortfolioUrl, setNewPortfolioUrl] = useState("");
  
  // Job-based resume states
  const [resumeData, setResumeData] = useState<any>(null);
  const [resumeLoading, setResumeLoading] = useState(false);
  const [fetchingResumes, setFetchingResumes] = useState(false);
  const { role} = useOperationsStore();
  
  // Search and filter states
  const [searchTerm, setSearchTerm] = useState('');
  const [filteredResumes, setFilteredResumes] = useState<Entry[]>([]);

  // Pagination for the optimized resumes list (sort logic unchanged; we only
  // slice the already-sorted list per page so latest still shows on top).
  const OPTIMIZED_PAGE_SIZE = 10;
  const [optimizedPage, setOptimizedPage] = useState(1);

  // const [showMetaModal, setShowMetaModal] = useState<PendingType>(null);
  // const [pendingUploadType, setPendingUploadType] = useState<PendingType>(null);
  // const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  // const [metadata, setMetadata] = useState({ jobRole: "", companyName: "", jobLink: "" });

  // Preview state
  const [previewMode, setPreviewMode] = useState<boolean>(false); // true = show iframe; false = list/upload (table)
  const [activePreviewUrl, setActivePreviewUrl] = useState<string | null>(
    null
  );
  // Friendly name used when downloading the currently-previewed document.
  const [activePreviewName, setActivePreviewName] = useState<string>("document");
  // Whether the backend `/doc-proxy` route is available. null = still probing.
  // When unavailable (older backend / unreachable), we load PDFs straight from
  // Cloudinary so previews never break — only the friendly-download naming is lost.
  const [proxyAvailable, setProxyAvailable] = useState<boolean | null>(null);
  const [iframeError, setIframeError] = useState<string | null>(null);

  // Probe once whether the backend exposes /doc-proxy. If not (older deploy or
  // unreachable), previews fall back to direct Cloudinary URLs.
  useEffect(() => {
    const apiBase = import.meta.env.VITE_API_BASE_URL;
    if (!apiBase) {
      setProxyAvailable(false);
      return;
    }
    let cancelled = false;
    fetch(`${apiBase}/doc-proxy?probe=1`)
      .then((r) => {
        if (!cancelled) setProxyAvailable(r.ok);
      })
      .catch(() => {
        if (!cancelled) setProxyAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // ---- helpers ----
  const readAuth = () => {
    const storedAuth = localStorage.getItem("userAuth");
    if (!storedAuth) {
      alert("Not logged in");
      return null;
    }
    try {
      return JSON.parse(storedAuth);
    } catch {
      alert("Auth data corrupted. Please login again.");
      return null;
    }
  };

  // Merge into existing userAuth: replace userDetails, keep/refresh token, preserve other keys
  const writeAuth = (serverUser: any, token?: string) => {
    const existingRaw = localStorage.getItem("userAuth");
    const existing = existingRaw ? JSON.parse(existingRaw) : {};
    const finalToken = token || existing?.token || "";

    const updated = {
      ...existing, // keep any other fields living in userAuth
      userDetails: serverUser, // replace with latest server copy
      token: finalToken, // prefer provided token, else keep old
    };

    localStorage.setItem("userAuth", JSON.stringify(updated));
  };

  const uploadToCloudinary = async (file: File) => {
    try {
      // Use the new unified upload service
      const { uploadProfileFile } = await import('../utils/uploadService.ts');
      const url = await uploadProfileFile(file, 'resume');
      return url;
    } catch (error) {
      console.error("Upload failed:", error);
      throw new Error("Upload failed");
    }
  };

  const persistToBackend = async (payload: any) => {
    const base = import.meta.env.VITE_API_BASE_URL || "";
    const url =
      role === "operations"
        ? `${base}/operations/plans/select`
        : `${base}/api/plans/select`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error("Backend save failed");
    return res.json(); // -> { userDetails: {..., resumeLink, optimizedResumes, coverLetters } }
  };
  useEffect(() => {
    const parsed = readAuth();
    if (!parsed) return;
    const u = parsed.userDetails || {};

    // 🔹 Handle resumeLink migration (string → array of objects)
    if (Array.isArray(u.resumeLink)) {
      setBaseResume(u.resumeLink);
    } else if (typeof u.resumeLink === "string" && u.resumeLink.startsWith("http")) {
      setBaseResume([
        {
          name: u.resumeLink.split("/").pop() || "Imported Resume",
          createdAt: new Date().toISOString(),
          link: u.resumeLink,
          url: u.resumeLink
        },
      ]);
    } else {
      setBaseResume([]);
    }

    // Don't set optimizedList here - let fetchAllOptimizedResumes handle it
    // setOptimizedList(Array.isArray(u.optimizedResumes) ? u.optimizedResumes : []);
    setCoverList(Array.isArray(u.coverLetters) ? u.coverLetters : []);
    setTranscriptList(Array.isArray(u.transcript) ? u.transcript : []);
    setPortfolioList(Array.isArray(u.portfolioLinks) ? u.portfolioLinks : []);

    // Fetch job-based optimized resumes (this will include old Cloudinary resumes too)
    fetchAllOptimizedResumes();
  }, [context?.userDetails?.email]);

  // Function to fetch all optimized resumes (both old and new)
  const fetchAllOptimizedResumes = async () => {
    setFetchingResumes(true);
    try {
      const auth = readAuth();
      if (!auth || !auth.userDetails) {
        console.error('No user authentication found');
        return;
      }

      console.log('Fetching all optimized resumes for user:', auth.userDetails.email);

      // Fetch job-based optimized resumes using the new endpoint
      const jobResumesResponse = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/getOptimizedResumesForDocuments`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          email: auth.userDetails.email,
          userDetails: auth.userDetails
        })
      });

      let allResumes: Entry[] = [];

      if (jobResumesResponse.ok) {
        const jobData = await jobResumesResponse.json();
        console.log('Job-based resumes response:', jobData);
        console.log('Number of job-based resumes found:', jobData.optimizedResumes?.length || 0);
        
        if (jobData.success && jobData.optimizedResumes) {
          console.log('Mapping job resumes...');
          const jobResumes = jobData.optimizedResumes.map((resume: any) => {
            console.log('Processing resume:', {
              jobID: resume.jobID,
              title: resume.title,
              hasResumeData: !!resume.resumeData,
              version: resume.version
            });
            return {
              id: resume.id,
              jobID: resume.jobID,
              name: resume.title,
              jobRole: resume.jobRole,
              companyName: resume.companyName,
              jobLink: resume.jobLink,
              createdAt: resume.createdAt,
              category: resume.category,
              version: resume.version,
              hasResume: resume.hasResume,
              url: `#${resume.jobID}`,
              resumeUrl: `#${resume.jobID}`,
              link: `#${resume.jobID}`,
              isJobBased: true,
              resumeData: resume.resumeData,
              showSummary: resume.showSummary,
              showProjects: resume.showProjects,
              showLeadership: resume.showLeadership,
              showSkills: resume.showSkills,
              showPublications: resume.showPublications,
              sectionOrder: resume.sectionOrder
            };
          });
          allResumes = [...allResumes, ...jobResumes];
          console.log('Job-based resumes added:', jobResumes.length);
        } else {
          console.log('No optimized resumes in response or success=false');
        }
      } else {
        console.error('Failed to fetch job-based resumes:', jobResumesResponse.status);
        const errorText = await jobResumesResponse.text();
        console.error('Error response:', errorText);
      }

      // Also get old Cloudinary resumes from user profile
      const oldResumes = Array.isArray(auth.userDetails.optimizedResumes) ? auth.userDetails.optimizedResumes : [];
      const cloudinaryResumes = oldResumes.map((resume: any) => ({
        id: resume.id || Math.random().toString(),
        jobID: null,
        name: resume.name || 'Untitled Resume',
        jobRole: resume.jobRole || '',
        companyName: resume.companyName || '',
        jobLink: resume.jobLink || '',
        createdAt: resume.createdAt || new Date().toISOString(),
        category: 'Resume',
        version: 0,
        hasResume: true,
        url: resume.url || resume.link,
        resumeUrl: resume.url || resume.link,
        link: resume.url || resume.link,
        isJobBased: false
      }));

      allResumes = [...allResumes, ...cloudinaryResumes];

      console.log('All optimized resumes:', allResumes);
      
      // Debug: Log all dates to see what we're working with
      allResumes.forEach((resume, index) => {
        console.log(`Resume ${index}:`, {
          title: resume.title || resume.name,
          createdAt: resume.createdAt,
          parsedDate: new Date(resume.createdAt || 0),
          isValid: !isNaN(new Date(resume.createdAt || 0).getTime())
        });
      });
      
      // Sort resumes by date (most recent first)
      const sortedResumes = allResumes.sort((a, b) => {
        console.log('Sorting dates:', { 
          a: a.createdAt, 
          b: b.createdAt,
          aDate: new Date(a.createdAt || 0),
          bDate: new Date(b.createdAt || 0)
        });
        
        const dateA = new Date(a.createdAt || 0);
        const dateB = new Date(b.createdAt || 0);
        
        // Handle invalid dates
        if (isNaN(dateA.getTime()) && isNaN(dateB.getTime())) return 0;
        if (isNaN(dateA.getTime())) return 1; // Put invalid dates at end
        if (isNaN(dateB.getTime())) return -1; // Put invalid dates at end
        
        return dateB.getTime() - dateA.getTime(); // Most recent first
      });
      
      setOptimizedList(sortedResumes);
      setFilteredResumes(sortedResumes); // Initialize filtered list
      
    } catch (error) {
      console.error('Error fetching all optimized resumes:', error);
    } finally {
      setFetchingResumes(false);
    }
  };

  // Function to filter resumes based on search term
  const filterResumes = (searchTerm: string) => {
    if (!searchTerm.trim()) {
      setFilteredResumes(optimizedList);
      return;
    }

    const filtered = optimizedList.filter(resume => {
      const searchLower = searchTerm.toLowerCase();
      return (
        resume.jobRole?.toLowerCase().includes(searchLower) ||
        resume.companyName?.toLowerCase().includes(searchLower) ||
        resume.name?.toLowerCase().includes(searchLower) ||
        resume.title?.toLowerCase().includes(searchLower)
      );
    });

    setFilteredResumes(filtered);
  };

  // Effect to filter resumes when search term changes
  useEffect(() => {
    filterResumes(searchTerm);
    setOptimizedPage(1); // reset to first page on new search / list change
  }, [searchTerm, optimizedList]);

  useEffect(() => {
    if (role !== "operations" && activeTab === "portfolio") {
      setActiveTab(null);
    }
  }, [role, activeTab]);

  // Operators navigate with the top bar, which has no Documents sub-menu, so
  // this page has to supply its own category rail or the categories become
  // unreachable. Clients get the same list as sidebar sub-items instead, so
  // showing it here too would duplicate it.
  const showCategoryRail = isOpsRole(role);

  const documentTabs = useMemo(() => {
    const core: { id: DocumentTabId; label: string }[] = [
      { id: "base", label: "Base Resume" },
      { id: "optimized", label: "Optimized Resumes" },
      { id: "cover", label: "Cover Letters" },
      { id: "transcript", label: "Transcripts" },
    ];
    if (role === "operations") {
      core.push({ id: "portfolio", label: "Portfolio" });
    }
    return core;
  }, [role]);

  // Function to fetch resume data from a job
  const fetchResumeDataFromJob = async (jobId: string) => {
    setResumeLoading(true);
    try {
      console.log('Fetching resume data for job ID:', jobId);
      const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/getOptimizedResume/${jobId}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });

      console.log('Fetch resume response status:', response.status);

      if (response.ok) {
        const data = await response.json();
        console.log('Resume data received:', data);
        if (data.success && data.resumeData) {
          setResumeData(data);
          setPreviewMode(true);
        } else {
          console.error('Resume data not found in response');
        }
      } else {
        console.error('Failed to fetch resume data, status:', response.status);
        const errorText = await response.text();
        console.error('Error response:', errorText);
      }
    } catch (error) {
      console.error('Error fetching resume data:', error);
    } finally {
      setResumeLoading(false);
    }
  };

  // Load the structured "attached" base resume once (per user). Decides whether
  // to show the "Base Resume" row that opens the structured preview.
  useEffect(() => {
    const email = context?.userDetails?.email;
    if (!email) {
      setBaseResumeData(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const response = await fetch(`${import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000'}/get-base-resume-data`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${localStorage.getItem('token')}`,
          },
          body: JSON.stringify({ email }),
        });
        if (!response.ok) {
          if (!cancelled) setBaseResumeData(null);
          return;
        }
        const data = await response.json();
        if (!cancelled) setBaseResumeData(data?.success && data?.resumeData ? data : null);
      } catch (err) {
        console.error('load base resume data error:', err);
        if (!cancelled) setBaseResumeData(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [context?.userDetails?.email]);

  // Default preview per tab (only when in preview mode AND no preview selected yet)
  useEffect(() => {
    if (!previewMode) return;
    if (activePreviewUrl) return; // don't override a user-selected preview
    setIframeError(null);

    let defaultUrl: string | null = null;
    let defaultEntry: any = null;
    let defaultCategory: "Resume" | "Cover Letter" | "Base" | "Transcript" = "Resume";
    if (activeTab === "base") {
      const last = Array.isArray(baseResume) && baseResume.length > 0 ? baseResume[baseResume.length - 1] : null;
      defaultUrl = (last?.link || last?.url) ?? null;
      defaultEntry = last;
      defaultCategory = "Base";
    }
    else if (activeTab === "optimized") { defaultEntry = optimizedList[0]; defaultUrl = optimizedList[0]?.url || null; defaultCategory = "Resume"; }
    else if (activeTab === "cover") { defaultEntry = coverList[0]; defaultUrl = coverList[0]?.url || null; defaultCategory = "Cover Letter"; }
    else if (activeTab === "transcript") { defaultEntry = transcriptList[0]; defaultUrl = transcriptList[0]?.url || null; defaultCategory = "Transcript"; }

    if (defaultUrl) {
      setActivePreviewUrl(toRawPdfUrl(defaultUrl));
      setActivePreviewName(dlName(defaultEntry || {}, defaultCategory));
    }
  }, [
    activeTab,
    baseResume,
    optimizedList,
    coverList,
    previewMode,
    activePreviewUrl,
  ]);

  // ---- handlers ----
  const handleFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    type: "base" | "optimized" | "coverLetter" | "transcript"
  ) => {
    const files = Array.from(e.target.files || []);
    e.currentTarget.value = ""; // allow reselecting same file
    if (files.length === 0) return;

    if (type !== "base" && !baseResume) {
      alert("Please upload Base Resume first.");
      return;
    }


    for (const file of files) {
      if (type === "base" || type === "coverLetter" || type === "optimized" || type === "transcript") {
        const name = prompt("Enter a name for this file:");
        if (!name) return;
        // setSelectedFile(file);
        // setFileNamePrompt(name);
        // setPendingUploadType(type);

        if (type === "base") {
          await uploadBaseResume(file, name);
          setPreviewMode(false);
        } else if (type === "coverLetter") {
          await uploadCoverLetter(file, name);
        } else if (type === "optimized") {
          await uploadOptimizedResume(file, name);
        }
        else if (type === "transcript") {
          await uploadTranscript(file, name);
        }

        return;
      }

    };
  }

  const uploadBaseResume = async (file: File, name: string) => {
    const uploadedURL = await uploadToCloudinary(file);
    const parsed = readAuth();
    if (!parsed) return;

    const newEntry = {
      name,
      createdAt: new Date().toISOString(),
      link: uploadedURL,
    };

    const payload = {
      token: parsed.token,
      userDetails: parsed.userDetails,
      resumeLink: newEntry,
    };

    const backendData = await persistToBackend(payload);
    const serverUser = backendData.userDetails || parsed.userDetails;

    writeAuth(serverUser, parsed.token);
    setBaseResume(serverUser.resumeLink);
  };


  const uploadOptimizedResume = async (file: File, name: string) => {
    try {
      setIsUploading(true);

      // 1. Upload to Cloudinary
      const uploadedURL = await uploadToCloudinary(file);

      // 2. Read auth
      const parsed = readAuth();
      if (!parsed) return;

      // 3. Build new entry (only name + url + createdAt)
      const newEntry: Entry = {
        name,
        url: uploadedURL,
        createdAt: new Date().toISOString(),
        jobRole: "",      // left blank since you’re not collecting metadata
        companyName: "",
        jobLink: "",
      };

      // 4. Prepare payload
      const payload = {
        token: parsed.token,
        userDetails: {
          ...parsed.userDetails,
          email: parsed.userDetails?.email, // ✅ ensure email present
        },
        optimizedResumeEntry: newEntry,
      };

      console.log("Payload for optimized resume upload:", payload);

      // 5. Save to backend
      const backendData = await persistToBackend(payload);
      const serverUser = backendData.userDetails || parsed.userDetails;

      // 6. Persist & hydrate
      writeAuth(serverUser, parsed.token);
      setOptimizedList(Array.isArray(serverUser.optimizedResumes) ? serverUser.optimizedResumes : []);

      // 7. Update preview
      setPreviewMode(true);
      setActivePreviewUrl(toRawPdfUrl(uploadedURL));
      setActivePreviewName(dlName({ name }, "Resume"));
      setIframeError(null);

      alert("✅ Optimized resume uploaded successfully!");
    } catch (err) {
      console.error("Upload optimized resume failed:", err);
      alert("❌ Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };



  const uploadCoverLetter = async (file: File, name: string) => {
    try {
      setIsUploading(true);

      // 1. Upload to Cloudinary
      const uploadedURL = await uploadToCloudinary(file);

      // 2. Read auth
      const parsed = readAuth();
      if (!parsed) return;

      // 3. Build new entry
      const newEntry: Entry = {
        name,
        url: uploadedURL,
        createdAt: new Date().toISOString(),
        jobRole: "",
        companyName: "",
        jobLink: "",
      };

      // 4. Prepare payload for backend
      const payload = {
        token: parsed.token,
        userDetails: {
          ...parsed.userDetails,
          email: parsed.userDetails?.email, // ✅ ensure email is always sent
        },
        coverLetterEntry: newEntry,
      };

      console.log("Payload for cover letter upload:", payload);

      // 5. Save to backend
      const backendData = await persistToBackend(payload);
      const serverUser = backendData.userDetails || parsed.userDetails;

      // 6. Persist & hydrate
      writeAuth(serverUser, parsed.token);
      setCoverList(Array.isArray(serverUser.coverLetters) ? serverUser.coverLetters : []);

      // 7. Update preview
      setPreviewMode(true);
      setActivePreviewUrl(toRawPdfUrl(uploadedURL));
      setActivePreviewName(dlName({ name }, "Cover Letter"));
      setIframeError(null);

      alert("✅ Cover letter uploaded successfully!");
    } catch (err) {
      console.error("Upload cover letter failed:", err);
      alert("❌ Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const uploadTranscript = async (file: File, name: string) => {
    try {
      setIsUploading(true);
      const uploadedURL = await uploadToCloudinary(file);
      const parsed = readAuth();
      if (!parsed) return;

      const newEntry: Entry = {
        name,
        url: uploadedURL,
        createdAt: new Date().toISOString(),
        jobRole: "",
        companyName: "",
        jobLink: "",
      };

      const payload = {
        token: parsed.token,
        userDetails: {
          ...parsed.userDetails,
          email: parsed.userDetails?.email,
        },
        transcriptEntry: newEntry,
      };

      const backendData = await persistToBackend(payload);
      const serverUser = backendData.userDetails || parsed.userDetails;

      writeAuth(serverUser, parsed.token);
      setTranscriptList(Array.isArray(serverUser.transcript) ? serverUser.transcript : []);

      setPreviewMode(true);
      setActivePreviewUrl(toRawPdfUrl(uploadedURL));
      setActivePreviewName(dlName({ name }, "Transcript"));
      setIframeError(null);

      alert("✅ Transcript uploaded successfully!");
    } catch (err) {
      console.error("Upload transcript failed:", err);
      alert("❌ Upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const addPortfolioLink = async () => {
    const name = newPortfolioName.trim();
    const urlRaw = newPortfolioUrl.trim();
    if (!name || !urlRaw) {
      alert("Please enter both a display name and a URL.");
      return;
    }
    if (role !== "operations") return;
    setIsUploading(true);
    try {
      const parsed = readAuth();
      if (!parsed) return;
      const payload = {
        token: parsed.token,
        userDetails: {
          ...parsed.userDetails,
          email: parsed.userDetails?.email,
        },
        portfolioLinkEntry: { name, url: urlRaw },
      };
      const backendData = await persistToBackend(payload);
      const serverUser = backendData.userDetails || parsed.userDetails;
      writeAuth(serverUser, parsed.token);
      setPortfolioList(
        Array.isArray(serverUser.portfolioLinks) ? serverUser.portfolioLinks : []
      );
      setNewPortfolioName("");
      setNewPortfolioUrl("");
    } catch (err) {
      console.error("Portfolio add failed:", err);
      alert("Failed to save portfolio link.");
    } finally {
      setIsUploading(false);
    }
  };

  // const handleDelete = async (item: Entry, category: "base" | "optimized" | "cover") => {
  //   const DELETE_PASSCODE = import.meta.env.VITE_EDIT_PASSCODE; // simple hardcoded passcode for demo
  //   const input = prompt("Enter passcode to delete:");
  //   if (!input || input !== DELETE_PASSCODE) {
  //     alert("❌ Wrong passcode. Deletion cancelled.");
  //     return;
  //   }

  //   const parsed = readAuth();
  //   if (!parsed) return;

  //   try {
  //     const payload: any = {
  //       token: parsed.token,
  //       userDetails: parsed.userDetails,
  //     };

  //     if (category === "base") {
  //       payload.deleteBaseResume = item; // backend should know how to handle
  //     } else if (category === "optimized") {
  //       payload.deleteOptimizedResume = item;
  //     } else if (category === "cover") {
  //       payload.deleteCoverLetter = item;
  //     }
  //     else if (category === "transcript") {
  //       payload.deleteTranscript = item;
  //     }


  //     const backendData = await persistToBackend(payload);
  //     const serverUser = backendData.userDetails || parsed.userDetails;

  //     // Update local auth + state
  //     writeAuth(serverUser, parsed.token);
  //     setBaseResume(serverUser.resumeLink || []);
  //     setOptimizedList(Array.isArray(serverUser.optimizedResumes) ? serverUser.optimizedResumes : []);
  //     setCoverList(Array.isArray(serverUser.coverLetters) ? serverUser.coverLetters : []);
  //     setTranscriptList(Array.isArray(serverUser.transcripts) ? serverUser.transcripts : []);

  //     alert("✅ Document deleted successfully!");
  //   } catch (err) {
  //     console.error(err);
  //     alert("❌ Failed to delete document.");
  //   }
  // };


  // // Save with or without metadata
  // const handleMetadataSubmit = async (e?: React.FormEvent<HTMLFormElement>, skip = false) => {
  //   if (e) e.preventDefault();
  //   if (!selectedFile || !pendingUploadType) return;
  //   if (isUploading) return;

  //   setIsUploading(true);
  //   try {
  //     const uploadedURL = await uploadToCloudinary(selectedFile);
  //     const parsed = readAuth();
  //     if (!parsed) return;

  //     const entry: Entry = skip
  //       ? { jobRole: "", companyName: "", jobLink: "", url: uploadedURL, createdAt: new Date().toISOString() }
  //       : { ...metadata, url: uploadedURL, createdAt: new Date().toISOString() };

  //     const payload: any = {
  //       token: parsed.token,
  //       userDetails: parsed.userDetails,
  //       resumeLink: baseResume,
  //     };

  //     if (pendingUploadType === "optimized") {
  //       payload.optimizedResumeEntry = entry;
  //     } else {
  //       payload.coverLetterEntry = entry;
  //     }

  //     const backendData = await persistToBackend(payload);
  //     const serverUser = backendData.userDetails || parsed.userDetails;

  //     // Persist and hydrate from server (merge style)
  //     writeAuth(serverUser, parsed.token);

  //     setBaseResume(serverUser.resumeLink || baseResume);
  //     setOptimizedList(Array.isArray(serverUser.optimizedResumes) ? serverUser.optimizedResumes : []);
  //     setCoverList(Array.isArray(serverUser.coverLetters) ? serverUser.coverLetters : []);

  //     // Immediately preview the doc we just uploaded
  //     setPreviewMode(true);
  //     setActivePreviewUrl(toRawPdfUrl(uploadedURL));
  //     setIframeError(null);

  //     alert(`✅ ${pendingUploadType === "optimized" ? "Optimized resume" : "Cover letter"} uploaded successfully!`);

  //     // reset modal state
  //     setMetadata({ jobRole: "", companyName: "", jobLink: "" });
  //     setShowMetaModal(null);
  //     setPendingUploadType(null);
  //     setSelectedFile(null);
  //   } catch (err) {
  //     console.error(err);
  //     alert("Upload failed.");
  //   } finally {
  //     setIsUploading(false);
  //   }
  // };

  // ---- Reusable Table (list view when View All Docs) ----
  //     const DocsTable = ({
  //         items,
  //         category,
  //         onPick,
  //     }: {
  //         items: Entry[];
  //         category: "Resume" | "Cover Letter" | "Base" | "Transcript";
  //         onPick: (item: Entry) => void;
  //     }) => (
  //       <div className="border rounded-lg overflow-hidden">
  //         <div className="grid grid-cols-10 bg-gray-100 text-sm font-bold px-4 py-3 ">
  //           <div className="col-span-6">Title</div>
  //           {/* <div className="col-span-6">Created On</div> */}
  //           <div className="col-span-2">Category</div>
  // {(activeTab !== "base" && activeTab !== "cover") && (
  //   <div className="col-span-1">Job links</div>
  // )}
  //           <div className="col-span-1 text-right">Quick actions</div>
  //         </div>

  //         {items.length === 0 ? (
  //           <div className="px-4 py-6 text-sm text-gray-500">No documents yet.</div>
  //         ) : (
  //           <ul className="divide-y flex flex-col flex-col-reverse">
  //             {items.map((it, i) => (
  //               <li
  //                 key={i}
  //                 className="grid grid-cols-10 items-center px-4 py-4 hover:bg-gray-50 cursor-pointer"
  //                 onClick={() => onPick(it)}
  //                 title="Click to preview"
  //               >
  //                 <div className="col-span-6 min-w-0">
  //   <p className="truncate">
  //     {category === "Base"|| category == "Cover Letter" || category == "Transcript"
  //       ? (`${it.name} ` || "Unnamed Resume")   // ✅ show stored name
  //       : `${it.jobRole || "—"} At ${it.companyName || "—"}`}
  //   </p>
  // </div>
  //                 <div className="col-span-2">{it.createdAt.slice(0,10)}</div>

  //                 <div className="col-span-2">{category} {category=="Base"? "Resume": ""}</div>
  //                 <div className="col-span-1">
  //                   {it.jobLink ? (
  //                     <a
  //                       href={it.jobLink.startsWith('http') ? it.jobLink : `https://${it.jobLink}`}
  //                       target="_blank"
  //                       rel="noopener noreferrer"
  //                       className="text-blue-600 hover:underline"
  //                     >
  //                       Click Here
  //                     </a>
  //                   ) : (
  //                     ''
  //                   )}
  //                 </div>
  //                 <div className="col-span-1 flex justify-end">
  //                   <a
  //                     href={toRawPdfUrl(it?.url) || it.link}
  //                     target="_blank"
  //                     rel="noreferrer"
  //                     className="text-gray-700 hover:text-blue-600 p-2"
  //                     onClick={(e) => e.stopPropagation()}
  //                     title="Download"
  //                   >
  //                     <DownloadIcon className="text-gray-700 hover:text-blue-600 m-2 "  />
  //                   </a>

  //                   {/* <button
  //   onClick={(e) => {
  //     e.stopPropagation(); // prevent triggering preview
  //     handleDelete(it, category === "Base" ? "base" : category === "Resume" ? "optimized" : "cover");
  //   }}
  //   className="text-gray-600-600 hover:text-red-600 m-2 "
  //   title="Delete"
  // >
  //   <Trash2 className="size-5" />
  // </button> */}
  //                 </div>
  //               </li>
  //             ))}
  //           </ul>
  //         )}
  //       </div>
  //     );
 const fmtUploaded = (createdAt?: string | Date) => {
  if (!createdAt) return null;
  try {
    const date = new Date(createdAt);
    if (isNaN(date.getTime())) return String(createdAt);
    return date.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
  } catch {
    return String(createdAt);
  }
};

const DocsTable = ({
  items,
  category,
  onPick,
  groupActive = false,
}: {
  items: Entry[];
  category: "Resume" | "Cover Letter" | "Base" | "Transcript";
  onPick: (item: Entry) => void;
  groupActive?: boolean;
}) => {
  const RowIcon = category === "Cover Letter" ? Mail : FileText;

  // Direct download of a STORED file. Job-based entries are excluded because
  // they have no stored file at all — their url is a "#jobID" placeholder and the
  // PDF is generated on demand from resumeData, which is what the Select PDF
  // Scale modal in the preview does.
  //
  // The old rule also blocked `category === "Base" && role !== "operations"`,
  // so a client could see their own base resume but never download it. A client
  // downloading their own uploaded document needs no operator involvement.
  const canDownload = (it: Entry) => !it.isJobBased && !it.isAttached;

  const Row = ({ it, isActive }: { it: Entry; isActive?: boolean }) => {
    const title =
      category === "Base" || category === "Cover Letter" || category === "Transcript"
        ? it.name || "Unnamed"
        : `${it.jobRole || "—"} at ${it.companyName || "—"}`;
    const uploaded = fmtUploaded(it.createdAt);

    return (
      <div
        className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 px-4 py-3 ${
          isActive
            ? "border border-orange-300 bg-orange-50"
            : "border-b border-gray-100 last:border-b-0 hover:bg-gray-50"
        }`}
      >
        <button
          type="button"
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          onClick={() => onPick(it)}
          title="Click to preview"
        >
          <div
            className={`flex h-10 w-10 flex-shrink-0 items-center justify-center ${
              isActive ? "border border-orange-200 bg-white text-orange-500" : "bg-gray-100 text-gray-400"
            }`}
          >
            <RowIcon className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-900">{title}</p>
            <p className="flex flex-wrap items-center gap-x-1 text-xs text-gray-500">
              <span className="truncate">{uploaded ? `Uploaded ${uploaded}` : "—"}</span>
              {it.jobLink && category === "Resume" && (
                <>
                  <span className="hidden sm:inline">•</span>
                  <a
                    href={it.jobLink.startsWith("http") ? it.jobLink : `https://${it.jobLink}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="whitespace-nowrap text-orange-600 hover:underline"
                    onClick={(e) => e.stopPropagation()}
                  >
                    Job link
                  </a>
                </>
              )}
            </p>
          </div>
        </button>

        <div className="flex flex-shrink-0 items-center gap-3 self-end sm:self-auto">
          {groupActive && !isActive && (
            <span className="px-2 py-1 text-xs font-medium text-orange-600 bg-orange-50 border border-orange-200">
              Set as Active
            </span>
          )}
          {canDownload(it) && (
            <a
              href={
                proxyAvailable === true
                  ? toDocProxyUrl(it.link || it.url || "", dlName(it, category), true)
                  : toRawPdfUrl(it.link || it.url || "", { download: true, fileName: dlName(it, category) }) || it.link || it.url
              }
              download={`${dlName(it, category)}.pdf`}
              target="_blank"
              rel="noreferrer"
              className="text-gray-400 hover:text-gray-700"
              title="Download"
            >
              <Download className="w-4 h-4" />
            </a>
          )}
          <button
            type="button"
            onClick={() => onPick(it)}
            className="text-gray-400 hover:text-gray-700"
            title="View"
          >
            <Eye className="w-4 h-4" />
          </button>
          <button type="button" className="cursor-not-allowed text-gray-300" title="Edit" disabled>
            <Pencil className="w-4 h-4" />
          </button>
          <button type="button" className="cursor-not-allowed text-gray-300" title="Delete" disabled>
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  };

  if (items.length === 0) {
    return (
      <div className="border border-gray-300 px-4 py-6 text-sm text-gray-500">
        No documents yet.
      </div>
    );
  }

  if (!groupActive) {
    return (
      <div className="border border-gray-300 overflow-hidden">
        {items.map((it, i) => (
          <Row key={i} it={it} />
        ))}
      </div>
    );
  }

  // Base Resume: the most recently uploaded version is the one actively used
  // for new tailored resumes; everything else is a previous version.
  const activeItem = items[items.length - 1];
  const previousItems = items.slice(0, -1).reverse();

  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
        Active — used for every new tailored resume
      </p>
      <Row it={activeItem} isActive />

      {previousItems.length > 0 && (
        <>
          <p className="mt-5 mb-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
            Previous versions
          </p>
          <div className="border border-gray-300 overflow-hidden">
            {previousItems.map((it, i) => (
              <Row key={i} it={it} />
            ))}
          </div>
        </>
      )}
    </div>
  );
};


  // ---- Reusable Preview Panel (iframe) ----
  const PreviewPanel = ({
    url,
    downloadName,
    onChange,
  }: {
    url: string;
    downloadName?: string;
    onChange: () => void;
  }) => {
    if (!url) return null;
    const name = downloadName || "document";
    // Preview + download go through our backend proxy so the PDF carries a
    // proper Content-Disposition filename — the browser PDF viewer's own
    // download button then saves it as the client name, not the Cloudinary id.
    // Only use the proxy once we've confirmed it's reachable; otherwise load
    // straight from Cloudinary so the preview always works.
    const useProxy = proxyAvailable === true;
    const previewSrc = useProxy ? toDocProxyUrl(url, name, false) : url;
    const src = `${previewSrc}#toolbar=1&navpanes=0&scrollbar=1`; // tweak viewer UI
    const downloadUrl = useProxy
      ? toDocProxyUrl(url, name, true)
      : toRawPdfUrl(url, { download: true, fileName: name });

    return (
      <div className="flex flex-col items-center">
        <div className="border border-gray-300 mb-4 w-full h-[70vh] md:h-[80vh] bg-gray-50">
          <iframe
            key={src} // force reload when URL changes
            title="pdf-preview"
            src={src}
            className="w-full h-full"
            onLoad={() => setIframeError(null)}
          />
        </div>

        {iframeError && (
          <div className="text-sm text-red-600 mb-2">
            Couldn’t preview this PDF here. You can still download
            it below.
          </div>
        )}

        <div className="flex gap-2">
          <a
            href={downloadUrl}
            download={`${name}.pdf`}
            target="_blank"
            rel="noreferrer"
            className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 font-medium transition-colors"
          >
            Download
          </a>
          <button
            onClick={onChange}
            className="border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 font-medium transition-colors"
          >
            View All Docs
          </button>
        </div>
      </div>
    );
  };

 return (
  <div className={showCategoryRail ? "max-w-6xl mx-auto p-4" : "min-h-screen bg-gray-50"}>
    {/* Header bar — clients only. The operator rail carries its own "Documents"
        heading, so showing both would title the page twice. */}
    {!showCategoryRail && (
      <div className={PAGE_HEADER_BAR}>
        <div className={PAGE_HEADER_INNER}>
          <h1 className="text-lg font-bold text-gray-900 leading-tight">
            <span className="text-orange-500">Documents</span>
          </h1>
          <p className="text-sm text-gray-500 mt-1">Manage your resumes, cover letters, and transcripts</p>
        </div>
      </div>
    )}

    <div className={showCategoryRail ? "flex flex-col md:grid md:grid-cols-12 gap-4" : PAGE_MAIN}>

      {/* Category rail — operators only; clients pick categories in the sidebar */}
      {showCategoryRail && (
        <aside className="md:col-span-3 bg-white rounded-lg shadow border top-20">
          <h2 className="px-4 py-3 font-semibold border-b">Documents</h2>
          <nav className="flex flex-wrap md:flex-col">
            {documentTabs.map((tab) => (
              <button
                key={tab.id}
                className={`px-4 py-3 text-left w-full hover:bg-gray-50 transition ${
                  activeTab === tab.id ? "bg-blue-50 text-blue-700 font-medium" : ""
                }`}
                onClick={() => {
                  setActiveTab(tab.id);
                  setPreviewMode(false);
                  setActivePreviewUrl(null);
                }}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </aside>
      )}

      {/* Main content */}
      <main
        className={
          showCategoryRail
            ? "md:col-span-9 bg-white rounded-lg shadow border p-4 md:p-6"
            : "bg-white border border-gray-300 p-3 sm:p-4 md:p-6"
        }
      >
        {/* Empty state when no tab is selected */}
        {!activeTab && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <svg className="w-16 h-16 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Select a Document Type</h3>
            <p className="text-gray-500">Choose a category from the sidebar to view or manage your documents.</p>
          </div>
        )}
        {/* Base Resume */}
        {activeTab === "base" && (
          <section>
            <div className="flex items-center justify-between flex-wrap mb-4 gap-2">
              <h3 className="text-lg font-semibold">Base Resume</h3>
              {baseResume && previewMode ? (
                <button
                  onClick={() => {
                    setPreviewMode(false);
                    // Drop the structured-preview payload so a re-open refetches.
                    setResumeData(null);
                    setActivePreviewUrl(null);
                  }}
                  className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-3 py-1.5 font-medium transition-colors"
                >
                  <ArrowLeftCircle className="w-4 h-4" /> View All Docs
                </button>
              ) : (
                <label className="inline-flex cursor-pointer items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 text-sm font-medium transition-colors">
                  <Upload className="w-4 h-4" />
                  Upload New Version
                  <input
                    type="file"
                    accept="application/pdf"
                    className="hidden"
                    onChange={(e) => handleFileUpload(e, "base")}
                    disabled={isUploading}
                  />
                </label>
              )}
            </div>

            {baseResume && previewMode ? (
              resumeLoading ? (
                <div className="flex items-center justify-center py-12 text-sm text-gray-500">
                  Loading base resume preview…
                </div>
              ) : resumeData && resumeData.resumeData ? (
                // Structured preview — same components used for optimized resumes.
                // version 2 = medical template, otherwise normal.
                //
                // showPrintButtons is TRUE for everyone, clients included. The one
                // live control it reveals is "Download Resume", which opens the
                // Select PDF Scale modal — the same scale-and-confirm flow
                // operators use, so a client cannot download a 3-page resume by
                // accident. It was gated to operators, which left clients able to
                // view their own resume but not take it away.
                <div className="resume-preview-container">
                  {(resumeData.version === 2 || resumeData.version === 3) ? (
                    <ResumePreviewMedical requiredPages={resumeData.version === 3 ? 3 : 2}
                      data={resumeData.resumeData}
                      showLeadership={resumeData.showLeadership}
                      showSkills={resumeData.showSkills !== false}
                      showProjects={resumeData.showProjects}
                      showSummary={resumeData.showSummary}
                      showPublications={resumeData.showPublications}
                      showPrintButtons={true}
                      sectionOrder={resumeData.sectionOrder}
                    />
                  ) : (
                    <ResumePreview
                      data={resumeData.resumeData}
                      showLeadership={resumeData.showLeadership}
                      showSkills={resumeData.showSkills !== false}
                      showProjects={resumeData.showProjects}
                      showSummary={resumeData.showSummary}
                      showPublications={resumeData.showPublications}
                      showChanges={false}
                      changedFields={new Set()}
                      showPrintButtons={true}
                      sectionOrder={resumeData.sectionOrder}
                    />
                  )}
                </div>
              ) : (
                // Fallback: no parsed JSON for this user → render raw PDF.
                <PreviewPanel
                  url={toRawPdfUrl(activePreviewUrl || '') || ''}
                  downloadName={activePreviewName}
                  onChange={() => setPreviewMode(true)}
                />
              )
            ) : (
              <>
                <DocsTable
                  items={[
                    // Attached/parsed resume → structured preview (like optimized).
                    ...(baseResumeData
                      ? [{ name: "Base Resume", isAttached: true } as Entry]
                      : []),
                    ...(Array.isArray(baseResume) ? baseResume : baseResume ? [baseResume] : []),
                  ]}
                  category="Base"
                  groupActive
                  onPick={async (it) => {
                    if (it.isAttached) {
                      // Structured preview from already-loaded attached resume.
                      setResumeData(baseResumeData);
                      setActivePreviewUrl(null);
                      setActivePreviewName(dlName(it, "Base"));
                      setPreviewMode(true);
                      return;
                    }
                    // Uploaded PDF row → raw PDF iframe.
                    setResumeData(null);
                    setActivePreviewUrl(toRawPdfUrl(it.link || it.url)!);
                    setActivePreviewName(dlName(it, "Base"));
                    setPreviewMode(true);
                  }}
                />
              </>
            )}
          </section>
        )}

        {/* Optimized / Cover / Transcript (reused layout) */}
        {["optimized", "cover", "transcript"].map(
          (tab) =>
            activeTab === tab && (
              <section key={tab}>
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
                  <h3 className="text-lg font-semibold capitalize">
                    {tab === "optimized"
                      ? "Optimized Resumes"
                      : tab === "cover"
                      ? "Cover Letters"
                      : "Transcripts"}
                  </h3>

                  {previewMode ? (
                    <button
                      onClick={() => setPreviewMode(false)}
                      className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 font-medium transition-colors"
                    >
                      <ArrowLeftCircle className="w-4 h-4" /> View All Docs
                    </button>
                  ) : (
                    <div className="flex w-full flex-col gap-3 sm:w-auto">
                      {/* Top Row: Action Buttons */}
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                        {tab === "optimized" && (
                          <button
                            onClick={fetchAllOptimizedResumes}
                            className="flex w-full items-center justify-center gap-2 bg-green-600 px-4 py-2 text-white font-medium transition-colors hover:bg-green-700 sm:w-auto"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Refresh
                          </button>
                        )}
                        {/* <button
                          onClick={() => {
                            const sorted = [...optimizedList].sort((a, b) => {
                              const dateA = new Date(a.createdAt || 0);
                              const dateB = new Date(b.createdAt || 0);
                              if (isNaN(dateA.getTime()) && isNaN(dateB.getTime())) return 0;
                              if (isNaN(dateA.getTime())) return 1;
                              if (isNaN(dateB.getTime())) return -1;
                              return dateB.getTime() - dateA.getTime();
                            });
                            setOptimizedList(sorted);
                            setFilteredResumes(sorted);
                          }}
                          className="flex items-center gap-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors shadow-sm"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 4h13M3 8h9m-9 4h6m4 0l4-4m0 0l4 4m-4-4v12" />
                          </svg>
                          Sort by Date
                        </button> */}
                        <label className="inline-flex w-full cursor-pointer items-center justify-center gap-2 bg-orange-500 px-4 py-2 text-white font-medium transition-colors hover:bg-orange-600 sm:w-auto">
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
                          </svg>
                          <span className="text-sm font-medium">Upload New</span>
                          <input
                            type="file"
                            accept="application/pdf"
                            multiple={tab === "optimized"}
                            className="hidden"
                            onChange={(e) =>
                              handleFileUpload(
                                e,
                                tab === "optimized"
                                  ? "optimized"
                                  : tab === "cover"
                                  ? "coverLetter"
                                  : "transcript"
                              )
                            }
                          />
                        </label>
                      </div>

                      {/* Bottom Row: Search Bar (only for optimized tab) */}
                      {tab === "optimized" && (
                        <div className="flex w-full items-center gap-2 sm:max-w-md">
                          <div className="relative flex-1">
                            <svg className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                            </svg>
                            <input
                              type="text"
                              placeholder="Search by role or company..."
                              value={searchTerm}
                              onChange={(e) => setSearchTerm(e.target.value)}
                              className="w-full pl-10 pr-10 py-2 border border-gray-300 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                            />
                            {searchTerm && (
                              <button
                                onClick={() => setSearchTerm('')}
                                className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                                title="Clear search"
                              >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                                </svg>
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {(() => {
                  // Get the list based on the active tab
                  let list =
                    tab === "optimized"
                      ? filteredResumes
                      : tab === "cover"
                      ? coverList
                      : transcriptList;

                  // ALWAYS sort optimized resumes by date (newest first) at display time
                  if (tab === "optimized") {
                    list = [...list].sort((a, b) => {
                      const dateA = new Date(a.createdAt || 0);
                      const dateB = new Date(b.createdAt || 0);
                      
                      // Handle invalid dates
                      if (isNaN(dateA.getTime()) && isNaN(dateB.getTime())) return 0;
                      if (isNaN(dateA.getTime())) return 1; // Invalid dates go to end
                      if (isNaN(dateB.getTime())) return -1; // Invalid dates go to end
                      
                      // NEWEST FIRST: dateB - dateA (larger timestamp = more recent = comes first)
                      return dateB.getTime() - dateA.getTime();
                    });
                  }

                  // Paginate the already-sorted optimized list (display only;
                  // sort order untouched so latest stays on top).
                  const totalPages = Math.max(1, Math.ceil(list.length / OPTIMIZED_PAGE_SIZE));
                  const safePage = Math.min(Math.max(1, optimizedPage), totalPages);
                  const pagedList =
                    tab === "optimized"
                      ? list.slice((safePage - 1) * OPTIMIZED_PAGE_SIZE, safePage * OPTIMIZED_PAGE_SIZE)
                      : list;

                  if (tab === "optimized") {
                    return fetchingResumes ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="text-sm text-gray-500">Loading optimized resumes...</div>
                      </div>
                    ) : list.length === 0 ? (
                      <div className="text-center py-8">
                        {searchTerm ? (
                          <p className="text-sm text-gray-500">
                            No resumes found matching "{searchTerm}". 
                            <button
                              onClick={() => setSearchTerm('')}
                              className="text-orange-600 hover:underline ml-1"
                            >
                              Clear search
                            </button>
                          </p>
                        ) : (
                          <p className="text-sm text-gray-500">No optimized resumes yet.</p>
                        )}
                      </div>
                    ) : previewMode && resumeData && !resumeLoading ? (
                      <div className="resume-preview-container">
                        {resumeData.version === 0 && (
                          <ResumePreview
                            data={resumeData.resumeData}
                            showLeadership={resumeData.showLeadership}
                            showSkills={resumeData.showSkills !== false}
                            showProjects={resumeData.showProjects}
                            showSummary={resumeData.showSummary}
                            showPublications={resumeData.showPublications}
                            showChanges={false}
                            changedFields={new Set()}
                            showPrintButtons={true}
                            sectionOrder={resumeData.sectionOrder}
                          />
                        )}
                        {resumeData.version === 1 && (
                          <ResumePreview
                            data={resumeData.resumeData}
                            showLeadership={resumeData.showLeadership}
                            showSkills={resumeData.showSkills !== false}
                            showProjects={resumeData.showProjects}
                            showSummary={resumeData.showSummary}
                            showChanges={false}
                            changedFields={new Set()}
                            showPrintButtons={true}
                            sectionOrder={resumeData.sectionOrder}
                          />
                        )}
                        {(resumeData.version === 2 || resumeData.version === 3) && (
                          <ResumePreviewMedical requiredPages={resumeData.version === 3 ? 3 : 2}
                            data={resumeData.resumeData}
                            showLeadership={resumeData.showLeadership}
                            showSkills={resumeData.showSkills !== false}
                            showProjects={resumeData.showProjects}
                            showSummary={resumeData.showSummary}
                            showPublications={resumeData.showPublications}
                            showPrintButtons={true}
                            sectionOrder={resumeData.sectionOrder}
                          />
                        )}
                        <div className="mt-4">
                          <button
                            onClick={() => {
                              setPreviewMode(false);
                              setResumeData(null);
                            }}
                            className="border border-gray-300 bg-white hover:bg-gray-50 text-gray-700 px-4 py-2 font-medium transition-colors"
                          >
                            View All Docs
                          </button>
                        </div>
                      </div>
                    ) : previewMode && activePreviewUrl ? (
                      <PreviewPanel
                        url={toRawPdfUrl(activePreviewUrl) as string}
                        downloadName={activePreviewName}
                        onChange={() => setPreviewMode(false)}
                      />
                    ) : resumeLoading ? (
                      <div className="flex items-center justify-center py-8">
                        <div className="text-sm text-gray-500">Loading resume...</div>
                      </div>
                    ) : (
                      <div>
                        {searchTerm && (
                          <div className="mb-4 p-3 bg-orange-50 border border-orange-200">
                            <p className="text-sm text-orange-700">
                              Showing {list.length} of {optimizedList.length} resumes matching "{searchTerm}"
                            </p>
                          </div>
                        )}
                        <DocsTable
                          items={pagedList}
                          category="Resume"
                          onPick={(it) => {
                          // For job-specific optimized resumes, show resume data directly
                          if (it.isJobBased && it.resumeData) {
                            // We already have the resume data, show it directly
                            setResumeData({
                              resumeData: it.resumeData,
                              version: it.version,
                              showSummary: it.showSummary,
                              showProjects: it.showProjects,
                              showLeadership: it.showLeadership,
                              showSkills: it.showSkills,
                              showPublications: it.showPublications,
                              sectionOrder: it.sectionOrder
                            });
                            setPreviewMode(true);
                          } else if (it.isJobBased && (it.jobID || it.jobId) && it.hasResume) {
                            // Fetch resume data from job if not already available
                            fetchResumeDataFromJob(it.jobID || it.jobId || '');
                          } else {
                            // Fallback to preview for legacy resumes (Cloudinary links)
                            setActivePreviewUrl(toRawPdfUrl(it.url || it.link || '')!);
                            setActivePreviewName(dlName(it, "Resume"));
                            setPreviewMode(true);
                            setIframeError(null);
                          }
                        }}
                        />

                        {totalPages > 1 && (
                          <div className="flex items-center justify-between mt-4 flex-wrap gap-2">
                            <p className="text-sm text-gray-500">
                              Page {safePage} of {totalPages} • {list.length} resumes
                            </p>
                            <div className="flex items-center gap-1">
                              <button
                                onClick={() => setOptimizedPage((p) => Math.max(1, p - 1))}
                                disabled={safePage <= 1}
                                className="px-3 py-1.5 text-sm border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                Prev
                              </button>
                              {Array.from({ length: totalPages }, (_, i) => i + 1)
                                .filter(
                                  (p) =>
                                    p === 1 ||
                                    p === totalPages ||
                                    Math.abs(p - safePage) <= 1
                                )
                                .map((p, idx, arr) => (
                                  <React.Fragment key={p}>
                                    {idx > 0 && p - arr[idx - 1] > 1 && (
                                      <span className="px-1 text-gray-400">…</span>
                                    )}
                                    <button
                                      onClick={() => setOptimizedPage(p)}
                                      className={`px-3 py-1.5 text-sm border ${
                                        p === safePage
                                          ? "bg-orange-500 text-white border-orange-500"
                                          : "border-gray-300 hover:bg-gray-50"
                                      }`}
                                    >
                                      {p}
                                    </button>
                                  </React.Fragment>
                                ))}
                              <button
                                onClick={() => setOptimizedPage((p) => Math.min(totalPages, p + 1))}
                                disabled={safePage >= totalPages}
                                className="px-3 py-1.5 text-sm border border-gray-300 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                Next
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  } else {
                    return list.length === 0 ? (
                      <p className="text-sm text-gray-500">No documents yet.</p>
                    ) : previewMode && activePreviewUrl ? (
                      <PreviewPanel
                        url={toRawPdfUrl(activePreviewUrl) || ''}
                        downloadName={activePreviewName}
                        onChange={() => setPreviewMode(false)}
                      />
                    ) : (
                      <DocsTable
                        items={list}
                        category={
                          tab === "cover"
                            ? "Cover Letter"
                            : "Transcript"
                        }
                        onPick={(it) => {
                          setActivePreviewUrl(toRawPdfUrl(it.url)!);
                          setActivePreviewName(
                            dlName(it, tab === "cover" ? "Cover Letter" : "Transcript")
                          );
                          setPreviewMode(true);
                        }}
                      />
                    );
                  }
                })()}
              </section>
            )
        )}

        {activeTab === "portfolio" && role === "operations" && (
          <section>
            <div className="flex items-center justify-between flex-wrap mb-4 gap-2">
              <h3 className="text-lg font-semibold">Portfolio</h3>
              <p className="text-sm text-gray-500">
                Named links for this client (operations only).
              </p>
            </div>

            <div className="border border-gray-300 overflow-hidden mb-6">
              <div className="grid grid-cols-12 bg-gray-100 text-sm font-semibold px-4 py-3 gap-2">
                <div className="col-span-4">Name</div>
                <div className="col-span-5">URL</div>
                <div className="col-span-3 text-right">Open</div>
              </div>
              {portfolioList.length === 0 ? (
                <div className="px-4 py-8 text-sm text-gray-500 text-center">
                  No portfolio links yet. Add one below.
                </div>
              ) : (
                <ul className="divide-y">
                  {portfolioList.map((item, idx) => {
                    const href = item.url.match(/^https?:\/\//i)
                      ? item.url
                      : `https://${item.url}`;
                    return (
                      <li
                        key={`${item.url}-${idx}`}
                        className="px-4 py-3 grid grid-cols-12 gap-2 items-center"
                      >
                        <div className="col-span-4 font-medium text-sm truncate">
                          {item.name}
                        </div>
                        <div className="col-span-5 min-w-0">
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm text-orange-600 hover:underline break-all"
                          >
                            {item.url}
                          </a>
                        </div>
                        <div className="col-span-3 flex justify-end">
                          <a
                            href={href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-2 text-gray-600 hover:text-orange-600"
                            title="Open in new tab"
                          >
                            <ExternalLink className="w-4 h-4" />
                          </a>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="border border-gray-200 p-4 bg-gray-50">
              <h4 className="text-sm font-semibold text-gray-800 mb-3">
                Add link
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    Display name
                  </label>
                  <input
                    type="text"
                    value={newPortfolioName}
                    onChange={(e) => setNewPortfolioName(e.target.value)}
                    placeholder="e.g. GitHub, Case study"
                    className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1">
                    URL
                  </label>
                  <input
                    type="url"
                    value={newPortfolioUrl}
                    onChange={(e) => setNewPortfolioUrl(e.target.value)}
                    placeholder="https://example.com"
                    className="w-full border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={addPortfolioLink}
                disabled={isUploading}
                className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50"
              >
                {isUploading ? "Saving…" : "Add portfolio link"}
              </button>
            </div>
          </section>
        )}
      </main>
    </div>

      {/* {/* Metadata modal */}
      {/* {showMetaModal && ( */}
      {/* <div
                  className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50"
                  role="dialog"
                  aria-modal="true"
              > */}
      {/* <div className="w-full max-w-md bg-white rounded-lg shadow-lg p-4"> */}
      {/* <div className="flex items-center justify-between mb-2"> */}
      {/* <h2 className="text-lg font-semibold"> */}
      {/* {showMetaModal === "optimized"
                                  ? "Optimized Resume Details"
                                  : "Cover Letter Details"} */}
      {/* </h2> */}
      {/* <button
                              type="button"
                              className="text-gray-500 hover:text-gray-800"
                              // onClick={() => {
                              //     if (!isUploading) {
                              //         // setShowMetaModal(null);
                              //         setPendingUploadType(null);
                              //         setSelectedFile(null);
                              //         setMetadata({
                              //             jobRole: "",
                              //             companyName: "",
                              //             jobLink: "",
                              //         });
                              //     }
                              // }}
                              aria-label="Close"
                          >
                              ✕
                          </button> */}
      {/* </div> */}

      {/* <form
                          // onSubmit={(e) => handleMetadataSubmit(e, false)}
                          className="space-y-3"
                      > */}
      {/* <div>
                              <label className="block text-sm font-medium">
                                  Job Role
                              </label>
                              <input
                                  type="text"
                                  // value={metadata.jobRole}
                                  // onChange={(e) =>
                                  //     setMetadata((prev) => ({
                                  //         ...prev,
                                  //         jobRole: e.target.value,
                                  //     }))
                                  // }
                                  className="w-full border p-2 rounded"
                                  disabled={isUploading}
                                  placeholder="e.g., Data Analyst"
                              />
                          </div>
                          <div>
                              <label className="block text-sm font-medium">
                                  Company Name
                              </label>
                              <input
                                  type="text"
                                  // value={metadata.companyName}
                                  // onChange={(e) =>
                                  //     setMetadata((prev) => ({
                                  //         ...prev,
                                  //         companyName: e.target.value,
                                  //     }))
                                  // }
                                  className="w-full border p-2 rounded"
                                  disabled={isUploading}
                                  placeholder="e.g., Acme Corp"
                              />
                          </div>
                          <div>
                              <label className="block text-sm font-medium">
                                  Job Link
                              </label>
                              <input
                                  type="url"
                                  // value={metadata.jobLink}
                                  // onChange={(e) =>
                                  //     setMetadata((prev) => ({
                                  //         ...prev,
                                  //         jobLink: e.target.value,
                                  //     }))
                                  // }
                                  className="w-full border p-2 rounded"
                                  disabled={isUploading}
                                  placeholder="https://careers.example.com/job/123"
                              />
                          </div> */}

      {/* <div className="flex gap-2 pt-1"> */}
      {/* <button
                                    type="submit"
                                    disabled={isUploading}
                                    className="bg-blue-600 text-white px-4 py-2 rounded w-1/2"
                                >
                                    {isUploading
                                        ? "Uploading..."
                                        : "Save & Upload"}
                                </button> */}
      {/* <button
                                    type="button"
                                    disabled={isUploading}
                                    onClick={() =>
                                        handleMetadataSubmit(undefined, true)
                                    }
                                    className="bg-gray-600 text-white px-4 py-2 rounded w-1/2"
                                >
                                    {isUploading
                                        ? "Uploading..."
                                        : "Skip Metadata"}
                                </button> */}
      {/* </div> */}
      {/* </form> */}
      {/* </div> */}
      {/* </div> */}
      {/* )}  */}
    </div>
  );
}
