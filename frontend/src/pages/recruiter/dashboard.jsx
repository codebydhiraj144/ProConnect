import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/router";
import { useDispatch } from "react-redux";
import axios from "axios";
import UserLayout from "@/layout/UserLayout";
import { reset } from "@/config/redux/reducer/AuthReducer";
import styles from "./recruiterDashboard.module.css";

const API_BASE = "http://localhost:9090";

const getStatusBadgeStyle = (status) => {
  if (status === "Shortlisted") {
    return { background: "#dcfce7", color: "#15803d" };
  }
  if (status === "Rejected") {
    return { background: "#fee2e2", color: "#b91c1c" };
  }
  return { background: "#f1f5f9", color: "#475569" };
};

export default function RecruiterDashboard() {
  const router = useRouter();
  const dispatch = useDispatch();

  const [user, setUser] = useState(null);
  const [token, setToken] = useState("");
  const [jobs, setJobs] = useState([]);
  const [applicantsByJob, setApplicantsByJob] = useState({});
  const [expandedJobId, setExpandedJobId] = useState(null);
  const [updatingAppId, setUpdatingAppId] = useState(null);
  const [updatingStatusAppId, setUpdatingStatusAppId] = useState(null);

  const [loadingJobs, setLoadingJobs] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    title: "",
    company: "",
    location: "",
    jobType: "Internship",
    experienceLevel: "0–1 yrs (Fresher)",
    batchEligibility: "",
    stipendOrSalary: "",
    requiredSkills: "",
    description: "",
  });

  const fetchRecruiterData = useCallback(async (authToken) => {
    if (!authToken) return;
    setLoadingJobs(true);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        axios.get(`${API_BASE}/jobs/recruiter`, {
          params: { token: authToken },
        }),
        axios.get(`${API_BASE}/applications/recruiter`, {
          params: { token: authToken },
        }),
      ]);

      setJobs(jobsRes.data?.jobs || []);
      setApplicantsByJob(appsRes.data?.groupedByJob || {});
    } catch (err) {
      console.error("Failed to fetch recruiter data:", err);
    } finally {
      setLoadingJobs(false);
    }
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    const role = localStorage.getItem("role");

    if (!savedToken) {
      router.replace("/login");
      return;
    }

    if (role && role !== "recruiter") {
      router.replace("/dashboard");
      return;
    }

    setToken(savedToken);

    let parsedUser = null;
    try {
      parsedUser = JSON.parse(localStorage.getItem("user") || "null");
      setUser(parsedUser);
    } catch (_) {}

    if (parsedUser?.companyName) {
      setFormData((prev) => ({ ...prev, company: parsedUser.companyName }));
    }

    fetchRecruiterData(savedToken);
  }, [router, fetchRecruiterData]);

  const handleLogout = () => {
    dispatch(reset());
    router.replace("/login");
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (feedback.text) setFeedback({ type: "", text: "" });
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.company.trim() || !formData.description.trim()) {
      setFeedback({
        type: "error",
        text: "Role title, company, and description are required.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback({ type: "", text: "" });

    try {
      const res = await axios.post(`${API_BASE}/jobs/create`, {
        token,
        ...formData,
        location: formData.location.trim() || "Remote",
        batchEligibility: formData.batchEligibility.trim() || "2026, 2027",
      });

      setJobs((prev) => [res.data.job, ...prev]);
      setFeedback({ type: "success", text: "Job published." });
      setFormData((prev) => ({
        ...prev,
        title: "",
        location: "",
        batchEligibility: "",
        stipendOrSalary: "",
        requiredSkills: "",
        description: "",
      }));
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not post job.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteJob = async (jobId) => {
    try {
      await axios.delete(`${API_BASE}/jobs/${jobId}`, {
        params: { token },
      });
      setJobs((prev) => prev.filter((job) => job._id !== jobId));
      if (expandedJobId === jobId) {
        setExpandedJobId(null);
      }
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to delete job.",
      });
    }
  };

  const handleMarkAsRead = async (jobId, applicationId) => {
    if (!token || !applicationId) return;
    setUpdatingAppId(applicationId);
    try {
      await axios.patch(`${API_BASE}/applications/${applicationId}/read`, {
        token,
      });

      setApplicantsByJob((prev) => ({
        ...prev,
        [jobId]: (prev[jobId] || []).map((app) =>
          app._id === applicationId ? { ...app, isRead: true } : app
        ),
      }));
    } catch (err) {
      console.error("Failed to mark as read:", err);
    } finally {
      setUpdatingAppId(null);
    }
  };

  const handleStatusChange = async (jobId, applicationId, nextStatus) => {
    if (!token || !applicationId || !nextStatus) return;
    setUpdatingStatusAppId(applicationId);
    try {
      const res = await axios.patch(
        `${API_BASE}/applications/${applicationId}/status`,
        { token, status: nextStatus }
      );
      const updatedApp = res.data?.application;

      setApplicantsByJob((prev) => ({
        ...prev,
        [jobId]: (prev[jobId] || []).map((app) =>
          app._id === applicationId
            ? {
                ...app,
                status: updatedApp?.status || nextStatus,
                isRead: updatedApp?.isRead ?? true,
              }
            : app
        ),
      }));
    } catch (err) {
      console.error("Failed to update application status:", err);
    } finally {
      setUpdatingStatusAppId(null);
    }
  };

  const totalApplicants = Object.values(applicantsByJob).reduce(
    (sum, list) => sum + (list?.length || 0),
    0
  );
  const totalUnread = Object.values(applicantsByJob).reduce(
    (sum, list) => sum + (list || []).filter((a) => !a.isRead).length,
    0
  );

  return (
    <UserLayout>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <div className={styles.headerMeta}>
              <span className={styles.roleBadge}>Recruiter</span>
            </div>
            <h1 className={styles.title}>Recruiter Dashboard</h1>
            <p className={styles.subtitle}>
              {user?.companyName ? `${user.companyName} • ` : ""}
              {user?.name || user?.username || "Recruiter"}
            </p>
          </div>
          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => router.push("/recruiter/jobs")}
              className={styles.logoutBtn}
            >
              View Jobs & Applicants ({totalUnread} Unread)
            </button>
            <button type="button" onClick={handleLogout} className={styles.logoutBtn}>
              Logout
            </button>
          </div>
        </div>

        <div className={styles.grid}>
          <div className={styles.statCard}>
            <p className={styles.statLabel}>Active Jobs</p>
            <p className={styles.statValue}>{jobs.length}</p>
          </div>
          <div className={styles.statCard}>
            <p className={styles.statLabel}>Total Applicants</p>
            <p className={styles.statValue}>{totalApplicants}</p>
          </div>
          <div className={styles.statCard}>
            <p className={styles.statLabel}>Unread Applications</p>
            <p className={styles.statValue}>{totalUnread}</p>
          </div>
        </div>

        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Post a Job</h2>

          {feedback.text && (
            <p
              style={{
                marginTop: "0.6rem",
                marginBottom: 0,
                fontWeight: 600,
                color: feedback.type === "error" ? "#b91c1c" : "#15803d",
              }}
            >
              {feedback.text}
            </p>
          )}

          <form onSubmit={handleCreateJob}>
            <div className={styles.formGrid}>
              <input
                type="text"
                name="title"
                value={formData.title}
                onChange={handleChange}
                placeholder="Role title (e.g. Full-Stack Intern)"
                className={styles.input}
              />
              <input
                type="text"
                name="company"
                value={formData.company}
                onChange={handleChange}
                placeholder="Company"
                className={styles.input}
              />
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="Location (e.g. Remote)"
                className={styles.input}
              />
              <select
                name="jobType"
                value={formData.jobType}
                onChange={handleChange}
                className={styles.select}
              >
                <option value="Internship">Internship</option>
                <option value="Full-Time">Full-Time</option>
              </select>
              <input
                type="text"
                name="batchEligibility"
                value={formData.batchEligibility}
                onChange={handleChange}
                placeholder="Batches (e.g. 2026, 2027)"
                className={styles.input}
              />
              <input
                type="text"
                name="stipendOrSalary"
                value={formData.stipendOrSalary}
                onChange={handleChange}
                placeholder="Stipend / CTC"
                className={styles.input}
              />
            </div>

            <div style={{ marginTop: "1rem" }}>
              <input
                type="text"
                name="requiredSkills"
                value={formData.requiredSkills}
                onChange={handleChange}
                placeholder="Skills: React, Node.js, MongoDB"
                className={styles.input}
              />
            </div>

            <div style={{ marginTop: "1rem" }}>
              <textarea
                name="description"
                value={formData.description}
                onChange={handleChange}
                placeholder="Job description..."
                className={styles.textarea}
              />
            </div>

            <div style={{ marginTop: "1rem" }}>
              <button type="submit" disabled={submitting} className={styles.primaryBtn}>
                {submitting ? "Publishing..." : "Publish Job"}
              </button>
            </div>
          </form>
        </div>

        <div className={styles.card}>
          <h2 className={styles.cardTitle}>Posted Jobs</h2>
          {loadingJobs ? (
            <p className={styles.cardText}>Loading...</p>
          ) : jobs.length === 0 ? (
            <p className={styles.cardText}>No jobs posted yet.</p>
          ) : (
            <div className={styles.jobList}>
              {jobs.map((job) => {
                const initials = (job.company || "CL").slice(0, 2).toUpperCase();
                const numericPay = Number(
                  String(job.stipendOrSalary || "").replace(/[^\d]/g, "")
                );
                const formattedPay =
                  numericPay > 0 && !String(job.stipendOrSalary).includes("₹")
                    ? `₹${numericPay.toLocaleString("en-IN")}`
                    : job.stipendOrSalary;

                const jobApplicants = applicantsByJob[job._id] || [];
                const jobUnreadCount = jobApplicants.filter((a) => !a.isRead).length;
                const isExpanded = expandedJobId === job._id;

                return (
                  <div key={job._id} className={styles.jobCard}>
                    <div className={styles.jobCardLeft}>
                      <div className={styles.companyBadge}>{initials}</div>

                      <div style={{ flex: 1, minWidth: 0 }}>
                        <h3 className={styles.jobTitle}>{job.title}</h3>
                        <p className={styles.jobCompanyLine}>
                          {job.company} •{" "}
                          <span style={{ textTransform: "capitalize" }}>{job.location}</span>
                        </p>

                        <div className={styles.jobMetaRow}>
                          <span className={styles.metaPill}>{job.jobType}</span>
                          <span className={styles.metaPill}>
                            {job.experienceLevel || "Fresher (0–1 Yrs)"}
                          </span>
                          {job.batchEligibility && (
                            <span className={styles.metaPill}>Batch: {job.batchEligibility}</span>
                          )}
                        </div>

                        {formattedPay && <div className={styles.salaryText}>{formattedPay}</div>}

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

                        <p className={styles.jobDesc}>{job.description}</p>

                        {isExpanded && (
                          <div
                            style={{
                              marginTop: "1rem",
                              paddingTop: "0.9rem",
                              borderTop: "1px solid #e2e8f0",
                            }}
                          >
                            <p
                              style={{
                                margin: "0 0 0.6rem",
                                fontSize: "0.9rem",
                                fontWeight: 700,
                                color: "#0f172a",
                              }}
                            >
                              Applicants ({jobApplicants.length})
                            </p>

                            {jobApplicants.length === 0 ? (
                              <p style={{ margin: 0, fontSize: "0.85rem", color: "#64748b" }}>
                                No applicants yet.
                              </p>
                            ) : (
                              <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                                {jobApplicants.map((app) => {
                                  const applicant = app.applicantId || {};
                                  const isUnread = !app.isRead;
                                  const appStatus = app.status || "Applied";
                                  const statusStyle = getStatusBadgeStyle(appStatus);
                                  const isBusy =
                                    updatingAppId === app._id ||
                                    updatingStatusAppId === app._id;
                                  const resumeHref = app.resumeUrl
                                    ? app.resumeUrl.startsWith("/uploads")
                                      ? `${API_BASE}${app.resumeUrl}`
                                      : app.resumeUrl
                                    : applicant.username
                                    ? `/resume-preview/${applicant.username}`
                                    : "";

                                  return (
                                    <div
                                      key={app._id}
                                      style={{
                                        padding: "0.8rem 0.95rem",
                                        borderRadius: "10px",
                                        background: isUnread ? "#f0f7ff" : "#f8fafc",
                                        border: isUnread
                                          ? "1px solid #93c5fd"
                                          : "1px solid #e2e8f0",
                                      }}
                                    >
                                      <div
                                        style={{
                                          display: "flex",
                                          justifyContent: "space-between",
                                          alignItems: "center",
                                          gap: "0.5rem",
                                          flexWrap: "wrap",
                                        }}
                                      >
                                        <div
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "0.45rem",
                                            flexWrap: "wrap",
                                          }}
                                        >
                                          <strong style={{ fontSize: "0.94rem", color: "#0f172a" }}>
                                            {applicant.name || applicant.username || "Student"}
                                          </strong>
                                          {applicant.username && (
                                            <span style={{ fontSize: "0.82rem", color: "#64748b" }}>
                                              @{applicant.username}
                                            </span>
                                          )}
                                          <span
                                            style={{
                                              padding: "2px 8px",
                                              borderRadius: "999px",
                                              fontSize: "0.72rem",
                                              fontWeight: 700,
                                              background: statusStyle.background,
                                              color: statusStyle.color,
                                            }}
                                          >
                                            {appStatus}
                                          </span>
                                          <span
                                            style={{
                                              padding: "2px 8px",
                                              borderRadius: "999px",
                                              fontSize: "0.72rem",
                                              fontWeight: 700,
                                              background: isUnread ? "#dbeafe" : "#e2e8f0",
                                              color: isUnread ? "#0a66c2" : "#475569",
                                            }}
                                          >
                                            {isUnread ? "Unread" : "Read"}
                                          </span>
                                        </div>

                                        <div
                                          style={{
                                            display: "flex",
                                            alignItems: "center",
                                            gap: "0.5rem",
                                            flexWrap: "wrap",
                                          }}
                                        >
                                          {resumeHref && (
                                            <a
                                              href={resumeHref}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              style={{
                                                padding: "6px 12px",
                                                borderRadius: "7px",
                                                border: "1px solid #0a66c2",
                                                background: "#ffffff",
                                                color: "#0a66c2",
                                                fontSize: "0.8rem",
                                                fontWeight: 600,
                                                textDecoration: "none",
                                              }}
                                            >
                                              {app.resumeUrl
                                                ? `View Resume (${app.resumeName || "Attached"})`
                                                : "View Profile Resume"}
                                            </a>
                                          )}

                                          <button
                                            type="button"
                                            disabled={isBusy || appStatus === "Shortlisted"}
                                            onClick={() =>
                                              handleStatusChange(job._id, app._id, "Shortlisted")
                                            }
                                            style={{
                                              padding: "6px 11px",
                                              borderRadius: "7px",
                                              border: "1px solid #15803d",
                                              background:
                                                appStatus === "Shortlisted" ? "#dcfce7" : "#ffffff",
                                              color: "#15803d",
                                              fontSize: "0.8rem",
                                              fontWeight: 600,
                                              cursor:
                                                isBusy || appStatus === "Shortlisted"
                                                  ? "default"
                                                  : "pointer",
                                            }}
                                          >
                                            {appStatus === "Shortlisted"
                                              ? "Shortlisted"
                                              : "Shortlist"}
                                          </button>

                                          <button
                                            type="button"
                                            disabled={isBusy || appStatus === "Rejected"}
                                            onClick={() =>
                                              handleStatusChange(job._id, app._id, "Rejected")
                                            }
                                            style={{
                                              padding: "6px 11px",
                                              borderRadius: "7px",
                                              border: "1px solid #b91c1c",
                                              background:
                                                appStatus === "Rejected" ? "#fee2e2" : "#ffffff",
                                              color: "#b91c1c",
                                              fontSize: "0.8rem",
                                              fontWeight: 600,
                                              cursor:
                                                isBusy || appStatus === "Rejected"
                                                  ? "default"
                                                  : "pointer",
                                            }}
                                          >
                                            {appStatus === "Rejected" ? "Rejected" : "Reject"}
                                          </button>

                                          {isUnread && (
                                            <button
                                              type="button"
                                              disabled={isBusy}
                                              onClick={() => handleMarkAsRead(job._id, app._id)}
                                              style={{
                                                padding: "6px 12px",
                                                borderRadius: "7px",
                                                border: "none",
                                                background: "#0a66c2",
                                                color: "#ffffff",
                                                fontSize: "0.8rem",
                                                fontWeight: 600,
                                                cursor: "pointer",
                                              }}
                                            >
                                              {updatingAppId === app._id
                                                ? "Saving..."
                                                : "Mark as Read"}
                                            </button>
                                          )}
                                        </div>
                                      </div>

                                      {applicant.email && (
                                        <p
                                          style={{
                                            margin: "0.2rem 0 0",
                                            fontSize: "0.83rem",
                                            color: "#334155",
                                          }}
                                        >
                                          {applicant.email}
                                        </p>
                                      )}

                                      {app.coverNote && (
                                        <p
                                          style={{
                                            margin: "0.45rem 0 0",
                                            fontSize: "0.87rem",
                                            color: "#1e293b",
                                          }}
                                        >
                                          <strong>Note:</strong> {app.coverNote}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className={styles.jobActions}>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedJobId((prev) => (prev === job._id ? null : job._id))
                        }
                        className={styles.logoutBtn}
                      >
                        {isExpanded
                          ? "Hide Applicants"
                          : `Applicants (${jobApplicants.length})`}
                        {jobUnreadCount > 0 ? ` • ${jobUnreadCount} Unread` : ""}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteJob(job._id)}
                        className={styles.logoutBtn}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  );
}