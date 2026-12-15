import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import UserLayout from "@/layout/UserLayout";
import styles from "./jobs.module.css";

const API_BASE = "http://localhost:9090";
const FILTERS = ["All", "Internship", "Full-Time"];
const APP_FILTERS = ["All", "Shortlisted", "Rejected", "Read", "Unread"];

const getStatusBadgeStyle = (status) => {
  if (status === "Shortlisted") {
    return { background: "#dcfce7", color: "#15803d" };
  }
  if (status === "Rejected") {
    return { background: "#fee2e2", color: "#b91c1c" };
  }
  return { background: "#f1f5f9", color: "#475569" };
};

const formatRelativeOrDate = (value, prefix = "") => {
  if (!value) return "";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "";

  const diffSec = Math.floor((Date.now() - parsed.getTime()) / 1000);
  if (diffSec < 60) return `${prefix ? `${prefix} ` : ""}Just now`;

  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${prefix ? `${prefix} ` : ""}${diffMin}m ago`;

  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${prefix ? `${prefix} ` : ""}${diffHr}h ago`;

  const formattedDate = parsed.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const formattedTime = parsed.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });

  return `${prefix ? `${prefix} ` : ""}${formattedDate} • ${formattedTime}`;
};

export default function JobsBoard() {
  const router = useRouter();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [jobType, setJobType] = useState("All");
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [savedJobIds, setSavedJobIds] = useState([]);
  const [savingJobId, setSavingJobId] = useState(null);
  const [selectedJob, setSelectedJob] = useState(null);
  const [appliedIds, setAppliedIds] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [appFilter, setAppFilter] = useState("All");
  const [coverNote, setCoverNote] = useState("");
  const [resumeFile, setResumeFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });

  const fetchJobs = useCallback(async (queryText = "", typeFilter = "All") => {
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/jobs/all`, {
        params: {
          search: queryText.trim() || undefined,
          jobType: typeFilter !== "All" ? typeFilter : undefined,
        },
      });
      setJobs(res.data?.jobs || []);
    } catch (err) {
      console.error("Failed to load jobs:", err);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAppliedJobs = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) return;
    try {
      const res = await axios.get(`${API_BASE}/applications/my`, {
        params: { token },
      });
      setAppliedIds(res.data?.appliedJobIds || []);
      setMyApplications(res.data?.applications || []);
    } catch (_) {
      // Ignore if token isn't valid or user is logged out
    }
  }, []);

  const fetchSavedJobs = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setSavedJobIds([]);
      return;
    }
    try {
      const res = await axios.get(`${API_BASE}/get_saved_jobs`, {
        params: { token },
      });
      const ids = (res.data?.savedJobs || []).map((item) =>
        String(item?._id || item)
      );
      setSavedJobIds(ids);
    } catch (_) {
      // Ignore if token isn't valid or user is logged out
    }
  }, []);

  useEffect(() => {
    fetchAppliedJobs();
    fetchSavedJobs();
  }, [fetchAppliedJobs, fetchSavedJobs]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchJobs(search, jobType);
    }, 200);
    return () => clearTimeout(timer);
  }, [search, jobType, fetchJobs]);

  const handleToggleSaveJob = async (jobId) => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    const idStr = String(jobId);
    setSavingJobId(idStr);
    try {
      const res = await axios.post(`${API_BASE}/toggle_saved_job`, {
        token,
        jobId: idStr,
      });
      if (Array.isArray(res.data?.savedJobs)) {
        setSavedJobIds(res.data.savedJobs.map((id) => String(id)));
      } else {
        setSavedJobIds((prev) =>
          prev.includes(idStr) ? prev.filter((id) => id !== idStr) : [...prev, idStr]
        );
      }
    } catch (err) {
      console.error("Failed to toggle saved job:", err);
    } finally {
      setSavingJobId(null);
    }
  };

  const openApplyModal = (job) => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }
    setSelectedJob(job);
    setCoverNote("");
    setResumeFile(null);
    setStatusMessage({ type: "", text: "" });
  };

  const handleApplySubmit = async (e) => {
    e.preventDefault();
    if (!selectedJob) return;

    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    setSubmitting(true);
    setStatusMessage({ type: "", text: "" });

    try {
      const formData = new FormData();
      formData.append("token", token);
      formData.append("jobId", selectedJob._id);
      formData.append("coverNote", coverNote);

      if (resumeFile) {
        formData.append("resume", resumeFile);
      }

      await axios.post(`${API_BASE}/applications/apply`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      const appliedId = selectedJob._id.toString();
      setAppliedIds((prev) => (prev.includes(appliedId) ? prev : [...prev, appliedId]));
      await fetchAppliedJobs();
      setStatusMessage({
        type: "success",
        text: `Applied to ${selectedJob.title} at ${selectedJob.company}.`,
      });

      setTimeout(() => {
        setSelectedJob(null);
        setStatusMessage({ type: "", text: "" });
      }, 1000);
    } catch (err) {
      const msg = err.response?.data?.message || "Could not submit application.";
      if (err.response?.status === 409) {
        const appliedId = selectedJob._id.toString();
        setAppliedIds((prev) => (prev.includes(appliedId) ? prev : [...prev, appliedId]));
        await fetchAppliedJobs();
      }
      setStatusMessage({ type: "error", text: msg });
    } finally {
      setSubmitting(false);
    }
  };

  const formatPay = (pay) => {
    if (!pay) return "";
    const digits = Number(String(pay).replace(/[^\d]/g, ""));
    return digits > 0 && !String(pay).includes("₹")
      ? `₹${digits.toLocaleString("en-IN")}`
      : pay;
  };

  const savedSet = new Set(savedJobIds.map((id) => String(id)));
  const displayedJobs = showSavedOnly
    ? jobs.filter((job) => savedSet.has(String(job._id)))
    : jobs;

  const appByJobId = {};
  for (const app of myApplications) {
    const jId = app.jobId?._id ? app.jobId._id.toString() : app.jobId?.toString();
    if (jId) appByJobId[jId] = app;
  }

  const filteredApplications = myApplications.filter((app) => {
    const statusVal = app.status || "Applied";
    const readVal = Boolean(app.isRead);

    if (appFilter === "Shortlisted") return statusVal === "Shortlisted";
    if (appFilter === "Rejected") return statusVal === "Rejected";
    if (appFilter === "Read") return readVal;
    if (appFilter === "Unread") return !readVal;
    return true;
  });

  return (
    <UserLayout>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <span className={styles.badge}>Student Jobs Board</span>
            <h1 className={styles.title}>Open Roles & Internships</h1>
            <p className={styles.subtitle}>
              Explore fresher internships and full-time roles posted on CareerLoop.
            </p>
          </div>
          <div className={styles.countPill}>{displayedJobs.length} Open</div>
        </div>

        <div className={styles.filterBar}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, company, city, or skill (React, Node, MongoDB)..."
            className={styles.searchInput}
          />

          <div className={styles.filterGroup}>
            {FILTERS.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setShowSavedOnly(false);
                  setJobType(type);
                }}
                className={`${styles.filterBtn} ${
                  !showSavedOnly && jobType === type ? styles.filterBtnActive : ""
                }`}
              >
                {type}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setShowSavedOnly((prev) => !prev)}
              className={`${styles.filterBtn} ${
                showSavedOnly ? styles.filterBtnActive : ""
              }`}
            >
              Saved ({savedSet.size})
            </button>
          </div>
        </div>

        {loading ? (
          <div className={styles.emptyCard}>Loading open positions...</div>
        ) : displayedJobs.length === 0 ? (
          <div className={styles.emptyCard}>
            {showSavedOnly
              ? "No saved jobs yet. Click Save on any role to bookmark it here."
              : "No matching openings right now. Try clearing your search or filter."}
          </div>
        ) : (
          <div className={styles.jobList}>
            {displayedJobs.map((job) => {
              const initials = (job.company || "CL").slice(0, 2).toUpperCase();
              const payLabel = formatPay(job.stipendOrSalary);
              const jobKey = job._id.toString();
              const isSaved = savedSet.has(jobKey);
              const isSavingThis = savingJobId === jobKey;
              const isApplied = appliedIds.includes(jobKey);
              const myApp = appByJobId[jobKey];
              const isReadByRecruiter = Boolean(myApp?.isRead);
              const appStatus = myApp?.status || "Applied";
              const statusBadgeStyle = getStatusBadgeStyle(appStatus);
              const showOutcomeBadge = appStatus === "Shortlisted" || appStatus === "Rejected";

              const postedDateRaw = job.createdAt || job.postedAt || job.datePosted;
              const postedLabel = formatRelativeOrDate(postedDateRaw, "Posted");
              const appliedDateRaw = myApp?.appliedAt || myApp?.createdAt;
              const appliedLabel = formatRelativeOrDate(appliedDateRaw, "Applied");

              return (
                <div key={job._id} className={styles.jobCard}>
                  <div className={styles.jobLeft}>
                    <div className={styles.companyBadge}>{initials}</div>

                    <div className={styles.jobBody}>
                      <h2 className={styles.jobTitle}>{job.title}</h2>
                      <p className={styles.companyLine}>
                        {job.company} •{" "}
                        <span className={styles.capitalize}>{job.location || "Remote"}</span>
                      </p>

                      {(postedLabel || appliedLabel) && (
                        <div
                          style={{
                            display: "flex",
                            flexWrap: "wrap",
                            gap: "0.75rem",
                            fontSize: "0.8rem",
                            color: "#64748b",
                            marginTop: "0.2rem",
                          }}
                        >
                          {postedLabel && <span>{postedLabel}</span>}
                          {appliedLabel && (
                            <span style={{ color: "#0a66c2", fontWeight: 500 }}>
                              {appliedLabel}
                            </span>
                          )}
                        </div>
                      )}

                      <div className={styles.metaRow}>
                        <span className={styles.metaPill}>{job.jobType}</span>
                        <span className={styles.metaPill}>
                          {job.experienceLevel || "0–1 yrs (Fresher)"}
                        </span>
                        {job.batchEligibility && (
                          <span className={styles.metaPill}>Batch: {job.batchEligibility}</span>
                        )}
                      </div>

                      {payLabel && <div className={styles.payText}>{payLabel}</div>}

                      {job.requiredSkills?.length > 0 && (
                        <div className={styles.skillsBlock}>
                          <span className={styles.skillsLabel}>Skills</span>
                          <div className={styles.skillsRow}>
                            {job.requiredSkills.map((skill, idx) => (
                              <span key={idx} className={styles.skillChip}>
                                {skill}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      <p className={styles.description}>{job.description}</p>
                    </div>
                  </div>

                  <div className={styles.actionCol}>
                    <button
                      type="button"
                      disabled={isApplied}
                      onClick={() => openApplyModal(job)}
                      className={isApplied ? styles.appliedBtn : styles.applyBtn}
                    >
                      {isApplied ? "Applied" : "Apply Now"}
                    </button>

                    <button
                      type="button"
                      disabled={isSavingThis}
                      onClick={() => handleToggleSaveJob(job._id)}
                      className={styles.saveBtn}
                      style={{
                        background: isSaved ? "#e0f2fe" : "#ffffff",
                        cursor: isSavingThis ? "not-allowed" : "pointer",
                      }}
                    >
                      {isSavingThis ? "Saving..." : isSaved ? "Saved" : "Save"}
                    </button>

                    {isApplied && (
                      <>
                        {showOutcomeBadge && (
                          <span
                            className={styles.statusPill}
                            style={{
                              background: statusBadgeStyle.background,
                              color: statusBadgeStyle.color,
                            }}
                          >
                            {appStatus}
                          </span>
                        )}

                        <span
                          className={styles.statusPill}
                          style={{
                            background: isReadByRecruiter ? "#dcfce7" : "#fef3c7",
                            color: isReadByRecruiter ? "#15803d" : "#92400e",
                          }}
                        >
                          {isReadByRecruiter ? "Read by Recruiter" : "Unread by Recruiter"}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {myApplications.length > 0 && (
          <div className={styles.applicationsSection}>
            <div className={styles.applicationsHeader}>
              <h2 className={styles.applicationsTitle}>
                My Applications ({filteredApplications.length}
                {appFilter !== "All" ? ` of ${myApplications.length}` : ""})
              </h2>

              <div className={styles.appFilterRow}>
                {APP_FILTERS.map((filterName) => {
                  const isActive = appFilter === filterName;
                  return (
                    <button
                      key={filterName}
                      type="button"
                      onClick={() => setAppFilter(filterName)}
                      className={`${styles.appFilterBtn} ${
                        isActive ? styles.appFilterBtnActive : ""
                      }`}
                    >
                      {filterName}
                    </button>
                  );
                })}
              </div>
            </div>

            {filteredApplications.length === 0 ? (
              <p className={styles.emptyAppsText}>
                No applications match the "{appFilter}" filter.
              </p>
            ) : (
              <div className={styles.applicationsList}>
                {filteredApplications.map((app) => {
                  const statusVal = app.status || "Applied";
                  const badgeStyle = getStatusBadgeStyle(statusVal);
                  const appliedAtLabel = formatRelativeOrDate(
                    app.appliedAt || app.createdAt,
                    "Applied"
                  );

                  return (
                    <div key={app._id} className={styles.applicationItem}>
                      <div>
                        <div className={styles.applicationRole}>
                          <strong>{app.jobId?.title || "Job Role"}</strong>
                          <span className={styles.applicationCompany}>
                            {" "}
                            - {app.jobId?.company || "Company"}
                          </span>
                        </div>
                        {appliedAtLabel && (
                          <div style={{ fontSize: "0.78rem", color: "#64748b", marginTop: "0.15rem" }}>
                            {appliedAtLabel}
                          </div>
                        )}
                      </div>

                      <div className={styles.applicationBadges}>
                        <span
                          className={styles.statusPill}
                          style={{
                            background: badgeStyle.background,
                            color: badgeStyle.color,
                          }}
                        >
                          {statusVal}
                        </span>

                        <span
                          className={styles.statusPill}
                          style={{
                            background: app.isRead ? "#dcfce7" : "#e2e8f0",
                            color: app.isRead ? "#15803d" : "#475569",
                          }}
                        >
                          {app.isRead ? "Read by Recruiter" : "Unread"}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {selectedJob && (
          <div className={styles.modalBackdrop} onClick={() => setSelectedJob(null)}>
            <div className={styles.modalCard} onClick={(e) => e.stopPropagation()}>
              <h3 className={styles.modalTitle}>Apply to {selectedJob.title}</h3>
              <p className={styles.modalSubtitle}>
                {selectedJob.company} • {selectedJob.location || "Remote"} • {selectedJob.jobType}
              </p>

              <form onSubmit={handleApplySubmit}>
                <div className={styles.formField}>
                  <label className={styles.label} htmlFor="resumeUpload">
                    Resume (PDF / DOC / DOCX, max 5MB)
                  </label>
                  <input
                    id="resumeUpload"
                    type="file"
                    accept=".pdf,.doc,.docx"
                    onChange={(e) => {
                      const file = e.target.files?.[0] || null;
                      setResumeFile(file);
                    }}
                    className={styles.fileInput}
                  />
                </div>

                <label className={styles.label} htmlFor="coverNote">
                  Why are you a strong fit? (Optional)
                </label>
                <textarea
                  id="coverNote"
                  value={coverNote}
                  onChange={(e) => setCoverNote(e.target.value)}
                  placeholder="Highlight relevant projects, skills, or availability..."
                  className={styles.textarea}
                />

                {statusMessage.text && (
                  <p
                    className={styles.successText}
                    style={{
                      color: statusMessage.type === "error" ? "#b91c1c" : "#15803d",
                    }}
                  >
                    {statusMessage.text}
                  </p>
                )}

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    onClick={() => setSelectedJob(null)}
                    className={styles.cancelBtn}
                  >
                    Cancel
                  </button>
                  <button type="submit" disabled={submitting} className={styles.applyBtn}>
                    {submitting ? "Submitting..." : "Submit Application"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  );
}