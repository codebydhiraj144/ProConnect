import React, { useEffect, useState, useCallback } from "react";
import { useRouter } from "next/router";
import axios from "axios";
import UserLayout from "@/layout/UserLayout";
import styles from "./recruiterjobs.module.css";

const API_BASE = "http://localhost:9090";

export default function RecruiterJobsPage() {
  const router = useRouter();

  const [token, setToken] = useState("");
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [applicantsByJob, setApplicantsByJob] = useState({});
  const [expandedJobId, setExpandedJobId] = useState(null);
  const [loadingJobId, setLoadingJobId] = useState(null);
  const [updatingAppId, setUpdatingAppId] = useState(null);

  useEffect(() => {
    const savedToken = localStorage.getItem("token");
    if (!savedToken) {
      router.push("/login");
      return;
    }
    setToken(savedToken);
  }, [router]);

  const fetchMyJobs = useCallback(async (authToken) => {
    if (!authToken) return;
    setLoading(true);
    try {
      const res = await axios.get(`${API_BASE}/jobs/my`, {
        params: { token: authToken },
      });
      setJobs(res.data?.jobs || []);
    } catch (err) {
      console.error("Failed to fetch jobs:", err);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      fetchMyJobs(token);
    }
  }, [token, fetchMyJobs]);

  const loadApplicants = useCallback(
    async (jobId) => {
      if (!token) return;
      setLoadingJobId(jobId);
      try {
        const res = await axios.get(`${API_BASE}/applications/job/${jobId}`, {
          params: { token },
        });
        setApplicantsByJob((prev) => ({
          ...prev,
          [jobId]: res.data?.applications || [],
        }));
      } catch (err) {
        console.error("Failed to load applicants:", err);
        setApplicantsByJob((prev) => ({
          ...prev,
          [jobId]: [],
        }));
      } finally {
        setLoadingJobId(null);
      }
    },
    [token]
  );

  const handleToggleJobApplicants = async (jobId) => {
    if (expandedJobId === jobId) {
      setExpandedJobId(null);
      return;
    }
    setExpandedJobId(jobId);
    await loadApplicants(jobId);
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
      console.error("Failed to mark application as read:", err);
    } finally {
      setUpdatingAppId(null);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!token || !jobId) return;
    try {
      await axios.delete(`${API_BASE}/jobs/${jobId}`, {
        params: { token },
      });
      setJobs((prev) => prev.filter((job) => job._id !== jobId));
      if (expandedJobId === jobId) {
        setExpandedJobId(null);
      }
    } catch (err) {
      console.error("Failed to delete job:", err);
    }
  };

  const formatPay = (pay) => {
    if (!pay) return "";
    const digits = Number(String(pay).replace(/[^\d]/g, ""));
    return digits > 0 && !String(pay).includes("₹")
      ? `₹${digits.toLocaleString("en-IN")}`
      : pay;
  };

  return (
    <UserLayout>
      <div className={styles.container}>
        <div className={styles.header}>
          <div>
            <span className={styles.badge}>Recruiter Workspace</span>
            <h1 className={styles.title}>Posted Jobs & Applications</h1>
            <p className={styles.subtitle}>
              Review candidates who applied to your openings and mark applications as read.
            </p>
          </div>
          <button
            type="button"
            onClick={() => router.push("/recruiter/dashboard")}
            className={styles.primaryBtn}
          >
            + Post New Job
          </button>
        </div>

        {loading ? (
          <div className={styles.emptyCard}>Loading your posted jobs...</div>
        ) : jobs.length === 0 ? (
          <div className={styles.emptyCard}>
            No jobs posted yet. Click &ldquo;Post New Job&rdquo; to publish your first opening.
          </div>
        ) : (
          <div className={styles.jobList}>
            {jobs.map((job) => {
              const initials = (job.company || "CL").slice(0, 2).toUpperCase();
              const payLabel = formatPay(job.stipendOrSalary);
              const isExpanded = expandedJobId === job._id;
              const applicants = applicantsByJob[job._id] || [];
              const unreadCount = applicants.filter((a) => !a.isRead).length;

              return (
                <div key={job._id} className={styles.jobCard}>
                  <div className={styles.jobTopRow}>
                    <div className={styles.jobLeft}>
                      <div className={styles.companyBadge}>{initials}</div>
                      <div>
                        <h2 className={styles.jobTitle}>{job.title}</h2>
                        <p className={styles.companyLine}>
                          {job.company} • {job.location || "Remote"}
                        </p>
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
                        <p className={styles.description}>{job.description}</p>
                      </div>
                    </div>

                    <div className={styles.actions}>
                      <button
                        type="button"
                        onClick={() => handleToggleJobApplicants(job._id)}
                        className={styles.secondaryBtn}
                      >
                        {isExpanded ? "Hide Applicants" : "View Applicants"}
                        {isExpanded && unreadCount > 0 ? ` (${unreadCount} Unread)` : ""}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteJob(job._id)}
                        className={styles.dangerBtn}
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <div className={styles.applicantsSection}>
                      <h3 className={styles.applicantsHeading}>
                        Applicants ({applicants.length})
                      </h3>

                      {loadingJobId === job._id ? (
                        <p className={styles.mutedText}>Loading applicants...</p>
                      ) : applicants.length === 0 ? (
                        <p className={styles.mutedText}>No one has applied to this role yet.</p>
                      ) : (
                        <div className={styles.applicantList}>
                          {applicants.map((app) => {
                            const applicant = app.applicantId || {};
                            const isUnread = !app.isRead;

                            return (
                              <div
                                key={app._id}
                                className={`${styles.applicantCard} ${
                                  isUnread ? styles.unreadCard : styles.readCard
                                }`}
                              >
                                <div className={styles.applicantTop}>
                                  <div>
                                    <div className={styles.applicantNameRow}>
                                      <strong className={styles.applicantName}>
                                        {applicant.name || applicant.username || "Student"}
                                      </strong>
                                      {applicant.username && (
                                        <span className={styles.handle}>
                                          @{applicant.username}
                                        </span>
                                      )}
                                      <span
                                        className={
                                          isUnread ? styles.unreadBadge : styles.readBadge
                                        }
                                      >
                                        {isUnread ? "Unread" : "Read"}
                                      </span>
                                    </div>
                                    {applicant.email && (
                                      <p className={styles.applicantEmail}>{applicant.email}</p>
                                    )}
                                    {app.createdAt && (
                                      <p className={styles.appliedDate}>
                                        Applied on{" "}
                                        {new Date(app.createdAt).toLocaleDateString("en-IN", {
                                          day: "numeric",
                                          month: "short",
                                          year: "numeric",
                                        })}
                                      </p>
                                    )}
                                  </div>

                                  {isUnread && (
                                    <button
                                      type="button"
                                      disabled={updatingAppId === app._id}
                                      onClick={() => handleMarkAsRead(job._id, app._id)}
                                      className={styles.markReadBtn}
                                    >
                                      {updatingAppId === app._id ? "Saving..." : "Mark as Read"}
                                    </button>
                                  )}
                                </div>

                                {app.coverNote && (
                                  <p className={styles.coverNote}>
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
              );
            })}
          </div>
        )}
      </div>
    </UserLayout>
  );
}