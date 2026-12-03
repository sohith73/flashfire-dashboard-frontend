import { PersonalInfo } from "./components/PersonalInfo";
import { Summary } from "./components/Summary";
import { WorkExperience } from "./components/WorkExperience";
import { Projects } from "./components/Projects";
import { Leadership } from "./components/Leadership";
import { Skills } from "./components/Skills";
import { Education } from "./components/Education";
import { ResumePreview } from "./components/ResumePreview";
import { ChangesComparison } from "./components/ChangesComparison";
import { DraggableSections } from "./components/DraggableSections";
import { RotateCcw, Save, Check, LucideSaveAll, Plus, Copy, ClipboardPaste } from "lucide-react";
import { useResumeStore } from "./store/useResumeStore";
import { useResumeUnlockStore } from "./store/resumeStore";
import { initialData } from "./data/initialData";
import { useState, useEffect, useRef } from "react";
import { useSearchParams, useParams } from "react-router-dom";
import ResumeSelectorModal from "./components/ResumeSelectorModal";
import LockedSection from "./components/LockedSection";
import ResumeParserModal from "./components/ResumeParserModal";
import Login from "./components/Login";
import AdminDashboard from "./components/AdminDashboard";
// import { ResumePreview1 } from "./components/ResumePreview1";
import { PreviewStore } from "./store/PreviewStore";
import { Publications } from "./components/Publications";
import Certifications, { CertificationItem } from "./components/Certifications";
import { TherapeuticAreas } from "./components/TherapeuticAreas";
import { describeAutoLink, type AutoLinkNotice } from "./utils/autoLink";
import { CustomSectionEditor } from "./components/CustomSectionEditor";
import { CustomSectionItem } from "./types/ResumeTypes";
import { ResumePreviewMedical } from "./components/ResumePreviewMedical";
import { useJobsSessionStore } from "../../state_management/JobsSessionStore";
import "./index.css"; //
import { convertDoubleDashToHyphen, convertDoubleHyphenToHyphen } from "../../utils/generatehypesn";
import { buildResumeOptimizationInstructionPrompt } from "../../utils/resumeOptimizationPrompt";
import ResumeJsonModal from "./components/ResumeJsonModal";
import {
    buildResumeExport,
    type ParsedResumeImport,
    type ResumeSnapshot,
} from "./utils/resumeJson";
import { copyTextToClipboard } from "./utils/clipboard";

// Type definitions remain the same
interface WorkExperienceItem {
    id: string;
    position: string;
    company: string;
    duration: string;
    location: string;
    roleType: string;
    responsibilities: string[];
}
interface ProjectItem {
    id: string;
    position: string;
    company: string;
    duration: string;
    location: string;
    roleType: string;
    responsibilities: string[];
    linkName: string;
    linkUrl: string;
}
interface LeadershipItem {
    id: string;
    title: string;
    organization: string;
}
interface EducationItem {
    id: string;
    institution: string;
    location: string;
    degree: string;
    field: string;
    duration: string;
    additionalInfo: string;
}

interface SkillCategory {
    id: string;
    category: string;
    skills: string;
}
interface PublicationItem {
    id: string;
    details: string;
}
type ResumeDataType = typeof initialData;

function AccessKeyEditor() {
    const { resume_id, unlockKey: accessKey, setAccessKey } = useResumeUnlockStore();
    const [inputKey, setInputKey] = useState<string>(accessKey || "");
    const [originalKey, setOriginalKey] = useState<string>(accessKey || "");
    const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
    const [showConfirm, setShowConfirm] = useState<boolean>(false);
    const apiUrl = import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";
    const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || "http://localhost:8086";
    const isAdmin = typeof window !== 'undefined' && localStorage.getItem("role") === "admin";

    // User assignment state
    const [users, setUsers] = useState<{ id: string; name: string; email: string }[]>([]);
    const [selectedUserEmail, setSelectedUserEmail] = useState<string>("");
    const [assignedUserEmail, setAssignedUserEmail] = useState<string | null>(null);
    const [assignedUserName, setAssignedUserName] = useState<string | null>(null);
    const [assignStatus, setAssignStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
    const [assignMessage, setAssignMessage] = useState<string>("");
    const [showReassignWarning, setShowReassignWarning] = useState<boolean>(false);
    const [pendingUserEmail, setPendingUserEmail] = useState<string>("");

    useEffect(() => {
        setInputKey(accessKey || "");
        setOriginalKey(accessKey || "");
        // If we don't have a value yet, fetch from backend for accuracy
        const fetchUnlock = async () => {
            if (!accessKey && resume_id) {
                try {
                    const apiUrl = import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";
                    const res = await fetch(`${apiUrl}/api/resume-index/${resume_id}`);
                    const data = await res.json();
                    if (res.ok && data && typeof data.unlockKey === 'string') {
                        setAccessKey(data.unlockKey);
                        setInputKey(data.unlockKey);
                        setOriginalKey(data.unlockKey);
                    }
                    // Also fetch assigned user email if available
                    if (res.ok && data && data.userEmail) {
                        setAssignedUserEmail(data.userEmail);
                        // Fetch user details to get name
                        fetch(`${apiBaseUrl}/admin/list/users`)
                            .then(res => res.json())
                            .then(userData => {
                                const assignedUser = userData.users?.find((u: any) => u.email === data.userEmail);
                                if (assignedUser) {
                                    setAssignedUserName(assignedUser.name);
                                }
                            })
                            .catch(err => console.error("Error fetching assigned user details:", err));
                    }
                } catch (e) {
                    console.error("Error fetching unlock key:", e);

                }
            }
        };
        fetchUnlock();
    }, [accessKey, resume_id, setAccessKey]);

    // Fetch users list for admin
    useEffect(() => {
        if (isAdmin && resume_id) {
            const fetchUsers = async () => {
                try {
                    const response = await fetch(`${apiBaseUrl}/admin/list/users`);
                    if (response.ok) {
                        const data = await response.json();
                        setUsers(data.users || []);
                    }
                } catch (err) {
                    console.error("Error fetching users:", err);
                }
            };
            fetchUsers();
        }
    }, [isAdmin, resume_id, apiBaseUrl]);

    const hasChanges = inputKey.trim() !== (originalKey || "");
    const disabled = !resume_id || !hasChanges || status === "saving";

    const performUpdate = async () => {
        if (!resume_id || !hasChanges) return;
        try {
            setStatus("saving");
            const res = await fetch(`${apiUrl}/api/update-unlock-key`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ resume_id, unlockKey: inputKey.trim() })
            });
            const data = await res.json();
            if (!res.ok || data.error) {
                throw new Error(data.error || "Failed to update unlock key");
            }
            setAccessKey(data.unlockKey);
            setOriginalKey(data.unlockKey);
            setStatus("saved");
            setTimeout(() => setStatus("idle"), 1500);
        } catch (e) {
            setStatus("error");
            setTimeout(() => setStatus("idle"), 2000);
        }
    };

    const handleUpdateClick = () => {
        if (!hasChanges || !resume_id) return;
        setShowConfirm(true);
    };

    const handleAssignClick = () => {
        if (!selectedUserEmail || !resume_id) {
            setAssignMessage("Please select a user");
            setAssignStatus("error");
            setTimeout(() => {
                setAssignStatus("idle");
                setAssignMessage("");
            }, 3000);
            return;
        }

        // Check if assigning to a different user
        if (assignedUserEmail && selectedUserEmail !== assignedUserEmail) {
            setPendingUserEmail(selectedUserEmail);
            setShowReassignWarning(true);
        } else {
            handleAssignResume(selectedUserEmail);
        }
    };

    const handleAssignResume = async (userEmailToAssign?: string) => {
        const emailToAssign = userEmailToAssign || selectedUserEmail;

        if (!emailToAssign || !resume_id) {
            return;
        }

        setAssignStatus("loading");
        setAssignMessage("");
        setShowReassignWarning(false);

        try {
            // Assign resume to user
            const response = await fetch(`${apiBaseUrl}/admin/assign-resume-to-user`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userEmail: emailToAssign,
                    resumeId: resume_id,
                }),
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Also update ResumeIndex userEmail
                try {
                    await fetch(`${apiUrl}/api/update-resume-user-email`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({
                            resumeId: resume_id,
                            userEmail: emailToAssign,
                        }),
                    });
                } catch (err) {
                    console.error("Error updating ResumeIndex:", err);
                }

                // Update assigned user info
                const assignedUser = users.find(u => u.email === emailToAssign);
                setAssignedUserEmail(emailToAssign);
                setAssignedUserName(assignedUser?.name || null);
                setAssignStatus("success");
                setAssignMessage(data.message || "Resume assigned successfully!");
                setSelectedUserEmail("");

                setTimeout(() => {
                    setAssignStatus("idle");
                    setAssignMessage("");
                }, 3000);
            } else {
                setAssignStatus("error");
                setAssignMessage(data.message || "Failed to assign resume");
                setTimeout(() => {
                    setAssignStatus("idle");
                    setAssignMessage("");
                }, 3000);
            }
        } catch (err) {
            console.error("Error assigning resume:", err);
            setAssignStatus("error");
            setAssignMessage("Failed to assign resume. Please try again.");
            setTimeout(() => {
                setAssignStatus("idle");
                setAssignMessage("");
            }, 3000);
        }
    };

    // Only admins can see and update unlock key editor
    if (!resume_id || !isAdmin) {
        return null;
    }

    return (
        <div className="mt-3">
            <label className="block text-sm font-medium text-gray-700 mb-1">Unlock Key</label>
            <div className="flex gap-2">
                <input
                    type="text"
                    value={inputKey}
                    onChange={(e) => setInputKey(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Enter unlock key"
                />
                <button
                    onClick={handleUpdateClick}
                    disabled={disabled}
                    className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${disabled ? "bg-gray-300 text-gray-600 cursor-not-allowed" : "bg-blue-600 text-white hover:bg-blue-700"}`}
                >
                    {status === "saving" ? "Updating..." : "Update Unlock Key"}
                </button>
            </div>
            {status === "saved" && (
                <p className="text-xs text-green-600 mt-1">Unlock key updated.</p>
            )}
            {status === "error" && (
                <p className="text-xs text-red-600 mt-1">Failed to update unlock key.</p>
            )}
            {showConfirm && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-[999] flex items-center justify-center" onClick={() => setShowConfirm(false)}>
                    <div className="bg-white rounded-lg shadow-lg p-6 max-w-sm w-full mx-4" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-lg font-semibold text-gray-800 mb-2">Confirm Update</h3>
                        <p className="text-sm text-gray-600 mb-4">Do you want to update the unlock key?</p>
                        <div className="flex justify-end gap-2">
                            <button
                                className="px-3 py-2 text-sm rounded-md bg-gray-200 text-gray-800 hover:bg-gray-300"
                                onClick={() => setShowConfirm(false)}
                            >
                                Cancel
                            </button>
                            <button
                                className="px-3 py-2 text-sm rounded-md bg-blue-600 text-white hover:bg-blue-700"
                                onClick={() => {
                                    performUpdate();
                                    setShowConfirm(false);
                                }}
                            >
                                Confirm
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Assign Resume to User Section */}
            <div className="mt-6 border-t border-gray-200 pt-6">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                    Assign Resume to User
                </label>
                {assignedUserEmail && (
                    <div className="mb-3 p-2 bg-green-50 border border-green-200 rounded-md">
                        <p className="text-xs text-green-700">
                            <span className="font-semibold">Currently assigned to:</span>{" "}
                            {assignedUserName ? (
                                <span>{assignedUserName} ({assignedUserEmail})</span>
                            ) : (
                                <span>{assignedUserEmail}</span>
                            )}
                        </p>
                    </div>
                )}
                <div className="space-y-3">
                    <select
                        value={selectedUserEmail}
                        onChange={(e) => setSelectedUserEmail(e.target.value)}
                        className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                        <option value="">Select a user...</option>
                        {[...users]
                            .sort((a, b) => {
                                const nameA = a.name && a.name.trim() ? a.name : a.email;
                                const nameB = b.name && b.name.trim() ? b.name : b.email;
                                return nameA.localeCompare(nameB);
                            })
                            .map((user) => (
                                <option key={user.id} value={user.email}>
                                    {user.name && user.name.trim() ? user.name : user.email} {user.name && user.name.trim() ? `(${user.email})` : ''}
                                </option>
                            ))}
                    </select>
                    <button
                        onClick={handleAssignClick}
                        disabled={!selectedUserEmail || assignStatus === "loading"}
                        className={`w-full px-4 py-2 rounded-md text-sm font-medium transition-colors ${!selectedUserEmail || assignStatus === "loading"
                                ? "bg-gray-300 text-gray-600 cursor-not-allowed"
                                : "bg-green-600 text-white hover:bg-green-700"
                            }`}
                    >
                        {assignStatus === "loading" ? "Assigning..." : "Assign Resume to User"}
                    </button>
                    {assignMessage && (
                        <p className={`text-xs mt-1 ${assignStatus === "success"
                                ? "text-green-600"
                                : assignStatus === "error"
                                    ? "text-red-600"
                                    : "text-gray-600"
                            }`}>
                            {assignMessage}
                        </p>
                    )}
                </div>
            </div>

            {/* Reassign Warning Modal */}
            {showReassignWarning && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-[999] flex items-center justify-center" onClick={() => setShowReassignWarning(false)}>
                    <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full mx-4 border-4 border-red-500" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center mb-4">
                            <div className="bg-red-100 rounded-full p-3">
                                <svg
                                    className="w-8 h-8 text-red-600"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                    />
                                </svg>
                            </div>
                        </div>
                        <h3 className="text-lg font-semibold text-red-600 mb-3 text-center">
                            Warning: Resume Already Assigned
                        </h3>
                        <div className="mb-4">
                            <p className="text-sm text-gray-700 mb-3">
                                This resume is currently assigned to:
                            </p>
                            <div className="bg-red-50 p-3 rounded-md border-2 border-red-200 mb-3">
                                <p className="text-sm font-semibold text-gray-800">
                                    {assignedUserName ? (
                                        <span>{assignedUserName} ({assignedUserEmail})</span>
                                    ) : (
                                        <span>{assignedUserEmail}</span>
                                    )}
                                </p>
                            </div>
                            <p className="text-sm text-gray-700 mb-3">
                                You are about to assign it to:
                            </p>
                            <div className="bg-yellow-50 p-3 rounded-md border-2 border-yellow-200 mb-3">
                                <p className="text-sm font-semibold text-gray-800">
                                    {(() => {
                                        const newUser = users.find(u => u.email === pendingUserEmail);
                                        return newUser ? (
                                            <span>{newUser.name} ({newUser.email})</span>
                                        ) : (
                                            <span>{pendingUserEmail}</span>
                                        );
                                    })()}
                                </p>
                            </div>
                            <p className="text-sm text-red-600 font-semibold">
                                This will replace the current assignment. Are you sure you want to continue?
                            </p>
                        </div>
                        <div className="flex justify-end gap-2">
                            <button
                                className="px-4 py-2 text-sm rounded-md bg-gray-200 text-gray-800 hover:bg-gray-300"
                                onClick={() => {
                                    setShowReassignWarning(false);
                                    setPendingUserEmail("");
                                }}
                            >
                                Cancel
                            </button>
                            <button
                                className="px-4 py-2 text-sm rounded-md bg-red-600 text-white hover:bg-red-700"
                                onClick={() => {
                                    handleAssignResume(pendingUserEmail);
                                }}
                            >
                                Yes, Replace Assignment
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

// Sortable Section Wrapper Component
// Removed legacy sortable wrapper (migrated to DraggableSections)

function App() {
    // URL parameters
    const [searchParams] = useSearchParams();
    const { jobId } = useParams<{ jobId: string }>();
    const startWithEditor = searchParams.get("view") === "editor";
    const emailFromUrl = searchParams.get("email"); // Extract email from URL

    // Check if we're in the optimize route to show print buttons
    const isOptimizeRoute = window.location.pathname.includes('/optimize/');

    // Authentication state
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [userRole, setUserRole] = useState<string>("");
    const [token, setToken] = useState<string>("");
    const [authView, setAuthView] = useState<"login" | "admin" | "resume">(
        "login"
    );
    const { versionV, setVersion } = PreviewStore();

    // Get session store for updating job cache
    const { updateJob, refreshJobByMongoId } = useJobsSessionStore();

    const {
        resumeData,
        setResumeData,
        baseResume,
        setBaseResume,
        showLeadership,
        setShowLeadership,
        showProjects,
        setShowProjects,
        showSummary,
        setShowSummary,
        isSaved,
        setIsSaved,
        jobDescription,
        setJobDescription,
        isOptimizing,
        setIsOptimizing,
        optimizedData,
        setOptimizedData,
        currentView: currentResumeView,
        setCurrentView: setCurrentResumeView,
        showChanges,
        setShowChanges,
        changedFields,
        setChangedFields,
        resetStore,
        loadLastSelectedResume,
        clearLastSelectedResume,
        setLastSelectedResume,
        debugLocalStorage,
        // setUserId,
        showPublications,
        setShowPublications,
        showCertifications,
        setShowCertifications,
        showSkills,
        setShowSkills,
        showTherapeuticAreas,
        setShowTherapeuticAreas,
        sectionOrder,
        setSectionOrder,
        sectionTitles,
        setSectionTitle,
        setSectionTitles,
        lastSelectedResumeId
    } = useResumeStore();

    const {
        isPersonalInfoEditable,
        // isSummaryEditable,
        // isWorkExperienceEditable,
        isProjectsEditable,
        isLeadershipEditable,
        // isSkillsEditable,
        // isEducationEditable,
        isEditingUnlocked,
        lockAllSections,
        checkAdminAndUnlock,
        setResumeId,
        // setAccessKey,
        resume_id,
    } = useResumeUnlockStore();

    const [showParseModal, setShowParseModal] = useState(false);
    const [loadedName, setLoadedName] = useState<string | null>(null);
    const [storeHydrated, setStoreHydrated] = useState(false);
    const [isInitializing, setIsInitializing] = useState(true);

    // Additional state variables for job details and optimization
    const [companyName, setCompanyName] = useState<string>("");
    const [jobTitle, setJobTitle] = useState<string>("");
    const [showOptimizeConfirmation, setShowOptimizeConfirmation] = useState(false);
    const [assignedResumeId, setAssignedResumeId] = useState<string | null>(null);
    const [showResumeMismatchWarning, setShowResumeMismatchWarning] = useState(false);
    const loadedEmailRef = useRef<string | null>(null);

    // Section order managed via store; drag is handled by DraggableSections

    // Always open in Editor on initial load
    useEffect(() => {
        setCurrentResumeView("editor");
    }, []);

    // Warn user before leaving page if there are unsaved changes
    useEffect(() => {
        const handleBeforeUnload = (e: BeforeUnloadEvent) => {
            if (!isSaved) {
                e.preventDefault();
                return "Are you sure you want to leave this page? You have unsaved changes.";
            }
        };
        window.addEventListener("beforeunload", handleBeforeUnload);
        return () => window.removeEventListener("beforeunload", handleBeforeUnload);
    }, [isSaved]);

    let opp
    // Debug: Log store state on mount
    useEffect(() => {
        console.log("Optimizer component mounted. Store state:", {
            resumeData: resumeData,
            baseResume: baseResume,
        });

        // Check what's in localStorage
        const storedData = localStorage.getItem("resume-storage");
        console.log("Raw localStorage data:", storedData);
        if (storedData) {
            try {
                const parsed = JSON.parse(storedData);
                console.log("Parsed localStorage data:", parsed);
                console.log(
                    "Has lastSelectedResume:",
                    !!parsed.state?.lastSelectedResume
                );
                console.log(
                    "Has lastSelectedResumeId:",
                    !!parsed.state?.lastSelectedResumeId
                );
                console.log(
                    "Resume name in localStorage:",
                    parsed.state?.lastSelectedResume?.personalInfo?.name ||
                    "No name"
                );
            } catch (e) {
                console.error("Failed to parse localStorage data:", e);
            }
        }

        // Expose debug function to global scope for console access
        (window as any).debugResumeStore = debugLocalStorage;
        console.log("Debug function available as window.debugResumeStore()");

        // Wait longer for store hydration and localStorage sync when opening new tab
        const isNewTab = window.opener !== null;
        const waitTime = isNewTab ? 500 : 200; // Wait longer for new tabs

        // If this is a new tab, try to refresh localStorage data from the parent window
        if (isNewTab) {
            console.log(
                "🔄 New tab detected - attempting to sync localStorage with parent window"
            );

            // Listen for storage events from the parent window
            const handleStorageChange = (e: StorageEvent) => {
                if (e.key === "resume-storage" && e.newValue) {
                    console.log(
                        "📡 Received localStorage update from parent window"
                    );
                    // Force a page reload to pick up the new data
                    window.location.reload();
                }
            };

            window.addEventListener("storage", handleStorageChange);

            // Clean up listener
            const cleanup = () => {
                window.removeEventListener("storage", handleStorageChange);
            };

            const timer = setTimeout(() => {
                console.log("⏰ New tab hydration timeout - proceeding");
                cleanup();
                setStoreHydrated(true);
            }, waitTime);

            return () => {
                clearTimeout(timer);
                cleanup();
            };
        }

        // Regular timer for existing tabs
        const timer = setTimeout(() => {
            console.log("⏰ Existing tab hydration timeout - proceeding");
            setStoreHydrated(true);
        }, waitTime);
        return () => clearTimeout(timer);
    }, []);

    // Function to check if projects exist in the database
    const checkProjectsInDatabase = async (userEmail?: string) => {
        try {
            if (!userEmail) {
                console.log(
                    "No user email provided - keeping Projects section disabled"
                );
                setShowProjects(false);
                return;
            }

            const apiUrl =
                import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";
            const response = await fetch(
                `${apiUrl}/api/check-projects?userEmail=${encodeURIComponent(
                    userEmail
                )}`
            );
            const result = await response.json();

            console.log("Projects check result:", result);

            if (result.hasProjects) {
                setShowProjects(true);
                console.log(
                    "Projects found in database - enabling Projects section"
                );
            } else {
                setShowProjects(false);
                console.log(
                    "No projects found in database - keeping Projects section disabled"
                );
            }
        } catch (error) {
            console.error("Error checking for projects:", error);
            // Default to false if there's an error
            setShowProjects(false);
        }
    };

    // Function to check loaded resume data and set checkboxes accordingly
    const checkLoadedResumeData = (
        resumeData: ResumeDataType & { checkboxStates?: any; sectionOrder?: string[]; V?: number }
    ) => {
        console.log("Checking loaded resume data for sections...");

        // Check if there are saved checkbox states from the database
        if (resumeData.checkboxStates) {
            console.log(
                "Found saved checkbox states:",
                resumeData.checkboxStates
            );
            console.log(
                "Setting showSummary to:",
                resumeData.checkboxStates.showSummary ?? true
            );
            setShowSummary(resumeData.checkboxStates.showSummary ?? true);
            // Skills default to ON: resumes saved before the toggle have no value.
            setShowSkills(resumeData.checkboxStates.showSkills ?? true);
            setShowProjects(resumeData.checkboxStates.showProjects ?? false);
            setShowLeadership(
                resumeData.checkboxStates.showLeadership ?? false
            );
            
            // Check for publications in data
            const hasValidPublications =
                resumeData.publications &&
                resumeData.publications.length > 0 &&
                resumeData.publications.some(
                    (item) => item.details && item.details.trim() !== ""
                );
            const hasOnlyEmptyPublications =
                resumeData.publications &&
                resumeData.publications.length > 0 &&
                resumeData.publications.every(
                    (item) => !item.details || item.details.trim() === ""
                );
            const finalHasPublications =
                hasValidPublications && !hasOnlyEmptyPublications;
            
            setShowPublications(finalHasPublications || (resumeData.checkboxStates.showPublications ?? false));
            setShowTherapeuticAreas(resumeData.checkboxStates.showTherapeuticAreas ?? false);

            // Certifications — mirror publications: restore from the saved toggle,
            // and also turn on if real certification content exists. Without this
            // the saved checkboxStates.showCertifications was silently discarded,
            // so the section collapsed (and looked empty) after a client switch.
            const hasValidCertifications =
                (resumeData as any).certifications &&
                (resumeData as any).certifications.length > 0 &&
                (resumeData as any).certifications.some(
                    (item: any) =>
                        (item?.title && item.title.trim() !== "") ||
                        (item?.issuer && item.issuer.trim() !== "")
                );
            setShowCertifications(hasValidCertifications || (resumeData.checkboxStates.showCertifications ?? false));

            console.log(
                "Checkboxes set from saved states - Summary:",
                resumeData.checkboxStates.showSummary,
                "Projects:",
                resumeData.checkboxStates.showProjects,
                "Leadership:",
                resumeData.checkboxStates.showLeadership,
                "Publications:",
                finalHasPublications || (resumeData.checkboxStates.showPublications ?? false)
            );

            // Hydrate operator-renamed section headers from the saved resume.
            // Per-client field — MUST fully replace the in-memory map (not
            // merge) so a previous client's renames don't bleed into this
            // resume. Missing/older docs → reset to {} (defaults restored).
            const savedTitles = (resumeData as any).sectionTitles;
            setSectionTitles(
                savedTitles && typeof savedTitles === "object" && !Array.isArray(savedTitles)
                    ? (savedTitles as Record<string, string>)
                    : {}
            );

            // Handle sectionOrder if it exists; ensure publications is included (after education) for all resumes
            // Operator-defined custom sections: their sectionOrder entries are
            // `custom:<id>`. Drop entries whose section no longer exists and
            // append entries for sections the saved order doesn't know yet.
            const customSectionIds = (resumeData.customSections || []).map(
                (cs: CustomSectionItem) => `custom:${cs.id}`
            );

            if (resumeData.sectionOrder && Array.isArray(resumeData.sectionOrder)) {
                console.log("Found saved sectionOrder:", resumeData.sectionOrder);
                const updatedSectionOrder = resumeData.sectionOrder.filter(
                    (id) => !id.startsWith("custom:") || customSectionIds.includes(id)
                );
                if (!updatedSectionOrder.includes("publications")) {
                    updatedSectionOrder.push("publications");
                }
                if (!updatedSectionOrder.includes("therapeuticAreas")) {
                    updatedSectionOrder.push("therapeuticAreas");
                }
                for (const cid of customSectionIds) {
                    if (!updatedSectionOrder.includes(cid)) {
                        updatedSectionOrder.push(cid);
                    }
                }
                setSectionOrder(updatedSectionOrder);
            } else {
                const defaultOrder = [
                    "personalInfo",
                    "summary",
                    "workExperience",
                    "projects",
                    "leadership",
                    "skills",
                    "education",
                    "publications",
                    "therapeuticAreas",
                    ...customSectionIds
                ];
                setSectionOrder(defaultOrder);
            }

            return;
        }

        // Fallback to content-based detection if no saved states
        console.log("No saved checkbox states, using content-based detection");

        // Check if summary section has meaningful data
        const hasValidSummary =
            resumeData.summary && resumeData.summary.trim() !== "";

        // Check if projects section has meaningful data
        const hasValidProjects =
            resumeData.projects &&
            resumeData.projects.length > 0 &&
            resumeData.projects.some(
                (project) =>
                    (project.position && project.position.trim() !== "") ||
                    (project.company && project.company.trim() !== "") ||
                    (project.responsibilities &&
                        project.responsibilities.some(
                            (resp) => resp.trim() !== ""
                        )) ||
                    (project.linkName && project.linkName.trim() !== "") ||
                    (project.linkUrl && project.linkUrl.trim() !== "")
            );

        // Check if leadership section has meaningful data
        const hasValidLeadership =
            resumeData.leadership &&
            resumeData.leadership.length > 0 &&
            resumeData.leadership.some(
                (item) =>
                    (item.title && item.title.trim() !== "") ||
                    (item.organization && item.organization.trim() !== "")
            );

        console.log("Resume data analysis:", {
            hasValidSummary,
            hasValidProjects,
            hasValidLeadership,
        });
        console.log("Summary data:", resumeData.summary);
        console.log("Projects data:", resumeData.projects);
        console.log("Leadership data:", resumeData.leadership);

        // Additional check: If projects array has only empty objects, treat it as empty
        const hasOnlyEmptyProjects =
            resumeData.projects &&
            resumeData.projects.length > 0 &&
            resumeData.projects.every(
                (project) =>
                    (!project.position || project.position.trim() === "") &&
                    (!project.company || project.company.trim() === "") &&
                    (!project.responsibilities ||
                        project.responsibilities.every(
                            (resp) => resp.trim() === ""
                        )) &&
                    (!project.linkName || project.linkName.trim() === "") &&
                    (!project.linkUrl || project.linkUrl.trim() === "")
            );

        // Additional check: If leadership array has only empty objects, treat it as empty
        const hasOnlyEmptyLeadership =
            resumeData.leadership &&
            resumeData.leadership.length > 0 &&
            resumeData.leadership.every(
                (item) =>
                    (!item.title || item.title.trim() === "") &&
                    (!item.organization || item.organization.trim() === "")
            );

        const hasValidPublications =
            resumeData.publications &&
            resumeData.publications.length > 0 &&
            resumeData.publications.some(
                (item) => item.details && item.details.trim() !== ""
            );
        const hasOnlyEmptyPublications =
            resumeData.publications &&
            resumeData.publications.length > 0 &&
            resumeData.publications.every(
                (item) => !item.details || item.details.trim() === ""
            );
        const finalHasPublications =
            hasValidPublications && !hasOnlyEmptyPublications;

        // Final decision: Only show if there's actual content, not just empty objects
        const finalHasSummary = Boolean(hasValidSummary);
        const finalHasProjects = hasValidProjects && !hasOnlyEmptyProjects;
        const finalHasLeadership =
            hasValidLeadership && !hasOnlyEmptyLeadership;

        console.log("Final analysis:", {
            hasValidSummary,
            finalHasSummary,
            hasValidProjects,
            hasOnlyEmptyProjects,
            finalHasProjects,
            hasValidLeadership,
            hasOnlyEmptyLeadership,
            finalHasLeadership,
            hasValidPublications,
            finalHasPublications,
        });

        // Set the checkboxes based on actual data
        setShowSummary(finalHasSummary);
        setShowProjects(finalHasProjects);
        setShowLeadership(finalHasLeadership);
        setShowPublications(finalHasPublications);
        const hasValidCertificationsContent =
            (resumeData as any).certifications &&
            (resumeData as any).certifications.length > 0 &&
            (resumeData as any).certifications.some(
                (item: any) =>
                    (item?.title && item.title.trim() !== "") ||
                    (item?.issuer && item.issuer.trim() !== "")
            );
        setShowCertifications(Boolean(hasValidCertificationsContent));
        setShowTherapeuticAreas(
            Boolean(resumeData.therapeuticAreas && resumeData.therapeuticAreas.trim() !== "")
        );

        console.log(
            "Checkboxes set from content analysis - Summary:",
            finalHasSummary,
            "Projects:",
            finalHasProjects,
            "Leadership:",
            finalHasLeadership,
            "Publications:",
            finalHasPublications
        );
    };

    // Check for existing authentication on component mount
    useEffect(() => {
        if (!storeHydrated) {
            console.log(
                "Waiting for store hydration before checking authentication"
            );
            return;
        }

        const storedToken = localStorage.getItem("jwt");
        const storedRole = localStorage.getItem("role");
        const storedEmail = localStorage.getItem("userEmail");

        // Detect expired JWT before using it.  We decode the payload without
        // verifying the signature (that is the server's job) just to read the
        // `exp` claim.  If it is already past, clear the stale credentials so
        // Login.tsx picks up the OTP trust token from localStorage and the
        // user can re-authenticate without being asked for a new OTP.
        function isJwtExpired(token: string): boolean {
            try {
                const payload = JSON.parse(atob(token.split(".")[1]));
                return typeof payload.exp === "number" && Date.now() / 1000 > payload.exp;
            } catch {
                return true; // can't decode → treat as expired
            }
        }

        if (storedToken && storedRole) {
            if (isJwtExpired(storedToken)) {
                // JWT expired — wipe it so the Login component surfaces and the
                // OTP trust token (kept intentionally) can skip the OTP step.
                console.log("Stored JWT has expired — clearing for re-login via trust token");
                localStorage.removeItem("jwt");
                localStorage.removeItem("role");
                // Keep userEmail and OTP trust token; Login will pre-use trust token
                setIsInitializing(false);
                return; // authView stays "login"
            }
            setToken(storedToken);
            setUserRole(storedRole);
            setIsAuthenticated(true);

            // Route based on role
            if (storedRole === "admin") {
                setAuthView("admin");
            } else {
                // First try to load the last selected resume
                console.log(
                    "Attempting to load last selected resume from authentication"
                );
                const resumeLoaded = loadLastSelectedResume();

                if (resumeLoaded) {
                    console.log("Loaded last selected resume from storage");
                    // The checkLoadedResumeData will be called in a useEffect when resumeData changes
                } else {
                    console.log(
                        "No last selected resume found during authentication"
                    );
                    // For interns, load their client's default resume if no last selected resume
                    if (
                        storedEmail &&
                        (storedEmail === "sai@company.com" ||
                            storedEmail === "amit@company.com")
                    ) {
                        const loadDefaultResume = async () => {
                            try {
                                const apiUrl =
                                    import.meta.env.VITE_API_URL ||
                                    "https://resume-maker-backend-lf5z.onrender.com";
                                const response = await fetch(
                                    `${apiUrl}/api/default-resume/${storedEmail}`
                                );
                                const result = await response.json();

                                if (result.success && result.resume) {
                                    setResumeData(result.resume);
                                    setBaseResume(result.resume);
                                    console.log(
                                        `Loaded default resume for ${storedEmail}`
                                    );
                                    // Check the loaded resume data and set checkboxes accordingly
                                    checkLoadedResumeData(result.resume);
                                }
                            } catch (error) {
                                console.error(
                                    "Error loading default resume:",
                                    error
                                );
                            }
                        };
                        loadDefaultResume();
                    }
                }
                setAuthView("resume");

                // Note: checkLoadedResumeData is called after loading the resume data
                // No need to call checkProjectsInDatabase here as it would override the actual resume data
            }
        }

        // Set initialization complete
        setIsInitializing(false);
    }, [storeHydrated]);

    // Load last selected resume on component mount (separate from auth)
    useEffect(() => {
        // Only try to load if we're authenticated and not admin and store is hydrated
        if (isAuthenticated && userRole !== "admin" && storeHydrated) {
            console.log(
                "Attempting to load last selected resume on component mount"
            );
            const resumeLoaded = loadLastSelectedResume();
            if (resumeLoaded) {
                console.log("Loaded last selected resume on component mount");
            } else {
                console.log("No last selected resume found on component mount");
            }
        }
    }, [isAuthenticated, userRole, storeHydrated, loadLastSelectedResume]);

    // Set currentView to editor for non-admin users when opening from JobModal
    useEffect(() => {
        if (authView === "resume" && startWithEditor && userRole !== "admin") {
            setCurrentResumeView("editor");
        }
    }, [authView, startWithEditor, userRole, setCurrentResumeView]);

    // Reinforce: after resume data (or last-selected resume) hydrates, ensure URL wins
    useEffect(() => {
        if (authView === "resume" && startWithEditor && userRole !== "admin") {
            setCurrentResumeView("editor");
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [resumeData, baseResume, storeHydrated]);

    // Auto-unlock sections for admin users
    useEffect(() => {
        if (authView === "resume" && userRole === "admin") {
            checkAdminAndUnlock();
        }
    }, [authView, userRole, checkAdminAndUnlock]);

    // Debug: Log when checkbox states change
    useEffect(() => {
        console.log("showProjects state changed to:", showProjects);
    }, [showProjects]);

    useEffect(() => {
        console.log("showSummary state changed to:", showSummary);
    }, [showSummary]);

    useEffect(() => {
        console.log("showLeadership state changed to:", showLeadership);
    }, [showLeadership]);

    useEffect(() => {
        console.log("showPublications state changed to:", showPublications);
    }, [showPublications]);

    // Handle jobId from URL
    useEffect(() => {
        // The admin "AI Optimizer" button opens a hardcoded /optimize/1, whose
        // "1" is not a resume id. Adopt jobId as the save key only when it is a
        // real Mongo ObjectId (e.g. the JobModal deep-link /optimize/<id>);
        // otherwise the real id is set once a resume actually loads (below).
        // Sending "1" as resume_id makes the backend reject every save with
        // 400 "Invalid resume_id".
        const isObjectId = /^[a-f\d]{24}$/i.test(jobId || "");
        if (jobId && jobId !== resume_id && isObjectId) {
            console.log("Setting resume ID from URL:", jobId);
            setResumeId(jobId);
        }
    }, [jobId, resume_id, setResumeId]);

    // Load resume data when jobId changes
    useEffect(() => {
        if (jobId && isAuthenticated && storeHydrated) {
            console.log("Loading resume data for jobId:", jobId);
            // Debug localStorage state
            debugLocalStorage();
            // Try to load the last selected resume first
            const resumeLoaded = loadLastSelectedResume();
            if (resumeLoaded) {
                // loadLastSelectedResume restores the resume data but not the
                // save key (resume_id lives in a different store). When the URL
                // carried a non-ObjectId like "1", resume_id is still that junk
                // value; adopt the loaded resume's real id so saves target the
                // right document instead of being rejected as "Invalid resume_id".
                const resumeIdIsValid = /^[a-f\d]{24}$/i.test(resume_id || "");
                if (lastSelectedResumeId && !resumeIdIsValid) {
                    setResumeId(lastSelectedResumeId);
                }
            } else {
                console.log(
                    "No last selected resume found, will use initial data"
                );
            }
        }
    }, [
        jobId,
        isAuthenticated,
        storeHydrated,
        loadLastSelectedResume,
        debugLocalStorage,
        lastSelectedResumeId,
        resume_id,
        setResumeId,
    ]);

    // Load assigned resume when email is present in URL or when user is authenticated
    useEffect(() => {
        const emailToUse = emailFromUrl || (isAuthenticated ? localStorage.getItem("userEmail") : null);

        // Only load if email exists, user is authenticated, store is hydrated, and we haven't loaded this email yet
        if (emailToUse && isAuthenticated && storeHydrated && loadedEmailRef.current !== emailToUse) {
            console.log("📧 Loading assigned resume for:", emailToUse);
            loadedEmailRef.current = emailToUse;

            const loadAssignedResume = async () => {
                try {
                    const apiUrl =
                        import.meta.env.VITE_API_URL ||
                        "https://resume-maker-backend-lf5z.onrender.com";

                    const response = await fetch(`${apiUrl}/api/resume-by-email`, {
                        method: "POST",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify({ email: emailToUse }),
                    });

                    if (response.ok) {
                        const resumeData = await response.json();
                        if (resumeData && resumeData.personalInfo && resumeData.resumeId) {
                            console.log("✅ Assigned resume loaded successfully:", resumeData);
                            setResumeData(resumeData);
                            setBaseResume(resumeData);
                            checkLoadedResumeData(resumeData);
                            setResumeId(resumeData.resumeId);
                            setLoadedName(resumeData.personalInfo?.name?.trim() ?? null);
                            setLastSelectedResume(resumeData, resumeData.resumeId);
                            // Store the assigned resume ID to track it
                            setAssignedResumeId(resumeData.resumeId);
                            if (resumeData.V !== undefined) {
                                setVersion(resumeData.V);
                            }
                            lockAllSections();
                            checkAdminAndUnlock();
                            console.log("✅ Loaded assigned resume from email parameter");
                        } else {
                            // No valid resume data - clear assigned resume ID
                            console.log("ℹ️ No valid resume assigned to this email:", emailToUse);
                            setAssignedResumeId(null);
                        }
                    } else if (response.status === 404) {
                        console.log("ℹ️ No resume assigned to this email:", emailToUse);
                        // Clear assigned resume ID if no resume is assigned
                        setAssignedResumeId(null);
                    } else {
                        console.error("❌ Failed to load assigned resume:", response.status, response.statusText);
                        // Clear on error to be safe
                        setAssignedResumeId(null);
                    }
                } catch (error) {
                    console.error("❌ Error loading assigned resume:", error);
                    // Reset the ref on error so it can retry if needed
                    loadedEmailRef.current = null;
                }
            };

            loadAssignedResume();
        }

        // Reset the ref when email is cleared
        if (!emailToUse) {
            loadedEmailRef.current = null;
        }
    }, [emailFromUrl, isAuthenticated, storeHydrated]);

    // Clear the resume mismatch warning if there's no assigned resume
    useEffect(() => {
        if (!assignedResumeId || (typeof assignedResumeId === 'string' && assignedResumeId.trim() === '')) {
            setShowResumeMismatchWarning(false);
        }
    }, [assignedResumeId]);

    // Fetch job description from backend when jobId is available
    const fetchJobDescription = async (jobId: string) => {
        try {
            console.log("🔄 Fetching job description for jobId:", jobId);

            const apiUrl =
                import.meta.env.VITE_API_BASE_URL || "http://localhost:8086";
            const fullUrl = `${apiUrl}/getJobDescription/${jobId}`;
            console.log("🌐 Making request to:", fullUrl);

            const response = await fetch(fullUrl, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                },
            });

            console.log(
                "📡 Response status:",
                response.status,
                response.statusText
            );
            console.log(
                "📡 Response headers:",
                Object.fromEntries(response.headers.entries())
            );

            if (!response.ok) {
                const errorText = await response.text();
                console.error("❌ Response error text:", errorText);
                throw new Error(
                    `HTTP error! status: ${response.status}, message: ${errorText}`
                );
            }

            const data = await response.json();
            console.log("✅ Job description fetched successfully:", {
                jobDescription: data.jobDescription?.substring(0, 100) + "...",
                jobTitle: data.jobTitle,
                companyName: data.companyName,
            });

            // Set the job description in the store
            if (data.jobDescription) {
                setJobDescription(data.jobDescription);
                console.log("✅ Job description set in store");
            } else {
                console.log("⚠️ No job description found for this job");
            }

            // Set company name and job title
            if (data.companyName) {
                setCompanyName(data.companyName);
                console.log("✅ Company name set:", data.companyName);
            }
            if (data.jobTitle) {
                setJobTitle(data.jobTitle);
                console.log("✅ Job title set:", data.jobTitle);
            }
        } catch (error) {
            console.error("❌ Error fetching job description:", error);

            // Check if it's a network error (backend not running)
            if (error instanceof TypeError && error.message.includes("fetch")) {
                console.error(
                    "🌐 Network error - Backend server might not be running on port 8086"
                );
                console.error(
                    "💡 Please ensure the backend server is running: npm start (in Backend folder)"
                );
            }
        }
    };

    // Fetch job description when jobId changes and user is authenticated
    useEffect(() => {
        if (jobId && isAuthenticated && storeHydrated) {
            console.log(
                "🔄 Triggering job description fetch for jobId:",
                jobId
            );
            fetchJobDescription(jobId);
        }
    }, [jobId, isAuthenticated, storeHydrated]);

    // Note: Removed the useEffect that was overriding saved checkbox states
    // Now checkbox states are only set when explicitly loading resume data

    // Handle login success
    const updatePublications = (data: PublicationItem[]) => {
        setResumeData({ ...resumeData, publications: data });
        trackChanges("publications");
    };
    const updateOptimizedPublications = (data: PublicationItem[]) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        publications: data,
                    }
                    : null
            );
        }
    };
    const updateCertifications = (data: CertificationItem[]) => {
        setResumeData({ ...resumeData, certifications: data } as typeof resumeData);
        trackChanges("certifications");
    };
    const updateOptimizedCertifications = (data: CertificationItem[]) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        certifications: data,
                    }
                    : null
            );
        }
    };

    const handleLogin = async (
        loginToken: string,
        role?: string,
        userEmail?: string
    ) => {
        setToken(loginToken);
        setUserRole(role || "user");
        setIsAuthenticated(true);

        if (role === "admin") {
            setAuthView("admin");
        } else {
            // For interns, load their client's default resume
            if (
                userEmail &&
                (userEmail === "sai@company.com" ||
                    userEmail === "amit@company.com")
            ) {
                try {
                    const apiUrl =
                        import.meta.env.VITE_API_URL ||
                        (import.meta.env.DEV
                            ? import.meta.env.VITE_DEV_API_URL ||
                            "https://resume-maker-backend-lf5z.onrender.com"
                            : "");
                    const response = await fetch(
                        `${apiUrl}/api/default-resume/${userEmail}`
                    );
                    const result = await response.json();

                    if (result.success && result.resume) {
                        setResumeData(result.resume);
                        setBaseResume(result.resume);
                        console.log(`Loaded default resume for ${userEmail}`);
                        // Check the loaded resume data and set checkboxes accordingly
                        checkLoadedResumeData(result.resume);
                    }
                } catch (error) {
                    console.error("Error loading default resume:", error);
                }
            }
            setAuthView("resume");

            // Check for projects in database when user logs in
            checkProjectsInDatabase(userEmail);
        }
    };

    // Handle logout
    const handleLogout = () => {
        localStorage.removeItem("jwt");
        localStorage.removeItem("role");
        localStorage.removeItem("userEmail");
        // Keep the OTP trust token — it stays valid for 30 days so the
        // admin is not re-prompted for an OTP after a normal logout.
        setIsAuthenticated(false);
        setUserRole("");
        setToken("");
        setAuthView("login");
        resetStore();
        // Clear the persistent resume selection on logout
        clearLastSelectedResume();
    };

    // Switch to resume builder from admin dashboard
    const switchToResumeBuilder = () => {
        setAuthView("resume");
        // For admin users, we don't need to unlock sections since they won't see the editing panel
        // Admin users will only see the resume preview without editing capabilities
    };

    // Generate dynamic filename based on name
    const generateFilename = (data: typeof resumeData) => {
        const name = data.personalInfo.name || "Resume";
        return (
            name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_]/g, "") +
            "_Resume.pdf"
        );
    };

    // Track changes
    const trackChanges = (field: string) => {
        const currentFields =
            changedFields instanceof Set ? changedFields : new Set<string>();
        setChangedFields(new Set([...currentFields, field]));
    };

    // --- Update functions ---
    const updatePersonalInfo = (field: string, value: string) => {
        setResumeData({
            ...resumeData,
            personalInfo: {
                ...resumeData.personalInfo,
                [field]: value,
            },
        });
        trackChanges(`personalInfo.${field}`);
    };

    const updateProfileLinks = (links: { id: string; label: string; url: string }[]) => {
        setResumeData({
            ...resumeData,
            personalInfo: {
                ...resumeData.personalInfo,
                profileLinks: links,
            },
        });
        trackChanges("personalInfo.profileLinks");
    };
    const updateSummary = (value: string) => {
        setResumeData({ ...resumeData, summary: value });
        trackChanges("summary");
    };
    const updateWorkExperience = (data: WorkExperienceItem[]) => {
        setResumeData({ ...resumeData, workExperience: data });
        trackChanges("workExperience");
    };
    const updateProjects = (data: ProjectItem[]) => {
        setResumeData({ ...resumeData, projects: data });
        trackChanges("projects");
    };
    const updateLeadership = (data: LeadershipItem[]) => {
        setResumeData({ ...resumeData, leadership: data });
        trackChanges("leadership");
    };
    const updateSkills = (data: SkillCategory[]) => {
        setResumeData({ ...resumeData, skills: data });
        trackChanges("skills");
    };
    const updateEducation = (data: EducationItem[]) => {
        setResumeData({ ...resumeData, education: data });
        trackChanges("education");
    };
    const updateTherapeuticAreas = (value: string) => {
        setResumeData({ ...resumeData, therapeuticAreas: value });
        trackChanges("therapeuticAreas");
    };
    // --- Custom sections (operator-defined, never AI-optimized) ---
    const updateCustomSection = (id: string, next: CustomSectionItem) => {
        setResumeData({
            ...resumeData,
            customSections: (resumeData.customSections || []).map((cs) =>
                cs.id === id ? next : cs
            ),
        });
        trackChanges("customSections");
    };
    const updateOptimizedCustomSection = (id: string, next: CustomSectionItem) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        customSections: (prev.customSections || []).map((cs) =>
                            cs.id === id ? next : cs
                        ),
                    }
                    : null
            );
        }
    };
    const addCustomSection = () => {
        const id = Date.now().toString();
        const next: CustomSectionItem = { id, title: "", content: "", enabled: true };
        setResumeData({
            ...resumeData,
            customSections: [...(resumeData.customSections || []), next],
        });
        // Keep the optimized copy in sync so the section shows in both editors
        setOptimizedData((prev) =>
            prev
                ? { ...prev, customSections: [...(prev.customSections || []), next] }
                : prev
        );
        if (!sectionOrder.includes(`custom:${id}`)) {
            setSectionOrder([...sectionOrder, `custom:${id}`]);
        }
        trackChanges("customSections");
    };
    const removeCustomSection = (id: string) => {
        setResumeData({
            ...resumeData,
            customSections: (resumeData.customSections || []).filter((cs) => cs.id !== id),
        });
        setOptimizedData((prev) =>
            prev
                ? {
                    ...prev,
                    customSections: (prev.customSections || []).filter((cs) => cs.id !== id),
                }
                : prev
        );
        setSectionOrder(sectionOrder.filter((sid) => sid !== `custom:${id}`));
        trackChanges("customSections");
    };
    const setCustomSectionEnabled = (id: string, enabled: boolean) => {
        const cs = (resumeData.customSections || []).find((c) => c.id === id);
        if (cs) updateCustomSection(id, { ...cs, enabled });
        // Mirror the toggle into the optimized copy so both previews agree
        setOptimizedData((prev) =>
            prev
                ? {
                    ...prev,
                    customSections: (prev.customSections || []).map((c) =>
                        c.id === id ? { ...c, enabled } : c
                    ),
                }
                : prev
        );
    };
    const updateOptimizedTherapeuticAreas = (value: string) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        therapeuticAreas: value,
                    }
                    : null
            );
        }
    };

    const updateOptimizedSummary = (value: string) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        summary: value,
                    }
                    : null
            );
        }
    };

    const updateOptimizedWorkExperience = (data: WorkExperienceItem[]) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        workExperience: data,
                    }
                    : null
            );
        }
    };

    const updateOptimizedProjects = (data: ProjectItem[]) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        projects: data,
                    }
                    : null
            );
        }
    };
    const updateOptimizedSkills = (data: SkillCategory[]) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        skills: data,
                    }
                    : null
            );
        }
    };
    const updateOptimizedEducation = (data: EducationItem[]) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        education: data,
                    }
                    : null
            );
        }
    };
    const handleResumeParseSuccess = (parsedData: ResumeDataType) => {
        console.log("Resume parsed successfully:", parsedData);
        // setResumeData(parsedData);
        // setCurrentView("editor");
    };
    // --- Save ---
    // Shown after a NEW resume is saved: whether it was linked to a dashboard client.
    const [autoLinkNotice, setAutoLinkNotice] = useState<AutoLinkNotice | null>(null);
    const autoLinkTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => {
        if (autoLinkTimerRef.current) clearTimeout(autoLinkTimerRef.current);
    }, []);
    /**
     * Saves a resume to the backend. With no argument it saves what the editor
     * holds right now (the Save Resume button). Pass a snapshot to save data
     * that has not reached React state yet (Paste JSON). Throws on failure.
     * Returns the saved resume id.
     */
    const saveResume = async (snapshot?: ResumeSnapshot): Promise<string | null> => {
            setIsSaved(true);

            const saveResumeData = snapshot ? snapshot.data : resumeData;
            const saveSectionOrder = snapshot ? snapshot.sectionOrder : sectionOrder;
            const saveSectionTitles = snapshot ? snapshot.sectionTitles : sectionTitles;
            const { name } = saveResumeData.personalInfo;
            const safeName = name
                ? name.replace(/\s+/g, "_").replace(/[^a-zA-Z0-9_]/g, "")
                : "user";
            const filename = `${safeName}_resume.pdf`;
            const apiUrl =
                import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";
            
            const finalSectionOrder = [...saveSectionOrder];
            if (!finalSectionOrder.includes("publications")) {
                finalSectionOrder.push("publications");
            }
            if (!finalSectionOrder.includes("certifications")) {
                finalSectionOrder.push("certifications");
            }
            if (!finalSectionOrder.includes("therapeuticAreas")) {
                finalSectionOrder.push("therapeuticAreas");
            }

            const saveChecks = snapshot
                ? snapshot.checkboxStates
                : {
                    showSummary,
                    showProjects,
                    showLeadership,
                    showPublications,
                    showCertifications,
                    showSkills,
                    showTherapeuticAreas,
                };
            const hasPublications = saveResumeData.publications &&
                saveResumeData.publications.length > 0 &&
                saveResumeData.publications.some(pub => pub.details && pub.details.trim() !== "");
            const finalShowPublications = (versionV === 2 || versionV === 3) ? (hasPublications || saveChecks.showPublications) : saveChecks.showPublications;
            // Certifications carry no "details" field — a row counts as real once
            // it has a title or an issuer. Date stays optional and is never used
            // to decide whether the section shows.
            const certList = ((saveResumeData as any).certifications || []) as CertificationItem[];
            const hasCertifications = certList.length > 0 &&
                certList.some(c => (c.title && c.title.trim() !== "") || (c.issuer && c.issuer.trim() !== ""));
            const finalShowCertifications = hasCertifications || saveChecks.showCertifications;

            const nameChanged = loadedName !== null && name.trim() !== loadedName.trim();
            const effectiveResumeId = nameChanged ? null : (resume_id || null);

            const saveData = {
                resume_id: effectiveResumeId,
                filename,
                data: saveResumeData,
                checkboxStates: {
                    showSummary: saveChecks.showSummary,
                    showProjects: saveChecks.showProjects,
                    showLeadership: saveChecks.showLeadership,
                    showPublications: finalShowPublications,
                    showCertifications: finalShowCertifications,
                    showSkills: saveChecks.showSkills ?? true,
                    showTherapeuticAreas: saveChecks.showTherapeuticAreas,
                },
                sectionOrder: finalSectionOrder,
                // Operator-renamed section headers. Sparse map keyed by
                // section id. Always sent; older backends ignore unknown
                // fields, so this is forward-compatible.
                sectionTitles: saveSectionTitles || {},
                createdBy: userRole === "admin" ? "admin" : "user",
            };
            console.log("Saving resume with data:", saveData);

            const response = await fetch(`${apiUrl}/api/save-resume`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(saveData),
            });

            const result = await response.json();
            if (!response.ok || !result.success) {
                throw new Error(result.error || "Failed to save resume");
            }

            console.log(
                "Resume JSON saved:",
                filename,
                "Resume ID:",
                result.resume_id
            );
            if (result.resume_id) {
                setResumeId(result.resume_id);
            }
            setLoadedName(name.trim());

            // The backend only attempts a link when it created the resume, so
            // autoLink is null for an ordinary re-save. Clear any older notice then.
            const notice = describeAutoLink(result.autoLink);
            setAutoLinkNotice(notice);
            if (autoLinkTimerRef.current) clearTimeout(autoLinkTimerRef.current);
            if (notice) {
                autoLinkTimerRef.current = setTimeout(() => setAutoLinkNotice(null), 10000);
            }

            setTimeout(() => {
                setIsSaved(false);
            }, 2000);
            return result.resume_id || null;
    };

    // Save Resume button: same behaviour as before, errors shown as an alert.
    const handleSave = async () => {
        try {
            await saveResume();
        } catch (error) {
            setIsSaved(false);
            console.error("Error saving resume:", error);
            alert("Error saving resume. Please try again.");
        }
    };

    // --- Copy / Paste JSON ---
    const [showJsonModal, setShowJsonModal] = useState(false);
    const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
    const copyResetRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const currentCheckboxStates = {
        showSummary,
        showProjects,
        showLeadership,
        showPublications,
        showCertifications,
        showSkills,
        showTherapeuticAreas,
    };

    const handleCopyJson = async () => {
        const text = buildResumeExport(
            {
                data: resumeData,
                checkboxStates: currentCheckboxStates,
                sectionOrder,
                sectionTitles: sectionTitles || {},
            },
            resume_id || null
        );
        const ok = await copyTextToClipboard(text);
        setCopyState(ok ? "copied" : "error");
        if (copyResetRef.current) clearTimeout(copyResetRef.current);
        copyResetRef.current = setTimeout(() => setCopyState("idle"), ok ? 2000 : 4000);
    };

    useEffect(() => () => {
        if (copyResetRef.current) clearTimeout(copyResetRef.current);
    }, []);

    // Paste JSON: save first so a failed save leaves the editor untouched, then
    // load the same fields a resume selection loads.
    const handlePasteJsonSave = async (value: ParsedResumeImport) => {
        let savedId: string | null;
        try {
            savedId = await saveResume(value);
        } catch (error) {
            setIsSaved(false);
            console.error("Error saving pasted resume:", error);
            throw error instanceof Error ? error : new Error("Failed to save resume");
        }
        const loaded = {
            ...value.data,
            checkboxStates: value.checkboxStates,
            sectionOrder: value.sectionOrder,
            sectionTitles: value.sectionTitles,
        } as ResumeDataType & { checkboxStates?: ResumeSnapshot["checkboxStates"]; sectionOrder?: string[] };
        setResumeData(loaded);
        setBaseResume(loaded);
        checkLoadedResumeData(loaded);
        const idToUse = savedId || resume_id;
        if (idToUse) setLastSelectedResume(loaded, idToUse);
    };

    const handleV1Resume = async () => {
        try {
            console.log("Saving to V1 resume with ID:", lastSelectedResumeId);
            const apiUrl =
                import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";
            await fetch(`${apiUrl}/api/save-v1-resume`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ id: lastSelectedResumeId, version: 1 }),
            });
            alert("V1 resume saved go to All resume V1 to see it.");
        } catch (error) {
            alert("Error saving to V1 resume. Please try again.");
            console.error("Error saving to V1 resume:", error);
        }
    };
    /**
     * Versions that already have a copy of the resume currently open.
     *
     * Converting creates a COPY, so the resume you are looking at stays medical
     * and versionV never changes — which left "Convert to Normal Resume" fully
     * enabled after a successful conversion, inviting a second click that the
     * server can only answer with "already copied". Tracked against the resume
     * id so switching resumes clears it rather than carrying a stale state over.
     */
    const [copiedVersions, setCopiedVersions] = useState<{ id: string | null; versions: number[] }>({
        id: null,
        versions: [],
    });
    const markCopied = (v: number) =>
        setCopiedVersions((prev) => {
            const id = lastSelectedResumeId ? String(lastSelectedResumeId) : null;
            const versions = prev.id === id ? prev.versions : [];
            return { id, versions: versions.includes(v) ? versions : [...versions, v] };
        });
    const hasCopyAt = (v: number) =>
        copiedVersions.id === (lastSelectedResumeId ? String(lastSelectedResumeId) : null) &&
        copiedVersions.versions.includes(v);

    const handleV2Resume = async () => {
        try {
            console.log("Saving to V2 resume with ID:", lastSelectedResumeId);
            const apiUrl =
                import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";
            const res = await fetch(`${apiUrl}/api/save-v2-resume`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ id: resume_id || lastSelectedResumeId, version: 2 }),
            });
            // The server answers 200 with noop:true when the resume is already
            // at that version. Reporting success there would be a lie, and the
            // operator would go looking for a copy that was never made.
            const body = await res.json().catch(() => ({}));
            if (!res.ok) {
                alert(body?.message || "Error saving to medical resume. Please try again.");
                return;
            }
            markCopied(2);
            alert(
                body?.alreadyCopied
                    ? "A Medical copy of this resume already exists. Open the Medical resume list to see it."
                    : body?.noop
                        ? "This resume is already a Medical resume, so nothing was copied."
                        : "Medical resume saved go to Medical resume session  to see it."
            );
        } catch (error) {
            alert("Error saving to medical resume. Please try again.");
            console.error("Error saving to medical resume:", error);
        }
    };

    /**
     * Convert the open resume to the 3-PAGE template (V = 3).
     *
     * Same flow as handleV2Resume: creates a COPY at V=3 and leaves the original
     * untouched. The 3-page template uses the medical layout but its PDF must be
     * exactly 3 pages (see utils/medicalPdfPageRule.ts).
     */
    const handleV3Resume = async () => {
        try {
            const apiUrl =
                import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";
            const res = await fetch(`${apiUrl}/api/save-v3-resume`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ id: resume_id || lastSelectedResumeId, version: 3 }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) {
                alert(body?.message || "Error converting to 3-page resume. Please try again.");
                return;
            }
            markCopied(3);
            alert(
                body?.alreadyCopied
                    ? "A 3-Page copy of this resume already exists. Open the 3-Page resume list to see it."
                    : body?.noop
                        ? "This resume is already a 3-Page resume, so nothing was copied."
                        : "3-Page resume created. Open the 3-Page resume list to see it. The original is unchanged."
            );
        } catch (error) {
            alert("Error converting to 3-page resume. Please try again.");
            console.error("Error converting to 3-page resume:", error);
        }
    };

    /**
     * Convert the open resume back to the NORMAL template (V = 0).
     *
     * Counterpart to handleV2Resume. Creates a COPY: the medical original is
     * untouched, so anything already pointing at it keeps working. The new copy
     * is a plain V0 resume, which every surface already handles as the default
     * — editor, preview, PDF export and the extension all need no changes.
     */
    const handleV0Resume = async () => {
        try {
            console.log("Converting to normal resume with ID:", lastSelectedResumeId);
            const apiUrl =
                import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";
            const res = await fetch(`${apiUrl}/api/save-v0-resume`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({ id: resume_id || lastSelectedResumeId, version: 0 }),
            });
            const body = await res.json().catch(() => ({}));
            if (!res.ok) {
                alert(body?.message || "Error converting to normal resume. Please try again.");
                return;
            }
            markCopied(0);
            alert(
                body?.alreadyCopied
                    ? "A Normal copy of this resume already exists. Open the Normal resume list to see it."
                    : body?.noop
                        ? "This resume is already a Normal resume, so nothing was copied."
                        : "Normal resume created. Open the Normal resume list to see it. The medical original is unchanged."
            );
        } catch (error) {
            alert("Error converting to normal resume. Please try again.");
            console.error("Error converting to normal resume:", error);
        }
    };

    const handlePrint = () => {
        const currentData =
            currentResumeView === "optimized" && optimizedData
                ? optimizedData
                : resumeData;
        const filename = generateFilename(currentData);

        // Simple print with instructions
        const shouldPrint = window.confirm(
            `📄 PRINT SETTINGS:\n\n` +
            `• Filename: ${filename}\n` +
            `• Set Margins to "None"\n` +
            `• Disable "Headers and footers"\n` +
            `• Set Scale to 100%\n` +
            `• Use "Save as PDF" for best quality\n\n` +
            `Click OK to print your resume.`
        );

        if (shouldPrint) {
            // Set the document title to the filename for better PDF naming
            const originalTitle = document.title;
            document.title = filename.replace(".pdf", "");

            // Add afterPrint event listener for guidance
            const afterPrint = () => {
                setTimeout(() => {
                    const resumePreviewElement = document.querySelector(
                        "[data-resume-preview]"
                    ) as HTMLElement;
                    if (resumePreviewElement) {
                        const resumeHeight = resumePreviewElement.scrollHeight;
                        const pageHeight = 1056; // Standard letter page height in pixels
                        const maxSinglePageHeight = pageHeight - 50; // Buffer for margins

                        if (resumeHeight > maxSinglePageHeight) {
                            alert(
                                `📄 PRINT COMPLETED\n\n` +
                                `If you got a 2-page PDF instead of 1-page:\n\n` +
                                `Next time, in the print dialog:\n` +
                                `1. Click on "Pages" dropdown\n` +
                                `2. Select "Current" or enter "1"\n` +
                                `3. This ensures you get only the first page\n\n` +
                                `This helps avoid accidentally downloading multi-page resumes for job applications.`
                            );
                        }
                    }
                }, 500);
            };

            window.addEventListener("afterprint", afterPrint);
            window.print();

            // Cleanup
            setTimeout(() => {
                document.title = originalTitle;
                window.removeEventListener("afterprint", afterPrint);
            }, 1000);
        }
    };

    // --- Reset ---
    const handleStartOver = () => {
        if (
            window.confirm(
                "Are you sure you want to start over? This will reset all your data."
            )
        ) {
            localStorage.removeItem("resume-storage");
            resetStore();
            setLoadedName(null);
            setResumeId("");
            loadedEmailRef.current = null;
        }
    };

    const [showNewResumeModal, setShowNewResumeModal] = useState(false);

    const handleNewResume = (type: "normal" | "medical" | "threePage") => {
        setShowNewResumeModal(false);
        localStorage.removeItem("resume-storage");
        localStorage.removeItem("version-storage");
        resetStore();
        clearLastSelectedResume();
        setLoadedName(null);
        setResumeId("");
        setVersion(type === "medical" ? 2 : type === "threePage" ? 3 : 0);
    };

    const getOptimizationChanges = (
        original: typeof initialData,
        optimized: typeof initialData
    ) => {
        const changes = new Set<string>();

        // Compare personal info
        Object.keys(original.personalInfo).forEach((key) => {
            const typedKey = key as keyof typeof original.personalInfo;
            if (typedKey === "profileLinks") {
                if (
                    JSON.stringify(original.personalInfo.profileLinks ?? []) !==
                    JSON.stringify(optimized.personalInfo.profileLinks ?? [])
                ) {
                    changes.add("personalInfo.profileLinks");
                }
            } else if (
                original.personalInfo[typedKey] !==
                optimized.personalInfo[typedKey]
            ) {
                changes.add(`personalInfo.${key}`);
            }
        });

        // Compare summary
        if (original.summary !== optimized.summary) {
            changes.add("summary");
        }

        // Compare work experience
        if (
            JSON.stringify(original.workExperience) !==
            JSON.stringify(optimized.workExperience)
        ) {
            changes.add("workExperience");
        }

        // Compare projects
        if (
            JSON.stringify(original.projects) !==
            JSON.stringify(optimized.projects)
        ) {
            changes.add("projects");
        }

        // Compare leadership
        if (
            JSON.stringify(original.leadership) !==
            JSON.stringify(optimized.leadership)
        ) {
            changes.add("leadership");
        }

        // Compare skills
        if (
            JSON.stringify(original.skills) !== JSON.stringify(optimized.skills)
        ) {
            changes.add("skills");
        }

        // Compare education
        if (
            JSON.stringify(original.education) !==
            JSON.stringify(optimized.education)
        ) {
            changes.add("education");
        }

        if (
            JSON.stringify(original.publications) !==
            JSON.stringify(optimized.publications)
        ) {
            changes.add("publications");
        }

        return changes;
    };

    const updateOptimizedPersonalInfo = (field: string, value: string) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        personalInfo: {
                            ...prev.personalInfo,
                            [field]: value,
                        },
                    }
                    : null
            );
        }
    };

    const updateOptimizedProfileLinks = (links: { id: string; label: string; url: string }[]) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        personalInfo: {
                            ...prev.personalInfo,
                            profileLinks: links,
                        },
                    }
                    : null
            );
        }
    };

    const updateOptimizedLeadership = (data: LeadershipItem[]) => {
        if (optimizedData) {
            setOptimizedData((prev) =>
                prev
                    ? {
                        ...prev,
                        leadership: data,
                    }
                    : null
            );
        }
    };

    const autoSaveChangesToDashboard = async (originalData: any, optimizedData: any) => {
        try {
            const apiUrl =
                import.meta.env.VITE_API_BASE_URL || "http://localhost:5000";

            // Get only changed fields
            const getChangedFieldsOnly = () => {
                const startingContent: any = {};
                const finalChanges: any = {};

                // Personal Info - only changed fields
                const personalInfoChanged = Object.keys(
                    originalData.personalInfo
                ).filter(
                    (key) => {
                        if (key === "profileLinks") {
                            return (
                                JSON.stringify(originalData.personalInfo.profileLinks ?? []) !==
                                JSON.stringify(optimizedData.personalInfo.profileLinks ?? [])
                            );
                        }
                        return (
                            originalData.personalInfo[
                                key as keyof typeof originalData.personalInfo
                            ] !==
                            optimizedData.personalInfo[
                                key as keyof typeof optimizedData.personalInfo
                            ]
                        );
                    }
                );

                if (personalInfoChanged.length > 0) {
                    startingContent.personalInfo = {};
                    finalChanges.personalInfo = {};
                    personalInfoChanged.forEach((key) => {
                        const typedKey = key as keyof typeof originalData.personalInfo;
                        startingContent.personalInfo[key] =
                            originalData.personalInfo[typedKey];
                        finalChanges.personalInfo[key] =
                            optimizedData.personalInfo[typedKey];
                    });
                }

                // Summary - only if changed
                if (originalData.summary !== optimizedData.summary) {
                    startingContent.summary = originalData.summary;
                    finalChanges.summary = optimizedData.summary;
                }

                // Work Experience - only changed items
                const changedWorkExp = originalData.workExperience
                    .map((orig: any, idx: number) => {
                        const opt = optimizedData.workExperience[idx];
                        if (!opt) return null;

                        const changes: any = {};
                        const originals: any = {};
                        let hasChanges = false;

                        ["position", "company", "duration", "location", "roleType"].forEach((field) => {
                            if (orig[field] !== opt[field]) {
                                originals[field] = orig[field];
                                changes[field] = opt[field];
                                hasChanges = true;
                            }
                        });

                        if (JSON.stringify(orig.responsibilities) !== JSON.stringify(opt.responsibilities)) {
                            originals.responsibilities = [...orig.responsibilities];
                            changes.responsibilities = [...opt.responsibilities];
                            hasChanges = true;
                        }

                        if (hasChanges) {
                            return {
                                id: orig.id,
                                original: originals,
                                optimized: changes,
                            };
                        }
                        return null;
                    })
                    .filter(Boolean);

                if (changedWorkExp.length > 0) {
                    startingContent.workExperience = changedWorkExp.map((item: any) => ({
                        id: item.id,
                        ...item.original,
                    }));
                    finalChanges.workExperience = changedWorkExp.map((item: any) => ({
                        id: item.id,
                        ...item.optimized,
                    }));
                }

                // Projects - only changed items
                const changedProjects = originalData.projects
                    .map((orig: any, idx: number) => {
                        const opt = optimizedData.projects[idx];
                        if (!opt) return null;

                        const changes: any = {};
                        const originals: any = {};
                        let hasChanges = false;

                        ["position", "company", "duration", "location", "roleType"].forEach((field) => {
                            if (orig[field] !== opt[field]) {
                                originals[field] = orig[field];
                                changes[field] = opt[field];
                                hasChanges = true;
                            }
                        });

                        if (JSON.stringify(orig.responsibilities) !== JSON.stringify(opt.responsibilities)) {
                            originals.responsibilities = [...orig.responsibilities];
                            changes.responsibilities = [...opt.responsibilities];
                            hasChanges = true;
                        }

                        if (hasChanges) {
                            return {
                                id: orig.id,
                                original: originals,
                                optimized: changes,
                            };
                        }
                        return null;
                    })
                    .filter(Boolean);

                if (changedProjects.length > 0) {
                    startingContent.projects = changedProjects.map((item: any) => ({
                        id: item.id,
                        ...item.original,
                    }));
                    finalChanges.projects = changedProjects.map((item: any) => ({
                        id: item.id,
                        ...item.optimized,
                    }));
                }

                // Skills - only changed categories
                const changedSkills = originalData.skills
                    .map((orig: any, idx: number) => {
                        const opt = optimizedData.skills[idx];
                        if (!opt) return null;

                        if (orig.category !== opt.category || orig.skills !== opt.skills) {
                            return {
                                id: orig.id,
                                original: {
                                    category: orig.category,
                                    skills: orig.skills,
                                },
                                optimized: {
                                    category: opt.category,
                                    skills: opt.skills,
                                },
                            };
                        }
                        return null;
                    })
                    .filter(Boolean);

                if (changedSkills.length > 0) {
                    startingContent.skills = changedSkills.map((item: any) => ({
                        id: item.id,
                        ...item.original,
                    }));
                    finalChanges.skills = changedSkills.map((item: any) => ({
                        id: item.id,
                        ...item.optimized,
                    }));
                }

                // Leadership - only changed items
                const changedLeadership = originalData.leadership
                    .map((orig: any, idx: number) => {
                        const opt = optimizedData.leadership[idx];
                        if (!opt) return null;

                        if (orig.title !== opt.title || orig.organization !== opt.organization) {
                            return {
                                id: orig.id,
                                original: {
                                    title: orig.title,
                                    organization: orig.organization,
                                },
                                optimized: {
                                    title: opt.title,
                                    organization: opt.organization,
                                },
                            };
                        }
                        return null;
                    })
                    .filter(Boolean);

                if (changedLeadership.length > 0) {
                    startingContent.leadership = changedLeadership.map((item: any) => ({
                        id: item.id,
                        ...item.original,
                    }));
                    finalChanges.leadership = changedLeadership.map((item: any) => ({
                        id: item.id,
                        ...item.optimized,
                    }));
                }

                // Education - only changed items
                const changedEducation = originalData.education
                    .map((orig: any, idx: number) => {
                        const opt = optimizedData.education[idx];
                        if (!opt) return null;

                        const fields = ["institution", "location", "degree", "field", "additionalInfo"];
                        const hasChanges = fields.some((field) => orig[field] !== opt[field]);

                        if (hasChanges) {
                            const originals: any = {};
                            const changes: any = {};

                            fields.forEach((field) => {
                                if (orig[field] !== opt[field]) {
                                    originals[field] = orig[field];
                                    changes[field] = opt[field];
                                }
                            });

                            return {
                                id: orig.id,
                                original: originals,
                                optimized: changes,
                            };
                        }
                        return null;
                    })
                    .filter(Boolean);

                if (changedEducation.length > 0) {
                    startingContent.education = changedEducation.map((item: any) => ({
                        id: item.id,
                        ...item.original,
                    }));
                    finalChanges.education = changedEducation.map((item: any) => ({
                        id: item.id,
                        ...item.optimized,
                    }));
                }

                return { startingContent, finalChanges };
            };

            const { startingContent, finalChanges } = getChangedFieldsOnly();


            delete (startingContent as any).projects;
            delete (finalChanges as any).projects;
            delete (startingContent as any).education;
            delete (finalChanges as any).education;
            delete (startingContent as any).publications;
            delete (finalChanges as any).publications;
            delete (startingContent as any).leadership;
            delete (finalChanges as any).leadership;

            if (!showSummary) {
                delete (startingContent as any).summary;
                delete (finalChanges as any).summary;
            }
            // The rest (projects/leadership/education/publications) are already stripped above

            console.log("Auto-saving changes for job ID:", jobId);


            const optimizedDataForSave = JSON.parse(JSON.stringify(optimizedData));
            delete (optimizedDataForSave as any).projects;
            delete (optimizedDataForSave as any).education;
            delete (optimizedDataForSave as any).publications;
            delete (optimizedDataForSave as any).leadership;

            const response = await fetch(`${apiUrl}/saveChangedSession`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    id: jobId,
                    startingContent: startingContent,
                    finalChanges: finalChanges,
                    optimizedResume: {
                        resumeData: optimizedData,
                        hasResume: true,
                        showSummary: showSummary,
                        showProjects: showProjects,
                        showLeadership: showLeadership,
                        showPublications: showPublications,
                        showCertifications: showCertifications,
                        showSkills: showSkills,
                        showTherapeuticAreas: showTherapeuticAreas,
                        version: versionV,
                        sectionOrder: sectionOrder,
                        // Without this the job copy lost every renamed heading.
                        sectionTitles: sectionTitles || {}
                    }
                }),
            });

            if (response.ok) {
                console.log("Changes auto-saved successfully, now refreshing job data...");

                // After saving successfully, refresh the job from backend
                if (jobId && refreshJobByMongoId) {
                    try {
                        await refreshJobByMongoId(jobId);
                        console.log("Job data refreshed successfully in session storage");
                    } catch (err) {
                        console.error('Error refreshing job in background:', err);
                    }
                }
                return true;
            } else {
                const errorText = await response.text();
                console.error("Failed to auto-save changes:", errorText);
                return false;
            }
        } catch (error) {
            console.error("Error during auto-save:", error);
            return false;
        }
    };

    const handleOptimizeWithAI = async () => {
        if (!jobDescription.trim()) {
            alert("Please enter a job description first.");
            return;
        }

        setIsOptimizing(true);

        try {
            // Get API URL from environment variables
            const prompt = buildResumeOptimizationInstructionPrompt(jobDescription);
            const apiUrl =
                import.meta.env.VITE_API_URL || "https://resume-maker-backend-lf5z.onrender.com";

            const filteredResumeForOptimization: typeof resumeData = {
                ...resumeData,
                summary: showSummary ? resumeData.summary : "",
                projects: showProjects ? resumeData.projects : [],
                leadership: showLeadership ? resumeData.leadership : [],
                // Skills off: not sent to the AI, so it cannot change them.
                skills: showSkills ? resumeData.skills : [],
                publications: showPublications ? (resumeData as any).publications : [],
            } as typeof resumeData;
            // Therapeutic areas and custom sections must never reach the AI —
            // enabled or not, the text stays exactly as the operator wrote it.
            delete (filteredResumeForOptimization as any).therapeuticAreas;
            delete (filteredResumeForOptimization as any).customSections;
            // Certifications are operator-entered facts (title/issuer/optional date),
            // never rewritten by the AI — keep them out of the optimization payload.
            delete (filteredResumeForOptimization as any).certifications;
            const t = convertDoubleHyphenToHyphen(filteredResumeForOptimization.summary);
            // console.log("filteredResumeForOptimization", t);
            const t2 = convertDoubleDashToHyphen(filteredResumeForOptimization.projects.map((project: any) => project.company).join(", "));
            // console.log("filteredResumeForOptimization", t2);

            const response = await fetch(`${apiUrl}/api/optimize-with-gemini`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    resume_data: filteredResumeForOptimization,
                    job_description: prompt + jobDescription,
                }),
            });

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            const optimizedDataResult = await response.json();

            // Check if we got valid optimized data
            if (
                optimizedDataResult &&
                (optimizedDataResult.summary || optimizedDataResult.workExperience)
            ) {
                // Store optimized data temporarily and show comparison view
                const processSkills = (skills: any) => {
                    if (!skills || !Array.isArray(skills)) return skills;
                    return skills.map((skill: any) => ({
                        ...skill,
                        category: skill.category ? skill.category.split(/\s+/).map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ") : skill.category,
                        skills: skill.skills ? skill.skills.split(",").map((s: string) => {
                            const trimmed = s.trim();
                            if (!trimmed) return trimmed;
                            return trimmed.split(/\s+/).map((w: string) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");
                        }).join(", ") : skill.skills
                    }));
                };

                const newOptimizedData = {
                    ...resumeData,

                    summary: showSummary
                        ? optimizedDataResult.summary || resumeData.summary
                        : resumeData.summary,
                    workExperience:
                        optimizedDataResult.workExperience ||
                        resumeData.workExperience,
                    skills: showSkills
                        ? processSkills(optimizedDataResult.skills || resumeData.skills)
                        : resumeData.skills,
                    education: optimizedDataResult.education || resumeData.education,
                    projects: showProjects
                        ? optimizedDataResult.projects || resumeData.projects
                        : resumeData.projects,
                    leadership: showLeadership
                        ? optimizedDataResult.leadership || resumeData.leadership
                        : resumeData.leadership,
                    publications: showPublications
                        ? optimizedDataResult.publications || (resumeData as any).publications
                        : (resumeData as any).publications,
                    // Always the untouched originals — never taken from the AI response.
                    therapeuticAreas: (resumeData as any).therapeuticAreas || "",
                    customSections: (resumeData as any).customSections || [],
                    // Untouched originals — certifications are never AI-generated.
                    certifications: (resumeData as any).certifications || [],
                } as typeof resumeData;

                setOptimizedData(newOptimizedData);
                setCurrentResumeView("optimized"); // Automatically switch to optimized view

                // Update job in session storage to reflect changes immediately
                if (jobId) {
                    updateJob(jobId, {
                        updatedAt: new Date().toISOString()
                    });
                    console.log("Updated job in session storage to trigger re-render");
                }


                const saveSuccess = await autoSaveChangesToDashboard(resumeData, newOptimizedData);

                if (saveSuccess) {
                    alert(
                        'AI optimization complete and changes saved to dashboard! Check the "Optimized Resume" tab to see and edit the enhanced content.'
                    );
                } else {
                    alert(
                        'AI optimization falled!. Please try again.'
                    );
                }
            } else {
                alert(
                    "AI optimization failed. Please try again or edit your resume content manually."
                );

            }
        } catch (error) {
            console.error("Error optimizing resume:", error);
            alert("Error optimizing resume: " + error);

        } finally {
            setIsOptimizing(false);
        }
    };

    const [showModal, setShowModal] = useState(false);
    const [modalVersion, setModalVersion] = useState<number | undefined>(undefined);

    // Show loading state during initialization
    if (isInitializing) {
        return (
            <div className="min-h-screen bg-gray-50 flex items-center justify-center">
                <div className="text-center">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
                    <p className="text-gray-600">Loading...</p>
                </div>
            </div>
        );
    }

    // Render based on current view
    if (authView === "login") {
        return <Login onLogin={handleLogin} />;
    }

    if (authView === "admin") {
        return (
            <AdminDashboard
                token={token}
                onLogout={handleLogout}
                onSwitchToResumeBuilder={switchToResumeBuilder}
            />
        );
    }

    return (
        <>
            <div className="min-h-screen bg-gray-50">
                <header className="bg-white shadow-sm border-b no-print">
                    <div className="max-w-7xl mx-auto px-4 py-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h1 className="text-2xl font-bold text-gray-900">
                                    Professional Resume Builder Portal
                                </h1>
                                <p className="text-gray-600 mt-1">
                                    Edit sections on the left, see live preview
                                    on the right
                                </p>
                                <div className="text-sm text-blue-600 mt-1 font-medium">
                                    📄 File:{" "}
                                    {generateFilename(
                                        currentResumeView === "optimized" &&
                                            optimizedData
                                            ? optimizedData
                                            : resumeData
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center space-x-4">
                                {/* User Info */}
                                <div className="flex items-center space-x-2 px-3 py-2 bg-gray-100 rounded-lg">
                                    <span className="text-sm text-gray-600">
                                        Welcome,
                                    </span>
                                    <span className="text-sm font-medium text-gray-900">
                                        {userRole === "admin"
                                            ? "Admin"
                                            : "User"}
                                    </span>
                                    <button
                                        onClick={handleLogout}
                                        className="text-sm text-red-600 hover:text-red-800 transition-colors"
                                    >
                                        Logout
                                    </button>
                                </div>

                                {/* Go Back to Dashboard Button - Only for Admin */}
                                {userRole === "admin" && (
                                    <button
                                        onClick={() => setAuthView("admin")}
                                        className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-purple-600 text-white hover:bg-purple-700 flex items-center gap-2"
                                    >
                                        <svg
                                            className="h-4 w-4"
                                            fill="none"
                                            stroke="currentColor"
                                            viewBox="0 0 24 24"
                                        >
                                            <path
                                                strokeLinecap="round"
                                                strokeLinejoin="round"
                                                strokeWidth={2}
                                                d="M15 19l-7-7 7-7"
                                            />
                                        </svg>
                                        Dashboard
                                    </button>
                                )}

                                {/* View Changes Toggle - Only show when optimized data exists and user is on optimized view */}
                                {optimizedData &&
                                    currentResumeView === "optimized" && (
                                        <button
                                            onClick={() =>
                                                setShowChanges(!showChanges)
                                            }
                                            className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${showChanges
                                                    ? "bg-yellow-100 text-yellow-800 border border-yellow-300"
                                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                                }`}
                                        >
                                            {showChanges
                                                ? " Hide Changes"
                                                : " View Changes"}
                                        </button>
                                    )}

                                {/* Navigation Buttons */}
                                <nav className="flex space-x-4">
                                    {userRole === "admin" && (
                                        <>
                                            {/* <button
                                                onClick={() => {
                                                    setVersion(1);
                                                    setShowModal(true);
                                                }}
                                                className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-orange-600 text-white hover:bg-orange-700"
                                            >
                                                All resume V1
                                            </button> */}
                                            <button
                                                onClick={() => {
                                                    // Set modal version to 2 for medical resumes, but don't change current version
                                                    setModalVersion(2);
                                                    setShowModal(true);
                                                }}
                                                className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-orange-600 text-white hover:bg-orange-700"
                                            >
                                                Medical resumes
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setModalVersion(3);
                                                    setShowModal(true);
                                                }}
                                                className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-orange-600 text-white hover:bg-orange-700"
                                            >
                                                3-Page resumes
                                            </button>
                                        </>
                                    )}

                                    {/* All Resumes Button */}
                                    <button
                                        onClick={() => {
                                            setModalVersion(0);
                                            setShowModal(true);
                                        }}
                                        className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-orange-600 text-white hover:bg-orange-700"
                                    >
                                        All resumes
                                    </button>

                                    {/* New Resume Button in nav */}
                                    <button
                                        onClick={() => setShowNewResumeModal(true)}
                                        className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-indigo-600 text-white hover:bg-indigo-700 flex items-center gap-1"
                                    >
                                        <Plus size={15} />
                                        New Resume
                                    </button>

                                    {/* Copy / Paste JSON */}
                                    <button
                                        type="button"
                                        onClick={handleCopyJson}
                                        aria-live="polite"
                                        className={`px-4 py-2 rounded-md text-sm font-medium transition-colors flex items-center gap-1 ${copyState === "copied"
                                                ? "bg-green-600 text-white"
                                                : copyState === "error"
                                                    ? "bg-red-600 text-white"
                                                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                            }`}
                                    >
                                        {copyState === "copied" ? <Check size={15} /> : <Copy size={15} />}
                                        {copyState === "copied"
                                            ? "Copied!"
                                            : copyState === "error"
                                                ? "Copy failed, try again"
                                                : "Copy JSON"}
                                    </button>
                                    {isEditingUnlocked && (
                                        <button
                                            type="button"
                                            onClick={() => setShowJsonModal(true)}
                                            className="px-4 py-2 rounded-md text-sm font-medium transition-colors bg-gray-100 text-gray-700 hover:bg-gray-200 flex items-center gap-1"
                                        >
                                            <ClipboardPaste size={15} />
                                            Paste JSON
                                        </button>
                                    )}
                                    <ResumeSelectorModal
                                        open={showModal}
                                        onClose={() => {
                                            // Simply close modal without changing version
                                            setShowModal(false);
                                            setModalVersion(undefined);
                                            setCurrentResumeView("editor");
                                        }}
                                        onSelect={(
                                            resume: ResumeDataType & {
                                                checkboxStates?: any;
                                                V?: number;
                                                resumeId?: string;
                                                _id?: string;
                                            }
                                        ) => {
                                            setResumeData(resume);
                                            setBaseResume(resume);
                                            checkLoadedResumeData(resume);
                                            lockAllSections();
                                            setShowModal(false);
                                            if (userRole === "admin") {
                                                checkAdminAndUnlock();
                                            }

                                            console.log("Resume V field:", resume.V);
                                            // Only change version when a resume is actually selected
                                            if (resume.V !== undefined) {
                                                setVersion(resume.V);
                                                console.log("Set versionV to:", resume.V);
                                            }

                                            // Update resume ID in store if available
                                            const resumeIdToUse = resume.resumeId || (resume as any)._id;
                                            if (resumeIdToUse) {
                                                setResumeId(resumeIdToUse);
                                                setLastSelectedResume(resume, resumeIdToUse);
                                            } else {
                                                setResumeId("");
                                            }
                                            setLoadedName(resume.personalInfo?.name?.trim() ?? null);

                                            setCurrentResumeView("editor");
                                            
                                            // Clear modal version after selection
                                            setModalVersion(undefined);
                                        }}
                                        version={modalVersion}
                                    />

                                    {/* Other nav buttons */}
                                    <button
                                        onClick={() => {
                                            setCurrentResumeView("editor");
                                            setShowChanges(false);
                                        }}
                                        className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${currentResumeView === "editor"
                                                ? "bg-blue-600 text-white"
                                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                            }`}
                                    >
                                        Resume Editor
                                    </button>

                                    <button
                                        onClick={() => {
                                            setCurrentResumeView(
                                                optimizedData
                                                    ? "optimized"
                                                    : "changes"
                                            );
                                            if (!optimizedData)
                                                setShowChanges(false);
                                        }}
                                        className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${currentResumeView === "optimized" ||
                                                currentResumeView === "changes"
                                                ? "bg-blue-600 text-white"
                                                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                                            }`}
                                    >
                                        {optimizedData
                                            ? "Optimized Resume"
                                            : "Changes Made"}
                                    </button>
                                </nav>
                            </div>
                        </div>
                    </div>
                </header>

                <div className="max-w-7xl mx-auto px-4 py-6">
                    {currentResumeView === "editor" ? (
                        /* Normal Edit View */
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Left Side - Edit Sections */}
                            <div className="space-y-6 bg-white rounded-lg shadow-sm p-6 h-fit max-h-[800px] overflow-y-auto no-print">
                                {/* Personal Information Section */}
                                <LockedSection
                                    isLocked={!isPersonalInfoEditable}
                                    sectionName="Resume is locked"
                                >
                                    <PersonalInfo
                                        data={resumeData.personalInfo}
                                        onChange={updatePersonalInfo}
                                        onProfileLinksChange={updateProfileLinks}
                                    />

                                    {/* Draggable Sections */}
                                    {(() => {
                                        const definitions = [
                                            {
                                                id: "summary",
                                                title: "Summary",
                                                component: showSummary ? (
                                                    <Summary
                                                        data={resumeData.summary}
                                                        onChange={updateSummary}
                                                    />
                                                ) : <div className="text-gray-500 italic">Summary section is disabled</div>,
                                                isEnabled: showSummary,
                                                onToggle: (enabled: boolean) => setShowSummary(enabled),
                                                showToggle: true,
                                            },
                                            {
                                                id: "workExperience",
                                                title: "Work Experience",
                                                component: (
                                                    <WorkExperience
                                                        data={resumeData.workExperience}
                                                        onChange={updateWorkExperience}
                                                    />
                                                ),
                                                isEnabled: true,
                                                showToggle: false,
                                            },
                                            {
                                                id: "projects",
                                                title: "Projects",
                                                component: showProjects ? (
                                                    <Projects
                                                        data={resumeData.projects}
                                                        onChange={updateProjects}
                                                    />
                                                ) : <div className="text-gray-500 italic">Projects section is disabled</div>,
                                                isEnabled: showProjects,
                                                onToggle: (enabled: boolean) => setShowProjects(enabled),
                                                showToggle: true,
                                            },
                                            {
                                                id: "leadership",
                                                // Custom heading overrides the default. Falls back to the
                                                // hard-coded label so unrenamed resumes look unchanged.
                                                title: sectionTitles?.leadership || "Leadership & Achievements",
                                                component: showLeadership ? (
                                                    <Leadership
                                                        data={resumeData.leadership}
                                                        onChange={updateLeadership}
                                                    />
                                                ) : <div className="text-gray-500 italic">Leadership section is disabled</div>,
                                                isEnabled: showLeadership,
                                                onToggle: (enabled: boolean) => setShowLeadership(enabled),
                                                showToggle: true,
                                                onTitleChange: (v: string) => setSectionTitle("leadership", v),
                                            },
                                            {
                                                id: "skills",
                                                title: "Skills",
                                                component: showSkills ? (
                                                    <Skills
                                                        data={resumeData.skills}
                                                        onChange={updateSkills}
                                                    />
                                                ) : <div className="text-gray-500 italic">Skills section is disabled</div>,
                                                isEnabled: showSkills,
                                                onToggle: (enabled: boolean) => setShowSkills(enabled),
                                                showToggle: true,
                                            },
                                            {
                                                id: "education",
                                                title: "Education",
                                                component: (
                                                    <Education
                                                        data={resumeData.education}
                                                        onChange={updateEducation}
                                                    />
                                                ),
                                                isEnabled: true,
                                                showToggle: false,
                                            },
                                            {
                                                id: "publications",
                                                title: "Publications",
                                                component: showPublications ? (
                                                    <Publications
                                                        data={resumeData.publications}
                                                        onChange={updatePublications}
                                                    />
                                                ) : <div className="text-gray-500 italic">Enable Publications above to edit</div>,
                                                isEnabled: showPublications,
                                                onToggle: (enabled: boolean) => setShowPublications(enabled),
                                                showToggle: true,
                                            },
                                            {
                                                id: "certifications",
                                                title: "Certifications",
                                                component: showCertifications ? (
                                                    <Certifications
                                                        data={(resumeData as any).certifications || []}
                                                        onChange={updateCertifications}
                                                    />
                                                ) : <div className="text-gray-500 italic">Enable Certifications above to edit</div>,
                                                isEnabled: showCertifications,
                                                onToggle: (enabled: boolean) => setShowCertifications(enabled),
                                                showToggle: true,
                                            },
                                            // Medical template only — plain text, never AI-optimized
                                            ...((versionV === 2 || versionV === 3) ? [{
                                                id: "therapeuticAreas",
                                                title: sectionTitles?.therapeuticAreas || "Therapeutic Areas",
                                                component: showTherapeuticAreas ? (
                                                    <TherapeuticAreas
                                                        data={resumeData.therapeuticAreas || ""}
                                                        onChange={updateTherapeuticAreas}
                                                    />
                                                ) : <div className="text-gray-500 italic">Therapeutic Areas section is disabled</div>,
                                                isEnabled: showTherapeuticAreas,
                                                onToggle: (enabled: boolean) => setShowTherapeuticAreas(enabled),
                                                showToggle: true,
                                                onTitleChange: (v: string) => setSectionTitle("therapeuticAreas", v),
                                            }] : []),
                                            // Operator-defined custom sections — plain text, never AI-optimized
                                            ...(resumeData.customSections || []).map((cs) => ({
                                                id: `custom:${cs.id}`,
                                                title: cs.title || "Custom Section",
                                                component: (
                                                    <CustomSectionEditor
                                                        section={cs}
                                                        onChange={(next) => updateCustomSection(cs.id, next)}
                                                        onRemove={() => removeCustomSection(cs.id)}
                                                    />
                                                ),
                                                isEnabled: cs.enabled,
                                                onToggle: (enabled: boolean) => setCustomSectionEnabled(cs.id, enabled),
                                                showToggle: true,
                                            })),
                                        ];
                                        const order = sectionOrder.filter((id) => id !== "personalInfo");
                                        // A resume saved before certifications existed has no
                                        // "certifications" in its stored order, so the toggle card
                                        // would never render. Surface it next to publications.
                                        if (!order.includes("certifications")) {
                                            const pubIdx = order.indexOf("publications");
                                            if (pubIdx >= 0) order.splice(pubIdx + 1, 0, "certifications");
                                            else order.push("certifications");
                                        }
                                        const ordered = order
                                            .map((id) => definitions.find((d) => d.id === id))
                                            .filter(Boolean) as any[];
                                        return (
                                            <DraggableSections
                                                sections={ordered}
                                                onSectionOrderChange={setSectionOrder}
                                            />
                                        );
                                    })()}

                                    {/* New sections land at the end of the order; drag to reposition */}
                                    <button
                                        type="button"
                                        onClick={addCustomSection}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-3 border-2 border-dashed border-gray-300 text-gray-600 rounded-md hover:border-blue-400 hover:text-blue-600 transition-colors font-medium"
                                    >
                                        <Plus size={18} />
                                        Add Custom Section
                                    </button>

                                    {/* Save Button - Also lock this */}

                                    <button
                                        onClick={() => handleSave()}
                                        className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md transition-colors font-medium ${isSaved
                                                ? "bg-green-600 text-white"
                                                : "bg-blue-600 text-white hover:bg-blue-700"
                                            }`}
                                    >
                                        {isSaved ? (
                                            <Check size={18} />
                                        ) : (
                                            <Save size={18} />
                                        )}
                                        {isSaved ? "Saved!" : "Save Resume"}
                                    </button>
                                    {!isSaved && (
                                        <p className="text-xs text-gray-500 text-center">
                                            Save your progress to keep data
                                            after refresh
                                        </p>
                                    )}
                                    <div role="status" aria-live="polite">
                                        {autoLinkNotice && (
                                            <p
                                                className={`text-xs text-center rounded-md px-3 py-2 ${
                                                    autoLinkNotice.tone === "success"
                                                        ? "bg-green-50 text-green-800"
                                                        : autoLinkNotice.tone === "warning"
                                                            ? "bg-amber-50 text-amber-800"
                                                            : "bg-gray-100 text-gray-700"
                                                }`}
                                            >
                                                {autoLinkNotice.text}
                                            </p>
                                        )}
                                    </div>

                                    {/* Admin-only Unlock Key Editor */}
                                    <AccessKeyEditor />

                                    {/* New Resume Button */}
                                    <button
                                        onClick={() => setShowNewResumeModal(true)}
                                        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-indigo-600 text-white rounded-md hover:bg-indigo-700 transition-colors font-medium mt-2"
                                    >
                                        <Plus size={18} />
                                        New Resume
                                    </button>

                                    {/* Template conversions */}
                                    <div className="flex flex-col gap-2 mt-2">
                                        {(versionV === 0 || versionV === 3) && (
                                            <button
                                                onClick={handleV2Resume}
                                                disabled={hasCopyAt(2)}
                                                title={hasCopyAt(2) ? "A Medical copy has already been created" : "Create a Medical copy of this resume"}
                                                className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md transition-colors font-medium ${
                                                    hasCopyAt(2) ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "bg-green-600 text-white hover:bg-green-700"
                                                }`}
                                            >
                                                <LucideSaveAll size={18} />
                                                Convert to Medical Resume
                                                {hasCopyAt(2) && <span className="text-xs font-normal">(created)</span>}
                                            </button>
                                        )}
                                        {(versionV === 0 || versionV === 2) && (
                                            <button
                                                onClick={handleV3Resume}
                                                disabled={hasCopyAt(3)}
                                                title={hasCopyAt(3) ? "A 3-Page copy has already been created" : "Create a 3-Page copy of this resume"}
                                                className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md transition-colors font-medium ${
                                                    hasCopyAt(3) ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "bg-purple-600 text-white hover:bg-purple-700"
                                                }`}
                                            >
                                                <LucideSaveAll size={18} />
                                                Convert to 3-Page Resume
                                                {hasCopyAt(3) && <span className="text-xs font-normal">(created)</span>}
                                            </button>
                                        )}
                                        {(versionV === 2 || versionV === 3) && (
                                            <button
                                                onClick={handleV0Resume}
                                                disabled={hasCopyAt(0)}
                                                title={hasCopyAt(0) ? "A Normal copy has already been created" : "Create a Normal copy of this resume"}
                                                className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md transition-colors font-medium ${
                                                    hasCopyAt(0) ? "bg-gray-200 text-gray-400 cursor-not-allowed" : "bg-blue-600 text-white hover:bg-blue-700"
                                                }`}
                                            >
                                                <LucideSaveAll size={18} />
                                                Convert to Normal Resume
                                                {hasCopyAt(0) && <span className="text-xs font-normal">(created)</span>}
                                            </button>
                                        )}
                                        <p className="text-xs text-gray-500 text-center">
                                            Creates a copy at the other template. Original is unchanged.
                                        </p>
                                    </div>
                                </LockedSection>

                                {/* Job Description Input - This stays UNLOCKED */}
                                <div className="space-y-4 border-t border-gray-200 pt-6">
                                    <h3 className="text-lg font-semibold text-gray-800">
                                        AI Resume Optimization
                                    </h3>
                                    <div>
                                        <label className="block text-sm font-medium text-gray-700 mb-1">
                                            Job Description
                                        </label>
                                        <textarea
                                            value={jobDescription}
                                            onChange={(e) =>
                                                setJobDescription(
                                                    e.target.value
                                                )
                                            }
                                            rows={6}
                                            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                                            placeholder="Paste the job description here to optimize your resume for this specific role..."
                                        />
                                        <p className="text-xs text-gray-500 mt-1">
                                            AI will analyze this job description
                                            and optimize your resume content to
                                            better match the requirements.
                                        </p>
                                    </div>

                                    {/* Optimize Button - Also stays UNLOCKED */}
                                    <button
                                        onClick={() => {
                                            // Warning modal completely disabled - always proceed to optimization
                                            setShowOptimizeConfirmation(true);

                                            // COMMENTED OUT: Resume mismatch warning modal
                                            // if (assignedResumeId && typeof assignedResumeId === 'string' && assignedResumeId.trim() !== '') {
                                            //     const currentResumeId = resume_id || lastSelectedResumeId;
                                            //     if (currentResumeId && assignedResumeId !== currentResumeId) {
                                            //         setShowResumeMismatchWarning(true);
                                            //         return;
                                            //     }
                                            // }
                                        }}
                                        disabled={
                                            isOptimizing ||
                                            !jobDescription.trim()
                                        }
                                        className={`w-full flex items-center justify-center gap-2 px-4 py-3 rounded-md transition-colors font-medium ${isOptimizing ||
                                                !jobDescription.trim()
                                                ? "bg-gray-400 text-white cursor-not-allowed"
                                                : "bg-purple-600 text-white hover:bg-purple-700"
                                            }`}
                                    >
                                        {isOptimizing ? (
                                            <>
                                                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white">
                                                    {" "}
                                                </div>
                                                Optimizing...
                                            </>
                                        ) : (
                                            <>
                                                <svg
                                                    className="w-4 h-4"
                                                    fill="none"
                                                    stroke="currentColor"
                                                    viewBox="0 0 24 24"
                                                >
                                                    <path
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        strokeWidth={2}
                                                        d="M13 10V3L4 14h7v7l9-11h-7z"
                                                    />
                                                </svg>
                                                Optimize
                                            </>
                                        )}
                                    </button>
                                    {!jobDescription.trim() && (
                                        <p className="text-xs text-gray-500 text-center">
                                            Enter a job description to enable AI
                                            optimization
                                        </p>
                                    )}

                                    {/* Job Details Display */}
                                    {jobTitle && companyName && (
                                        <div className="mt-4 p-3 bg-gray-50 rounded-md text-center">
                                            <p className="text-sm text-gray-700 mb-2 font-bold">
                                                Optimizing for {resumeData.personalInfo?.name || "Unknown"}
                                            </p>
                                            <p className="text-sm text-gray-600 mb-1 font-bold">at</p>
                                            <p className="text-sm text-gray-700 font-bold">
                                                <span className="font-medium">Role:</span> {jobTitle}
                                            </p>
                                            <p className="text-sm text-gray-700 font-bold">
                                                <span className="font-medium">Company:</span> {companyName}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Right Side - Live Preview */}
                            <div className="lg:sticky lg:top-6 h-fit no-print">
                                <div className="bg-white rounded-lg shadow-sm p-4">
                                    <div className="flex items-center justify-between mb-4">
                                        <h2 className="text-lg font-semibold text-gray-800">
                                            {userRole === "admin"
                                                ? "Resume Preview (Admin View)"
                                                : "Live Resume Preview"}
                                        </h2>
                                        {(versionV === 2 || versionV === 3) && (
                                            <button
                                                onClick={handlePrint}
                                                // style={{ display: "none" }}
                                                className="px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 transition-colors text-sm"
                                            >
                                                Print Resume
                                            </button>
                                        )}
                                    </div>
                                    {versionV === 0 ? (
                                        <ResumePreview
                                            data={resumeData}
                                            showLeadership={showLeadership}
 showSkills={showSkills}
                                            showProjects={showProjects}
                                            showSummary={showSummary}
                                            showPublications={showPublications}
                                            showCertifications={showCertifications}
                                            showChanges={userRole !== "admin"}
                                            changedFields={
                                                userRole === "admin"
                                                    ? new Set()
                                                    : changedFields
                                            }
                                            showPrintButtons={isOptimizeRoute}
                                            sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                        />
                                    ) : null}

                                    {versionV === 1 ? (
                                        <ResumePreview
                                            data={resumeData}
                                            showLeadership={showLeadership}
 showSkills={showSkills}
                                            showProjects={showProjects}
                                            showSummary={showSummary}
                                            showPublications={showPublications}
                                            showCertifications={showCertifications}
                                            showChanges={userRole !== "admin"}
                                            changedFields={
                                                userRole === "admin"
                                                    ? new Set()
                                                    : changedFields
                                            }
                                            showPrintButtons={isOptimizeRoute}
                                            sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                        />
                                    ) : null}

                                    {(versionV === 2 || versionV === 3) ? (
                                        <ResumePreviewMedical
 requiredPages={versionV === 3 ? 3 : 2}
                                            data={resumeData}
                                            showLeadership={showLeadership}
 showSkills={showSkills}
                                            showProjects={showProjects}
                                            showSummary={showSummary}
                                            showPublications={showPublications}
                                            showCertifications={showCertifications}
                                            showTherapeuticAreas={showTherapeuticAreas}
                                            showChanges={userRole !== "admin"}
                                            changedFields={
                                                userRole === "admin"
                                                    ? new Set()
                                                    : changedFields
                                            }
                                            sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                        />
                                    ) : null}
                                    {/* <ResumePreview
                                        data={resumeData}
                                        showLeadership={showLeadership}
 showSkills={showSkills}
                                        showProjects={showProjects}
                                        showSummary={showSummary}
                                        showChanges={userRole !== "admin"}
                                        changedFields={
                                            userRole === "admin"
                                                ? new Set()
                                                : changedFields
                                        }
                                    /> */}
                                </div>
                            </div>
                        </div>
                    ) : currentResumeView === "optimized" ? (
                        /* Optimized Resume Editor View */
                        <div className="space-y-6">
                            {showChanges ? (
                                /* Show detailed comparison */
                                <ChangesComparison
                                    originalData={resumeData}
                                    optimizedData={optimizedData!}
                                    changedFields={getOptimizationChanges(
                                        resumeData,
                                        optimizedData!
                                    )}
                                />
                            ) : (
                                /* Show normal optimized resume editor */
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    {/* Left Side - Edit Optimized Sections */}
                                    <div className="space-y-6 bg-white rounded-lg shadow-sm p-6 h-fit max-h-[800px] overflow-y-auto no-print">
                                        <div className="border-b border-gray-200 pb-4 mb-6">
                                            <h2 className="text-xl font-semibold text-gray-800">
                                                Edit Optimized Resume
                                            </h2>
                                            <p className="text-gray-600 mt-1">
                                                Make adjustments to your AI -
                                                optimized content
                                            </p>
                                        </div>
                                        {/* todo : do it now : hide it */}
                                        {optimizedData && (
                                            <>
                                                <LockedSection
                                                    isLocked={!isEditingUnlocked}
                                                    sectionName="Editable session "
                                                >
                                                    <PersonalInfo
                                                        data={optimizedData.personalInfo}
                                                        onChange={updateOptimizedPersonalInfo}
                                                        onProfileLinksChange={updateOptimizedProfileLinks}
                                                    />
                                                    {(() => {
                                                        const definitions = [
                                                            {
                                                                id: "summary",
                                                                title: "Summary",
                                                                component: (
                                                                    <Summary
                                                                        data={optimizedData.summary}
                                                                        onChange={updateOptimizedSummary}
                                                                    />
                                                                ),
                                                                isEnabled: true,
                                                                showToggle: false,
                                                            },
                                                            {
                                                                id: "workExperience",
                                                                title: "Work Experience",
                                                                component: (
                                                                    <WorkExperience
                                                                        data={optimizedData.workExperience}
                                                                        onChange={updateOptimizedWorkExperience}
                                                                    />
                                                                ),
                                                                isEnabled: true,
                                                                showToggle: false,
                                                            },
                                                            {
                                                                id: "projects",
                                                                title: "Projects",
                                                                component: showProjects ? (
                                                                    <Projects
                                                                        data={optimizedData.projects}
                                                                        onChange={updateOptimizedProjects}
                                                                    />
                                                                ) : <div className="text-gray-500 italic">Projects section is disabled</div>,
                                                                isEnabled: showProjects,
                                                                onToggle: (enabled: boolean) => setShowProjects(enabled),
                                                                showToggle: true,
                                                            },
                                                            {
                                                                id: "leadership",
                                                                title: sectionTitles?.leadership || "Leadership & Achievements",
                                                                component: showLeadership ? (
                                                                    <Leadership
                                                                        data={optimizedData.leadership}
                                                                        onChange={updateOptimizedLeadership}
                                                                    />
                                                                ) : <div className="text-gray-500 italic">Leadership section is disabled</div>,
                                                                isEnabled: showLeadership,
                                                                onToggle: (enabled: boolean) => setShowLeadership(enabled),
                                                                showToggle: true,
                                                                onTitleChange: (v: string) => setSectionTitle("leadership", v),
                                                            },
                                                            {
                                                                id: "skills",
                                                                title: "Skills",
                                                                component: showSkills ? (
                                                                    <Skills
                                                                        data={optimizedData.skills}
                                                                        onChange={updateOptimizedSkills}
                                                                    />
                                                                ) : <div className="text-gray-500 italic">Skills section is disabled</div>,
                                                                isEnabled: showSkills,
                                                                onToggle: (enabled: boolean) => setShowSkills(enabled),
                                                                showToggle: true,
                                                            },
                                                            {
                                                                id: "education",
                                                                title: "Education",
                                                                component: (
                                                                    <Education
                                                                        data={optimizedData.education}
                                                                        onChange={updateOptimizedEducation}
                                                                    />
                                                                ),
                                                                isEnabled: true,
                                                                showToggle: false,
                                                            },
                                                            {
                                                                id: "publications",
                                                                title: "Publications",
                                                                component: showPublications ? (
                                                                    <Publications
                                                                        data={optimizedData.publications}
                                                                        onChange={updateOptimizedPublications}
                                                                    />
                                                                ) : <div className="text-gray-500 italic">Enable Publications above to edit</div>,
                                                                isEnabled: showPublications,
                                                                onToggle: (enabled: boolean) => setShowPublications(enabled),
                                                                showToggle: true,
                                                            },
                                                            {
                                                                id: "certifications",
                                                                title: "Certifications",
                                                                component: showCertifications ? (
                                                                    <Certifications
                                                                        data={(optimizedData as any).certifications || []}
                                                                        onChange={updateOptimizedCertifications}
                                                                    />
                                                                ) : <div className="text-gray-500 italic">Enable Certifications above to edit</div>,
                                                                isEnabled: showCertifications,
                                                                onToggle: (enabled: boolean) => setShowCertifications(enabled),
                                                                showToggle: true,
                                                            },
                                                            // Medical template only — plain text, never AI-optimized
                                                            ...((versionV === 2 || versionV === 3) ? [{
                                                                id: "therapeuticAreas",
                                                                title: sectionTitles?.therapeuticAreas || "Therapeutic Areas",
                                                                component: showTherapeuticAreas ? (
                                                                    <TherapeuticAreas
                                                                        data={optimizedData.therapeuticAreas || ""}
                                                                        onChange={updateOptimizedTherapeuticAreas}
                                                                    />
                                                                ) : <div className="text-gray-500 italic">Therapeutic Areas section is disabled</div>,
                                                                isEnabled: showTherapeuticAreas,
                                                                onToggle: (enabled: boolean) => setShowTherapeuticAreas(enabled),
                                                                showToggle: true,
                                                                onTitleChange: (v: string) => setSectionTitle("therapeuticAreas", v),
                                                            }] : []),
                                                            // Operator-defined custom sections — plain text, never AI-optimized
                                                            ...(optimizedData.customSections || []).map((cs) => ({
                                                                id: `custom:${cs.id}`,
                                                                title: cs.title || "Custom Section",
                                                                component: (
                                                                    <CustomSectionEditor
                                                                        section={cs}
                                                                        onChange={(next) => updateOptimizedCustomSection(cs.id, next)}
                                                                        onRemove={() => removeCustomSection(cs.id)}
                                                                    />
                                                                ),
                                                                isEnabled: cs.enabled,
                                                                onToggle: (enabled: boolean) => setCustomSectionEnabled(cs.id, enabled),
                                                                showToggle: true,
                                                            })),
                                                        ];
                                                        const order = sectionOrder.filter((id) => id !== "personalInfo");
                                                        // A resume saved before certifications existed has no
                                                        // "certifications" in its stored order, so the toggle card
                                                        // would never render. Surface it next to publications.
                                                        if (!order.includes("certifications")) {
                                                            const pubIdx = order.indexOf("publications");
                                                            if (pubIdx >= 0) order.splice(pubIdx + 1, 0, "certifications");
                                                            else order.push("certifications");
                                                        }
                                                        const ordered = order
                                                            .map((id) => definitions.find((d) => d.id === id))
                                                            .filter(Boolean) as any[];
                                                        return (
                                                            <DraggableSections
                                                                sections={ordered}
                                                                onSectionOrderChange={setSectionOrder}
                                                            />
                                                        );
                                                    })()}

                                                    {/* Save Optimized Button */}
                                                    <button
                                                        onClick={() => {
                                                            localStorage.setItem(
                                                                "optimizedResumeData",
                                                                JSON.stringify(optimizedData)
                                                            );
                                                            alert("Optimized resume saved!");
                                                        }}
                                                        className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors font-medium"
                                                    >
                                                        <Save size={18} />
                                                        Save Optimized Resume
                                                    </button>
                                                </LockedSection>
                                                {/* Print Optimized Resume */}
                                                <button
                                                    onClick={handlePrint}
                                                    className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-gray-800 text-white rounded-md hover:bg-gray-900 transition-colors font-medium"
                                                >
                                                    Print Optimized Resume
                                                </button>
                                            </>
                                        )}
                                    </div>

                                    {/* Right Side - Live Preview */}
                                    <div className="lg:sticky lg:top-6 h-fit no-print">
                                        <div className="bg-white rounded-lg shadow-sm p-4">
                                            <div className="flex items-center justify-between mb-4">
                                                <h2 className="text-lg font-semibold text-gray-800">
                                                    Optimized Resume Preview
                                                </h2>
                                                {(versionV === 2 || versionV === 3) && (
                                                    <button
                                                        onClick={handlePrint}
                                                        // style={{ display: "none" }}
                                                        className="px-4 py-2 bg-gray-800 text-white rounded-md hover:bg-gray-900 transition-colors text-sm"
                                                    >
                                                        Print Resume
                                                    </button>
                                                )}
                                            </div>
                                            {optimizedData && (
                                                <>
                                                    {versionV === 0 && (
                                                        <ResumePreview
                                                            data={optimizedData}
                                                            showLeadership={
                                                                showLeadership
                                                            }
 showSkills={showSkills}
                                                            showProjects={
                                                                showProjects
                                                            }
                                                            showSummary={
                                                                showSummary
                                                            }
                                                            showPublications={
                                                                showPublications
                                                            }
                                                            showChanges={false}
                                                            changedFields={
                                                                new Set()
                                                            }
                                                            showPrintButtons={isOptimizeRoute}
                                                            sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                                        />
                                                    )}

                                                    {versionV === 1 && (
                                                        <ResumePreview
                                                            data={optimizedData}
                                                            showLeadership={
                                                                showLeadership
                                                            }
 showSkills={showSkills}
                                                            showProjects={
                                                                showProjects
                                                            }
                                                            showSummary={
                                                                showSummary
                                                            }
                                                            showPublications={
                                                                showPublications
                                                            }
                                                            showChanges={false}
                                                            changedFields={
                                                                new Set()
                                                            }
                                                            showPrintButtons={isOptimizeRoute}
                                                            sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                                        />
                                                    )}

                                                    {(versionV === 2 || versionV === 3) && (
                                                        <ResumePreviewMedical
 requiredPages={versionV === 3 ? 3 : 2}
                                                            data={optimizedData}
                                                            showLeadership={
                                                                showLeadership
                                                            }
 showSkills={showSkills}
                                                            showProjects={
                                                                showProjects
                                                            }
                                                            showSummary={
                                                                showSummary
                                                            }
                                                            showPublications={
                                                                showPublications
                                                            }
                                                            showTherapeuticAreas={
                                                                showTherapeuticAreas
                                                            }
                                                            showChanges={false}
                                                            changedFields={
                                                                new Set()
                                                            }
                                                            sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                                        />
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    ) : (
                        /* Changes Made View */
                        <div className="space-y-6">
                            <div className="bg-white rounded-lg shadow-sm p-6 no-print">
                                <div>
                                    <h2 className="text-xl font-semibold text-gray-800">
                                        Changes Made
                                    </h2>
                                    <p className="text-gray-600 mt-1">
                                        Review all changes made by AI
                                        optimization
                                    </p>
                                </div>
                            </div>

                            <div className="bg-white rounded-lg shadow-sm p-6">
                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                    {/* Original Resume */}
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
                                            Original Base Resume
                                        </h3>
                                        {/* <ResumePreview
                                            data={baseResume}
                                            showLeadership={showLeadership}
 showSkills={showSkills}
                                            showProjects={showProjects}
                                            showSummary={showSummary}
                                            showPublications={showPublications}
                                            showCertifications={showCertifications}
                                            showChanges={false}
                                            changedFields={new Set()}
                                        /> */}
                                        {versionV == 0 ? (
                                            <ResumePreview
                                                data={resumeData}
                                                showLeadership={showLeadership}
 showSkills={showSkills}
                                                showProjects={showProjects}
                                                showSummary={showSummary}
                                                showPublications={showPublications}
                                            showCertifications={showCertifications}
                                                showChanges={false}
                                                changedFields={new Set()}
                                                sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                            />
                                        ) : null}
                                        {versionV == 1 ? (
                                            <ResumePreview
                                                data={resumeData}
                                                showLeadership={showLeadership}
 showSkills={showSkills}
                                                showProjects={showProjects}
                                                showSummary={showSummary}
                                                showPublications={showPublications}
                                            showCertifications={showCertifications}
                                                showChanges={false}
                                                changedFields={new Set()}
                                                sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                            />
                                        ) : null}
                                        {(versionV == 2 || versionV == 3) ? (
                                            <ResumePreviewMedical
 requiredPages={versionV === 3 ? 3 : 2}
                                                data={resumeData}
                                                showLeadership={showLeadership}
 showSkills={showSkills}
                                                showProjects={showProjects}
                                                showTherapeuticAreas={showTherapeuticAreas}
                                                showChanges={false}
                                                changedFields={new Set()}
                                                sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                            />
                                        ) : null}
                                    </div>

                                    {/* Current Resume */}
                                    <div>
                                        <h3 className="text-lg font-semibold text-gray-800 mb-4 border-b pb-2">
                                            Current Resume
                                        </h3>
                                        {versionV == 0 ? (
                                            <ResumePreview
                                                data={resumeData}
                                                showLeadership={showLeadership}
 showSkills={showSkills}
                                                showProjects={showProjects}
                                                showSummary={showSummary}
                                                showPublications={showPublications}
                                            showCertifications={showCertifications}
                                                showChanges={true}
                                                changedFields={changedFields}
                                                sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                            />
                                        ) : null}
                                        {versionV == 1 ? (
                                            <ResumePreview
                                                data={resumeData}
                                                showLeadership={showLeadership}
 showSkills={showSkills}
                                                showProjects={showProjects}
                                                showSummary={showSummary}
                                                showPublications={showPublications}
                                            showCertifications={showCertifications}
                                                showChanges={false}
                                                changedFields={changedFields}
                                                sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                            />
                                        ) : null}
                                        {(versionV == 2 || versionV == 3) ? (
                                            <ResumePreviewMedical
 requiredPages={versionV === 3 ? 3 : 2}
                                                data={resumeData}
                                                showLeadership={showLeadership}
 showSkills={showSkills}
                                                showProjects={showProjects}
                                                showTherapeuticAreas={showTherapeuticAreas}
                                                showChanges={false}
                                                changedFields={changedFields}
                                                sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                            />
                                        ) : null}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Print-only resume content - only visible when printing */}
                {/* <div className="hidden print:block">
                    {currentResumeView === "optimized" && optimizedData ? (
                        <ResumePreview
                            data={optimizedData}
                            showLeadership={showLeadership}
 showSkills={showSkills}
                            showProjects={showProjects}
                            showSummary={showSummary}
                            showChanges={false}
                            changedFields={new Set()}
                        />
                    ) : (
                        <ResumePreview
                            data={resumeData}
                            showLeadership={showLeadership}
 showSkills={showSkills}
                            showProjects={showProjects}
                            showSummary={showSummary}
                            showChanges={false}
                            changedFields={new Set()}
                        />
                    )}
                </div> */}
                <div className="hidden print:block">
                    {currentResumeView === "optimized" && optimizedData ? (
                        <>
                            {versionV === 0 ? (
                                <ResumePreview
                                    data={optimizedData}
                                    showLeadership={showLeadership}
 showSkills={showSkills}
                                    showProjects={showProjects}
                                    showSummary={showSummary}
                                    showPublications={showPublications}
                                            showCertifications={showCertifications}
                                    showChanges={false}
                                    changedFields={new Set()}
                                    sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                />
                            ) : null}

                            {versionV === 1 ? (
                                <ResumePreview
                                    data={optimizedData}
                                    showLeadership={showLeadership}
 showSkills={showSkills}
                                    showProjects={showProjects}
                                    showSummary={showSummary}
                                    showPublications={showPublications}
                                            showCertifications={showCertifications}
                                    showChanges={false}
                                    changedFields={new Set()}
                                    sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                />
                            ) : null}

                            {(versionV === 2 || versionV === 3) ? (
                                <ResumePreviewMedical
 requiredPages={versionV === 3 ? 3 : 2}
                                    data={optimizedData}
                                    showLeadership={showLeadership}
 showSkills={showSkills}
                                    showProjects={showProjects}
                                    showSummary={showSummary}
                                    showPublications={showPublications}
                                            showCertifications={showCertifications}
                                    showTherapeuticAreas={showTherapeuticAreas}
                                    showChanges={false}
                                    changedFields={new Set()}
                                    sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                />
                            ) : null}
                        </>
                    ) : (
                        <>
                            {versionV === 0 ? (
                                <ResumePreview
                                    data={resumeData}
                                    showLeadership={showLeadership}
 showSkills={showSkills}
                                    showProjects={showProjects}
                                    showSummary={showSummary}
                                    showPublications={showPublications}
                                            showCertifications={showCertifications}
                                    showChanges={false}
                                    changedFields={new Set()}
                                    sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                />
                            ) : null}

                            {versionV === 1 ? (
                                <ResumePreview
                                    data={resumeData}
                                    showLeadership={showLeadership}
 showSkills={showSkills}
                                    showProjects={showProjects}
                                    showSummary={showSummary}
                                    showPublications={showPublications}
                                            showCertifications={showCertifications}
                                    showChanges={false}
                                    changedFields={new Set()}
                                    sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                />
                            ) : null}

                            {(versionV === 2 || versionV === 3) ? (
                                <ResumePreviewMedical
 requiredPages={versionV === 3 ? 3 : 2}
                                    data={resumeData}
                                    showLeadership={showLeadership}
 showSkills={showSkills}
                                    showProjects={showProjects}
                                    showSummary={showSummary}
                                    showPublications={showPublications}
                                            showCertifications={showCertifications}
                                    showTherapeuticAreas={showTherapeuticAreas}
                                    showPrintButtons={!isOptimizeRoute}
                                    sectionOrder={sectionOrder}
                                            sectionTitles={sectionTitles}
                                />
                            ) : null}
                        </>
                    )}
                </div>
            </div>

            {/* Optimize Confirmation Dialog */}
            {showOptimizeConfirmation && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-xl p-8 max-w-2xl mx-4">
                        <h2 className="text-2xl font-bold text-gray-800 mb-6 text-center">
                            Confirm Resume Optimization
                        </h2>
                        <div className="mb-8">
                            <p className="text-lg text-gray-700 text-center mb-4">
                                Do you want to optimize the resume for:
                            </p>
                            <div className="bg-gradient-to-r from-purple-50 to-blue-50 p-6 rounded-lg border-2 border-purple-200">
                                <div className="text-center">
                                    <span className="text-3xl font-bold text-purple-700 block mb-3">
                                        {resumeData.personalInfo?.name || "Unknown"}
                                    </span>
                                    <p className="text-xl text-gray-700 mb-2">at</p>
                                    <div className="flex flex-wrap justify-center items-center gap-6">
                                        <div className="flex items-center gap-2">
                                            <span className="text-xl text-gray-700">Role:</span>
                                            <span className="text-2xl font-bold text-blue-700">
                                                {jobTitle || "Role not specified"}
                                            </span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xl text-gray-700">Company:</span>
                                            <span className="text-2xl font-bold text-blue-700">
                                                {companyName || "Company not specified"}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* Job Description Preview */}
                            {jobDescription && (
                                <div className="mt-6 p-4 bg-gray-50 rounded-lg border border-gray-200">
                                    <p className="text-sm font-semibold text-gray-700 mb-2">Job Description Preview:</p>
                                    <p className="text-sm text-gray-600 line-clamp-2 overflow-hidden">
                                        {jobDescription.trim()}
                                    </p>
                                </div>
                            )}

                            <p className="text-sm text-gray-500 text-center mt-4">
                                Please verify the name, role, and company name are correct before proceeding
                            </p>
                        </div>
                        <div className="flex gap-4">
                            <button
                                onClick={() => {
                                    setShowOptimizeConfirmation(false);
                                    handleOptimizeWithAI();
                                }}
                                className="flex-1 bg-purple-600 text-white py-3 px-6 rounded-lg hover:bg-purple-700 transition-colors font-semibold text-lg"
                            >
                                Confirm
                            </button>
                            <button
                                onClick={() => setShowOptimizeConfirmation(false)}
                                className="flex-1 bg-gray-300 text-gray-800 py-3 px-6 rounded-lg hover:bg-gray-400 transition-colors font-semibold text-lg"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Paste JSON Modal */}
            <ResumeJsonModal
                open={showJsonModal}
                onClose={() => setShowJsonModal(false)}
                current={{
                    data: resumeData,
                    checkboxStates: currentCheckboxStates,
                    sectionOrder,
                    sectionTitles: sectionTitles || {},
                    resumeId: resume_id || null,
                }}
                loadedName={loadedName}
                onSave={handlePasteJsonSave}
            />

            {/* New Resume Modal */}
            {showNewResumeModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 z-[999] flex items-center justify-center" onClick={() => setShowNewResumeModal(false)}>
                    <div className="bg-white rounded-lg shadow-xl p-8 max-w-sm w-full mx-4" onClick={(e) => e.stopPropagation()}>
                        <h3 className="text-xl font-bold text-gray-800 mb-2 text-center">Create New Resume</h3>
                        <p className="text-sm text-gray-500 text-center mb-6">All current fields will be cleared. Choose a resume type:</p>
                        <div className="flex flex-col gap-3">
                            <button
                                onClick={() => handleNewResume("normal")}
                                className="w-full px-4 py-4 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold text-lg"
                            >
                                Normal Resume
                            </button>
                            <button
                                onClick={() => handleNewResume("medical")}
                                className="w-full px-4 py-4 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold text-lg"
                            >
                                Medical Resume
                            </button>
                            <button
                                onClick={() => handleNewResume("threePage")}
                                className="w-full px-4 py-4 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold text-lg"
                            >
                                3-Page Resume
                            </button>
                            <button
                                onClick={() => setShowNewResumeModal(false)}
                                className="w-full px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors font-medium"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* COMMENTED OUT: Resume Mismatch Warning Modal - Completely disabled */}
            {/* {showResumeMismatchWarning && assignedResumeId && typeof assignedResumeId === 'string' && assignedResumeId.trim() !== '' && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg shadow-xl p-8 max-w-2xl mx-4 border-4 border-red-500">
                        <div className="flex items-center justify-center mb-6">
                            <div className="bg-red-100 rounded-full p-3">
                                <svg
                                    className="w-8 h-8 text-red-600"
                                    fill="none"
                                    stroke="currentColor"
                                    viewBox="0 0 24 24"
                                >
                                    <path
                                        strokeLinecap="round"
                                        strokeLinejoin="round"
                                        strokeWidth={2}
                                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                                    />
                                </svg>
                            </div>
                        </div>
                        <h2 className="text-2xl font-bold text-red-600 mb-4 text-center">
                            Warning: Resume Mismatch
                        </h2>
                        <div className="mb-8">
                            <p className="text-lg text-gray-700 text-center mb-4">
                                You are trying to optimize a different resume than the one assigned to this client.
                            </p>
                            <div className="bg-red-50 p-6 rounded-lg border-2 border-red-200">
                                <p className="text-center text-gray-700 mb-2">
                                    <span className="font-semibold">Current Resume:</span> {resumeData.personalInfo?.name || "Unknown"}
                                </p>
                                <p className="text-center text-sm text-gray-500">
                                    This may not be the correct resume for this client.
                                </p>
                            </div>
                            <p className="text-sm text-gray-600 text-center mt-4">
                                Please open the client's assigned resume to ensure you're optimizing the correct document.
                            </p>
                        </div>
                        <div className="flex gap-4">
                            <button
                                onClick={async () => {
                                    setShowResumeMismatchWarning(false);
                                    // Reload the assigned resume
                                    const emailToUse = emailFromUrl || (isAuthenticated ? localStorage.getItem("userEmail") : null);
                                    if (emailToUse) {
                                        try {
                                            const apiUrl =
                                                import.meta.env.VITE_API_URL ||
                                                "https://resume-maker-backend-lf5z.onrender.com";
                                            
                                            const response = await fetch(`${apiUrl}/api/resume-by-email`, {
                                                method: "POST",
                                                headers: { "Content-Type": "application/json" },
                                                body: JSON.stringify({ email: emailToUse }),
                                            });

                                            if (response.ok) {
                                                const resumeData = await response.json();
                                                if (resumeData && resumeData.personalInfo && resumeData.resumeId) {
                                                    setResumeData(resumeData);
                                                    setBaseResume(resumeData);
                                                    checkLoadedResumeData(resumeData);
                                                    setResumeId(resumeData.resumeId);
                                                    setLastSelectedResume(resumeData, resumeData.resumeId);
                                                    setAssignedResumeId(resumeData.resumeId);
                                                    if (resumeData.V !== undefined) {
                                                        setVersion(resumeData.V);
                                                    }
                                                    lockAllSections();
                                                    checkAdminAndUnlock();
                                                } else {
                                                    // No valid resume - clear assigned resume ID
                                                    setAssignedResumeId(null);
                                                }
                                            } else {
                                                // API error - clear assigned resume ID
                                                setAssignedResumeId(null);
                                            }
                                        } catch (error) {
                                            console.error("Error loading assigned resume:", error);
                                        }
                                    }
                                }}
                                className="flex-1 bg-gradient-to-r from-blue-600 to-blue-700 text-white py-4 px-6 rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all font-bold text-lg shadow-lg transform hover:scale-105"
                            >
                                Open Client Resume
                            </button>
                        </div>
                    </div>
                </div>
            )} */}

        </>
    );
}

export default App;
