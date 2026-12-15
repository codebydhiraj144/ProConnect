import React, { useEffect, useState, useRef } from 'react';
import { useRouter } from 'next/router';
import { useDispatch, useSelector } from 'react-redux';
import { 
  getAllposts, 
  deletePost, 
  incrementLikes, 
  getAllComments, 
  postComment 
} from '@/config/redux/action/postAction';
import { resetpostId } from '@/config/redux/reducer/postReducer';
import { getAboutUser } from '@/config/redux/action/authAction';
import { clientServer, BASE_URL } from '@/config';
import UserLayout from '@/layout/UserLayout';
import DashboardLayout from '@/layout/DashboardLayout';
import styles from './index.module.css';

export default function ProfilePage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const fileInputRef = useRef(null);
  const bannerInputRef = useRef(null);
 

  const authState = useSelector((state) => state.auth);
  const postsState = useSelector((state) => state.post);

  // Profile data states
  const [name, setName] = useState('');
  const [headline, setHeadline] = useState('');
  const [aboutBio, setAboutBio] = useState('');
  const [isExpanded, setIsExpanded] = useState(false);
  const [phone, setPhone] = useState('');
  const [location, setLocation] = useState('');
  const [github, setGithub] = useState('');
  const [pastWork, setPastWork] = useState([]);
  const [education, setEducation] = useState([]);
  const [skills, setSkills] = useState([]);
  const [projects, setProjects] = useState([]);
  const [certifications, setCertifications] = useState([]);
  const [localAvatarPreview, setLocalAvatarPreview] = useState(null);
  const [localBannerPreview, setLocalBannerPreview] = useState(null);
  const [commentText, setCommentText] = useState('');

  // Modals visibility and form states
  const [isEditIntroOpen, setIsEditIntroOpen] = useState(false);
  const [editFormData, setEditFormData] = useState({ name: '', headline: '', phone: '', location: '', github: '' });

  const [isAddAboutOpen, setIsAddAboutOpen] = useState(false);
  const [aboutFormText, setAboutFormText] = useState('');

  const [isAddWorkOpen, setIsAddWorkOpen] = useState(false);
  const [workForm, setWorkForm] = useState({ company: '', position: '', years: '' });

  const [isAddEduOpen, setIsAddEduOpen] = useState(false);
  const [eduForm, setEduForm] = useState({ school: '', degree: '', year: '', percentage: '' });

  const [isAddProjectOpen, setIsAddProjectOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ title: '', techStack: '', description: '', link: '' });
const [expandedProjects, setExpandedProjects] = useState({});
  const [isAddSkillOpen, setIsAddSkillOpen] = useState(false);
  const [skillInput, setSkillInput] = useState('');

  const [isAddCertOpen, setIsAddCertOpen] = useState(false);
  const [certForm, setCertForm] = useState({ title: '', issuer: '', issueDate: '' });

  // Initial user and post fetch
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/login');
    } else {
      dispatch(getAboutUser({ token }));
      dispatch(getAllposts());
    }
  }, [dispatch, router]);

  const profile = authState.user || {};
  const user = profile.userId || {};
  const currentLoggedInId = user._id || profile.userId || authState.user?._id;

  // Clean Avatar URL resolver
  const getAvatarUrl = () => {
    if (localAvatarPreview) return localAvatarPreview;

    const raw =
      user.profilepicture ||
      user.profilePicture ||
      profile.profilepicture ||
      profile.profilePicture;

    if (!raw || raw === 'default.jpg' || raw.includes('default.jpg')) {
      return 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
    }

    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      return raw;
    }

    const cleanFilename = raw
      .replace(/\\/g, '/')
      .replace(/^uploads\//i, '')
      .replace(/^\/+/, '');

    return `${BASE_URL}/${cleanFilename}`;
  };

  // Clean Banner URL resolver
  const getBannerUrl = () => {
    if (localBannerPreview) return localBannerPreview;

    const raw =
      user.coverPicture ||
      user.coverpicture ||
      profile.coverPicture ||
      profile.coverpicture;

    if (!raw || raw === 'default.jpg') {
      return 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?auto=format&fit=crop&w=1000&q=80';
    }

    if (raw.startsWith('http://') || raw.startsWith('https://')) {
      return raw;
    }

    const cleanFilename = String(raw)
      .replace(/\\/g, '/')
      .replace(/^uploads\//i, '')
      .replace(/^\/+/, '');

    return `${BASE_URL}/${cleanFilename}`;
  };
  // Safe sync profile data to state
  useEffect(() => {
  if (profile && (user._id || profile._id)) {
   setName(user.name || profile.name || '');
    setHeadline(profile.currentPost || user.currentPost || ''); // <--- Top headline only
    setAboutBio(profile.bio || user.bio || '');
    setPhone(profile.phone || '');
      setLocation(profile.location || '');
      setGithub(profile.github || '');
      setPastWork(profile.pastWork || []);
      setEducation(profile.education || []);
      setSkills(profile.skills || []);
      setProjects(profile.projects || []);
      setCertifications(profile.certifications || []);
    }
  }, [profile, user._id]);

  // Profile Picture Upload
  const handleAvatarChange = async (e) => {
    const file = e.target.files[0];
    const token = localStorage.getItem('token');
    if (!file || !token) return;

    setLocalAvatarPreview(URL.createObjectURL(file));

    const data = new FormData();
    data.append('token', token);
    data.append('profile_picture', file);

    try {
      await clientServer.post('/update_profile_picture', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      dispatch(getAboutUser({ token }));
    } catch (err) {
      setLocalAvatarPreview(null);
      alert(err.response?.data?.message || 'Failed to update avatar');
    }
  };

  // Cover Banner Upload
  const handleBannerChange = async (e) => {
    const file = e.target.files?.[0];
    const token = localStorage.getItem('token');
    if (!file || !token) return;

    const previewUrl = URL.createObjectURL(file);
    setLocalBannerPreview(previewUrl);

    const data = new FormData();
    data.append('token', token);
    data.append('cover_picture', file);

    try {
      await clientServer.post('/update_cover_picture', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      await dispatch(getAboutUser({ token }));
      setLocalBannerPreview(null);
    } catch (err) {
      setLocalBannerPreview(null);
      alert(err.response?.data?.message || 'Failed to update cover picture');
    } finally {
      e.target.value = '';
    }
  };

  

 // Navigate to frontend print preview page
  const handleDownloadResume = () => {
    const profileIdentifier = user.username || currentLoggedInId;

    if (!profileIdentifier) {
      alert("Profile identifier not found");
      return;
    }

    router.push(`/resume-preview/${profileIdentifier}`);
  };
  // Save Edit Intro
  const handleSaveIntro = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      if (editFormData.name !== name) {
        await clientServer.post('/user_update', {
          token,
          name: editFormData.name,
        });
      }

      await clientServer.post('/update_profile_data', {
        token,
        currentPost: editFormData.headline, // Saves to Headline field under name
        bio: aboutBio,                       // Leaves your separate About section untouched!
        phone: editFormData.phone,
        location: editFormData.location,
        github: editFormData.github,
        pastWork,
        education,
        skills,
        projects,
        certifications,
      });

      setName(editFormData.name);
      setHeadline(editFormData.headline);
      setPhone(editFormData.phone);
      setLocation(editFormData.location);
      setGithub(editFormData.github);
      setIsEditIntroOpen(false);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert(err.response?.data?.message || 'Error updating profile');
    }
  };
 // About Handler (Updates ONLY bio)
  const handleAddAbout = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token) return;

    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutFormText,         // Saves ONLY to the About bio field
        currentPost: headline,      // Keeps headline safe and untouched
        phone,
        location,
        github,
        pastWork,
        education,
        skills,
        projects,
        certifications,
      });
      setAboutBio(aboutFormText);
      setIsAddAboutOpen(false);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error updating bio');
    }
  };

  // Work Experience Handlers
  const handleAddWork = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token || !workForm.company || !workForm.position || !workForm.years) return;

    const updated = [...pastWork, workForm];
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,             // Preserves separate aboutBio
        currentPost: headline,     // Preserves separate headline
        phone,
        location,
        github,
        pastWork: updated,
        education,
        skills,
        projects,
        certifications,
      });
      setPastWork(updated);
      setWorkForm({ company: '', position: '', years: '' });
      setIsAddWorkOpen(false);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error adding experience');
    }
  };

  const handleDeleteWork = async (index) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const updated = pastWork.filter((_, idx) => idx !== index);
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork: updated,
        education,
        skills,
        projects,
        certifications,
      });
      setPastWork(updated);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error deleting experience');
    }
  };

  // Education Handlers
  const handleAddEducation = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token || !eduForm.school || !eduForm.degree) return;

    const updated = [...education, eduForm];
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork,
        education: updated,
        skills,
        projects,
        certifications,
      });
      setEducation(updated);
      setEduForm({ school: '', degree: '', year: '', percentage: '' });
      setIsAddEduOpen(false);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error adding education');
    }
  };

  const handleDeleteEducation = async (index) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const updated = education.filter((_, idx) => idx !== index);
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork,
        education: updated,
        skills,
        projects,
        certifications,
      });
      setEducation(updated);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error deleting education');
    }
  };

  // Projects Handlers
  const handleAddProject = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token || !projectForm.title) return;

    const updated = [...projects, projectForm];
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork,
        education,
        skills,
        projects: updated,
        certifications,
      });
      setProjects(updated);
      setProjectForm({ title: '', techStack: '', description: '', link: '' });
      setIsAddProjectOpen(false);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error adding project');
    }
  };

  const handleDeleteProject = async (index) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const updated = projects.filter((_, idx) => idx !== index);
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork,
        education,
        skills,
        projects: updated,
        certifications,
      });
      setProjects(updated);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error deleting project');
    }
  };

  // Certifications Handlers
  const handleAddCertification = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token || !certForm.title) return;

    const updated = [...certifications, certForm];
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork,
        education,
        skills,
        projects,
        certifications: updated,
      });
      setCertifications(updated);
      setCertForm({ title: '', issuer: '', issueDate: '' });
      setIsAddCertOpen(false);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error adding certification');
    }
  };

  const handleDeleteCertification = async (index) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const updated = certifications.filter((_, idx) => idx !== index);
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork,
        education,
        skills,
        projects,
        certifications: updated,
      });
      setCertifications(updated);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error deleting certification');
    }
  };

  // Skills Handlers
  const handleAddSkill = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('token');
    if (!token || !skillInput.trim()) return;

    const updated = [...skills, skillInput.trim()];
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork,
        education,
        skills: updated,
        projects,
        certifications,
      });
      setSkills(updated);
      setSkillInput('');
      setIsAddSkillOpen(false);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error adding skill');
    }
  };

  const handleDeleteSkill = async (skillToRemove) => {
    const token = localStorage.getItem('token');
    if (!token) return;
    const updated = skills.filter((s) => s !== skillToRemove);
    try {
      await clientServer.post('/update_profile_data', {
        token,
        bio: aboutBio,
        currentPost: headline,
        phone,
        location,
        github,
        pastWork,
        education,
        skills: updated,
        projects,
        certifications,
      });
      setSkills(updated);
      dispatch(getAboutUser({ token }));
    } catch (err) {
      alert('Error removing skill');
    }
  };

  // Robust User Posts Filter for Personal Profile Page
  const userPosts = (postsState.posts || []).filter((p) => {
    const postAuthorId = p.userId?._id || p.userId?.id || (typeof p.userId === 'string' ? p.userId : null) || p.user?._id || p.user;
    return currentLoggedInId && postAuthorId && String(postAuthorId).trim() === String(currentLoggedInId).trim();
  });

  // Post Actions
  const handleDeletePost = async (postId) => {
    await dispatch(deletePost({ post_id: postId }));
    dispatch(getAllposts());
  };

  const handleAddComment = async () => {
    if (!commentText.trim() || !postsState.postId) return;
    await dispatch(postComment({ post_id: postsState.postId, commentBody: commentText }));
    setCommentText('');
    dispatch(getAllComments({ post_id: postsState.postId }));
    dispatch(getAllposts());
  };

  return (
    <UserLayout>
      <DashboardLayout>
        <div className={styles.container}>
          {/* Banner & Avatar Section */}
          <div className={styles.bannerContainer} style={{ position: 'relative' }}>
            <img 
              src={getBannerUrl()} 
              alt="Banner" 
              className={styles.bannerImg} 
              onClick={() => bannerInputRef.current?.click()}
              style={{ cursor: 'pointer', width: '100%', height: '200px', objectFit: 'cover' }}
              title="Click to change cover photo"
            />
            <input
              type="file"
              ref={bannerInputRef}
              style={{ display: 'none' }}
              accept="image/*"
              onChange={handleBannerChange}
            />
            <div 
              onClick={() => bannerInputRef.current?.click()}
              style={{
                position: 'absolute', top: '16px', right: '16px', cursor: 'pointer',
                background: 'rgba(0, 0, 0, 0.6)', color: '#fff', padding: '6px 12px',
                borderRadius: '6px', fontSize: '0.85rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '5px'
              }}
            >
              ✏️ Change Cover
            </div>

            <input
              type="file"
              ref={fileInputRef}
              style={{ display: 'none' }}
              accept="image/*"
              onChange={handleAvatarChange}
            />
            <div
              className={styles.avatarWrapper}
              onClick={(e) => {
                e.stopPropagation();
                fileInputRef.current?.click();
              }}
              style={{ cursor: 'pointer' }}
              title="Click to change profile picture"
            >
              <img
                src={getAvatarUrl()}
                alt={name || 'Profile'}
                className={styles.avatarImg}
                onError={(e) => {
                  e.target.onerror = null;
                  e.target.src = 'https://cdn-icons-png.flaticon.com/512/149/149071.png';
                }}
              />
              <div className={styles.avatarOverlay}>Change</div>
            </div>
          </div>

         {/* Profile Header Details */}
 <div className={styles.profileHeader}>
   <div className={styles.mainDetails}>
     <div className={styles.nameRow}>
       <h2 className={styles.name}>{name || user.name || 'User'}</h2>
       {/* Removed the username handle span here to mirror LinkedIn style */}
     </div>
     
     {/* Headline Display Block */}
     {headline && (
       <p style={{ fontSize: '0.95rem', color: '#4b5563', margin: '4px 0 6px 0', fontWeight: '500' }}>
         {headline}
       </p>
     )}

     <div className={styles.networkStats}>
       {authState.connections?.length || 0} Connections
     </div>
   </div>

   <div className={styles.headerActions}>
     <button
       type="button"
       className={styles.editPencilBtn}
       onClick={() => {
         setEditFormData({ 
           name: name || user.name || '', 
           headline: headline || '', 
           phone: phone || '', 
           location: location || '', 
           github: github || '' 
         });
         setIsEditIntroOpen(true);
       }}
       title="Edit Intro"
     >
       <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
         <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z" />
       </svg>
     </button>
    
     <button type="button" className={styles.resumeBtn} onClick={handleDownloadResume}>
       Download Resume
     </button>
   </div>
 </div>
{/* --- ABOUT SECTION (LinkedIn Style with See More) --- */}
<div className={styles.sectionBlock}>
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <h3>About</h3>
    {aboutBio && (
      <button 
        type="button" 
        onClick={() => { setAboutFormText(aboutBio); setIsAddAboutOpen(true); }}
        style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: '0.9rem', color: '#0a66c2', fontWeight: '500' }}
      >
        ✏️ Edit Bio
      </button>
    )}
  </div>

  <div className={styles.cardRow}>
    {aboutBio && (() => {
      const isLongText = aboutBio.length > 220;
      const displayedText = isExpanded || !isLongText ? aboutBio : aboutBio.slice(0, 220) + '...';

      return (
        <div className={styles.itemCard} style={{ position: 'relative' }}>
          <button
            type="button"
            className={styles.deleteBtn}
            onClick={async () => {
              const token = localStorage.getItem('token');
              if (!token) return;
              try {
                await clientServer.post('/update_profile_data', {
                  token, currentPost: headline, bio: '', phone, location, github, pastWork, education, skills, projects, certifications,
                });
                setAboutBio('');
                dispatch(getAboutUser({ token }));
              } catch (err) {
                alert('Error clearing bio');
              }
            }}
            title="Remove Bio"
          >
            ×
          </button>
          
          <div className={styles.cardSubtitle} style={{ marginTop: '0.4rem', whiteSpace: 'pre-line', lineHeight: '1.5', color: '#374151' }}>
            {displayedText}
          </div>

          {isLongText && (
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#6b7280',
                fontWeight: '600',
                cursor: 'pointer',
                padding: '4px 0 0 0',
                fontSize: '0.85rem',
                marginTop: '4px'
              }}
            >
              {isExpanded ? '...less' : '...more'}
            </button>
          )}
        </div>
      );
    })()}
  </div>

  {!aboutBio && (
    <button type="button" className={styles.addBtn} onClick={() => { setAboutFormText(''); setIsAddAboutOpen(true); }}>
      + Add Bio
    </button>
  )}
</div>   
  {/* --- PROJECTS SECTION --- */}
<div className={styles.sectionBlock}>
  <h3>Projects</h3>
  <div className={styles.cardRow}>
    {projects && projects.map((proj, idx) => {
      let rawDesc = proj.description || "";
      let descriptionList = [];

      if (Array.isArray(rawDesc)) {
        descriptionList = rawDesc.flatMap(item => 
          typeof item === 'string' ? item.split(/(?:\r?\n)+|\.\s+/) : [item]
        );
      } else if (typeof rawDesc === 'string') {
        descriptionList = rawDesc.split(/(?:\r?\n)+|\.\s+/);
      }

      descriptionList = descriptionList.map(s => (s != null ? String(s).trim() : '')).filter(Boolean);

      // Truncation logic: show first 2 points unless expanded
      const isProjectExpanded = expandedProjects[idx] || false;
      const hasManyPoints = descriptionList.length > 2;
      const visiblePoints = isProjectExpanded || !hasManyPoints ? descriptionList : descriptionList.slice(0, 2);

      return (
        <div key={idx} className={styles.itemCard} style={{ position: 'relative', paddingRight: '2rem' }}>
          <button type="button" className={styles.deleteBtn} onClick={() => handleDeleteProject(idx)} title="Remove Project">×</button>
          
          <h4 className={styles.cardTitle} style={{ fontWeight: '600', fontSize: '1rem', color: '#1f2937' }}>
            {proj.title}
          </h4>

          {proj.techStack && (
            <p style={{ fontSize: '0.85rem', color: '#4b5563', margin: '2px 0 6px 0' }}>
              <strong>Tech Stack:</strong> {proj.techStack}
            </p>
          )}

          {descriptionList.length > 0 ? (
            <div>
              <ul style={{ paddingLeft: '1.2rem', margin: '4px 0', fontSize: '0.9rem', color: '#374151', listStyleType: 'disc' }}>
                {visiblePoints.map((point, i) => {
                  const cleaned = String(point).replace(/\.$/, '');
                  return cleaned ? (
                    <li key={i} style={{ marginBottom: '4px', lineHeight: '1.4', display: 'list-item' }}>
                      {cleaned}.
                    </li>
                  ) : null;
                })}
              </ul>

              {hasManyPoints && (
                <button
                  type="button"
                  onClick={() => setExpandedProjects(prev => ({ ...prev, [idx]: !isProjectExpanded }))}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#0a66c2',
                    fontWeight: 600,
                    cursor: 'pointer',
                    padding: 0,
                    marginTop: '2px',
                    fontSize: '0.85rem'
                  }}
                >
                  {isProjectExpanded ? '...less' : '...more'}
                </button>
              )}
            </div>
          ) : (
            <p style={{ margin: '6px 0', fontSize: '0.9rem', color: '#374151', lineHeight: '1.5' }}>
              {proj.description || ''}
            </p>
          )}

          {proj.link && (
            <a href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.85rem', color: '#0a66c2', textDecoration: 'none', display: 'inline-block', marginTop: '4px' }}>
              View Project ↗
            </a>
          )}
        </div>
      );
    })}
  </div>
  <button type="button" className={styles.addBtn} onClick={() => { setProjectForm({ title: '', techStack: '', description: '', link: '' }); setIsAddProjectOpen(true); }}>
    + Add Project
  </button>
</div>

          {/* --- EXPERIENCE SECTION --- */}
          <div className={styles.sectionBlock}>
            <h3>Experience</h3>
            <div className={styles.cardRow}>
              {pastWork && pastWork.map((work, idx) => (
                <div key={idx} className={styles.itemCard} style={{ position: 'relative' }}>
                  <button type="button" className={styles.deleteBtn} onClick={() => handleDeleteWork(idx)} title="Remove Experience">×</button>
                  <h4 className={styles.cardTitle}>{work.position}</h4>
                  <p className={styles.cardSubtitle}>{work.company} {work.years ? `• ${work.years}` : ''}</p>
                </div>
              ))}
            </div>
            <button type="button" className={styles.addBtn} onClick={() => setIsAddWorkOpen(true)}>+ Add Experience</button>
          </div>

          {/* --- EDUCATION SECTION --- */}
          <div className={styles.sectionBlock}>
            <h3>Education</h3>
            <div className={styles.cardRow}>
              {education && education.map((edu, idx) => (
                <div key={idx} className={styles.itemCard} style={{ position: 'relative' }}>
                  <button type="button" className={styles.deleteBtn} onClick={() => handleDeleteEducation(idx)} title="Remove Education">×</button>
                  <h4 className={styles.cardTitle}>{edu.school}</h4>
                  <p className={styles.cardSubtitle}>{edu.degree} {edu.year ? `• ${edu.year}` : ''} {edu.percentage ? `• Grade/Score: ${edu.percentage}` : ''}</p>
                </div>
              ))}
            </div>
            <button type="button" className={styles.addBtn} onClick={() => setIsAddEduOpen(true)}>+ Add Education</button>
          </div>

          {/* --- SKILLS SECTION --- */}
          <div className={styles.sectionBlock}>
            <h3>Skills</h3>
            <div className={styles.cardRow} style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {skills && skills.map((skill, idx) => (
                <div key={idx} style={{ background: '#f3f4f6', padding: '6px 12px', borderRadius: '20px', display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.9rem' }}>
                  <span>{skill}</span>
                  <button type="button" onClick={() => handleDeleteSkill(skill)} style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontWeight: 'bold', color: '#ef4444' }}>×</button>
                </div>
              ))}
            </div>
            <button type="button" className={styles.addBtn} style={{ marginTop: '10px' }} onClick={() => setIsAddSkillOpen(true)}>+ Add Skill</button>
          </div>

          {/* --- CERTIFICATIONS SECTION --- */}
          <div className={styles.sectionBlock}>
            <h3>Certifications</h3>
            <div className={styles.cardRow}>
              {certifications && certifications.map((cert, idx) => (
                <div key={idx} className={styles.itemCard} style={{ position: 'relative' }}>
                  <button type="button" className={styles.deleteBtn} onClick={() => handleDeleteCertification(idx)} title="Remove Certification">×</button>
                  <h4 className={styles.cardTitle}>{typeof cert === 'string' ? cert : cert.title}</h4>
                  <p className={styles.cardSubtitle}>{cert.issuer ? `${cert.issuer}` : ''} {cert.issueDate ? `(${cert.issueDate})` : ''}</p>
                </div>
              ))}
            </div>
            <button type="button" className={styles.addBtn} onClick={() => setIsAddCertOpen(true)}>+ Add Certification</button>
          </div>
{/* --- POSTS SECTION --- */}
          <div className={styles.sectionBlock}>
            <h3>Posts ({userPosts.length})</h3>

            <div className={styles.postsContainer}>
              {userPosts.length > 0 ? (
                userPosts.map((post) => {
                  const isLikedByMe = Array.isArray(post.likes) && post.likes.some(
                    (id) => String(id) === String(currentLoggedInId)
                  );

                  const likesCount = Array.isArray(post.likes) ? post.likes.length : (post.likes || 0);
                  const commentsCount = typeof post.comments === 'number'
                    ? post.comments
                    : Array.isArray(post.comments)
                    ? post.comments.length
                    : 0;

                  return (
                    <div key={post._id} className={styles.singleCard}>
                      {/* Author Header & Body Text */}
                      <div className={styles.singleCard__profileContainer}>
                        <img 
                          className={styles.userProfile} 
                          src={getAvatarUrl()} 
                          alt="profile"
                          style={{
                            borderRadius: '50%',
                            width: '48px',
                            height: '48px',
                            objectFit: 'cover'
                          }}
                        />

                        <div style={{ width: '100%' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
                            <p style={{ fontWeight: 'bold', margin: 0 }}>{name || user.name}</p>

                            <div 
                              onClick={() => handleDeletePost(post._id)}
                              style={{ cursor: 'pointer', display: 'flex', alignItems: 'center' }}
                              title="Delete Post"
                            >
                              <svg 
                                style={{ height: '20px', color: 'red' }} 
                                xmlns="http://www.w3.org/2000/svg" 
                                fill="none" 
                                viewBox="0 0 24 24" 
                                strokeWidth={1.5} 
                                stroke="currentColor"
                              >
                                <path strokeLinecap="round" strokeLinejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                              </svg>
                            </div>
                          </div>

                          <p style={{ color: 'grey', margin: 0, fontSize: '0.85rem' }}>@{user.username || 'username'}</p>
                          <p style={{ paddingTop: '0.8rem', margin: 0 }}>{post.body}</p>
                        </div>
                      </div>

                      {/* Post Media image strictly constrained */}
                      {post.media && (
                        <div className={styles.singleCard__image}>
                          <img 
                            src={`${BASE_URL}/${post.media.replace(/\\/g, '/').replace(/^uploads\//i, '')}`} 
                            alt="post-media" 
                            onError={(e) => {
                              e.target.style.display = 'none';
                            }}
                          />
                        </div>
                      )}

                      {/* Options Row with Like, Comment, and Share */}
                      <div className={styles.optionsContainer}>
                        {/* Like Action */}
                        <div 
                          onClick={async () => {
                            await dispatch(incrementLikes({ post_id: post._id }));
                            dispatch(getAllposts());
                          }}
                          className={styles.singleoption__optioncontainer}
                        >
                          <svg 
                            xmlns="http://www.w3.org/2000/svg" 
                            fill={isLikedByMe ? 'currentColor' : 'none'} 
                            viewBox="0 0 24 24" 
                            strokeWidth={1.5} 
                            stroke="currentColor"
                            style={{ color: isLikedByMe ? '#0a66c2' : 'inherit', height: '20px', width: '20px' }}
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6.633 10.25c.806 0 1.533-.446 2.031-1.08a9.041 9.041 0 0 1 2.861-2.4c.723-.384 1.35-.956 1.653-1.715a4.498 4.498 0 0 0 .322-1.672V2.75a.75.75 0 0 1 .75-.75 2.25 2.25 0 0 1 2.25 2.25c0 1.152-.26 2.243-.723 3.218-.266.558.107 1.282.725 1.282m0 0h3.126c1.026 0 1.945.694 2.054 1.715.045.422.068.85.068 1.285a11.95 11.95 0 0 1-2.649 7.521c-.388.482-.987.729-1.605.729H13.48c-.483 0-.964-.078-1.423-.23l-3.114-1.04a4.501 4.501 0 0 0-1.423-.23H5.904m10.598-9.75H14.25M5.904 18.5c.083.205.173.405.27.602.197.4-.078.898-.523.898h-.908c-.889 0-1.713-.518-1.972-1.368a12 12 0 0 1-.521-3.507c0-1.553.295-3.036.831-4.398C3.387 9.953 4.167 9.5 5 9.5h1.053c.472 0 .745.556.5.96a8.958 8.958 0 0 0-1.302 4.665c0 1.194.232 2.333.654 3.375Z" />
                          </svg>
                          <p>{likesCount}</p>
                        </div>

                        {/* Comment Action */}
                        <div 
                          onClick={() => {
                            dispatch(getAllComments({ post_id: post._id }));
                          }} 
                          className={styles.singleoption__optioncontainer}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ height: '20px', width: '20px' }}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 20.25c4.97 0 9-3.694 9-8.25s-4.03-8.25-9-8.25S3 7.444 3 12c0 2.104.859 4.023 2.273 5.48.432.447.74 1.04.586 1.641a4.483 4.483 0 0 1-.923 1.785A5.969 5.969 0 0 0 6 21c1.282 0 2.47-.402 3.445-1.087.81.22 1.668.337 2.555.337Z" />
                          </svg>
                          <p>{commentsCount}</p>
                        </div>

                        {/* Share Action */}
                        <div 
                          onClick={async () => {
                            const postUrl = `${window.location.origin}/dashboard#${post._id}`;
                            if (navigator.share) {
                              try {
                                await navigator.share({
                                  title: 'CareerLoop Post',
                                  text: post.body,
                                  url: postUrl,
                                });
                              } catch (err) {}
                            } else {
                              await navigator.clipboard.writeText(postUrl);
                              alert('Post link copied to clipboard!');
                            }
                          }}
                          className={styles.singleoption__optioncontainer}
                        >
                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" style={{ height: '20px', width: '20px' }}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 1 0 0 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186 9.566-5.314m-9.566 7.5 9.566 5.314m0 0a2.25 2.25 0 1 0 3.935 2.186 2.25 2.25 0 0 0-3.935-2.186Zm0-12.814a2.25 2.25 0 1 0 3.933-2.185 2.25 2.25 0 0 0-3.933 2.185Z" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  );
                })
              ) : (
                <p style={{ color: '#64748b', fontSize: '0.9rem' }}>
                  No posts created by this user yet.
                </p>
              )}
            </div>
          </div>
    {/* --- EDIT INTRO MODAL --- */}
      {isEditIntroOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsEditIntroOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3>Edit Profile & Resume Info</h3>
            <form onSubmit={handleSaveIntro}>
              <div className={styles.formGroup}>
                <label>Name</label>
                <input type="text" className={styles.modalInput} value={editFormData.name} onChange={(e) => setEditFormData({ ...editFormData, name: e.target.value })} />
              </div>
              <div className={styles.formGroup}>
                <label>Headline</label>
                <input type="text" className={styles.modalInput} value={editFormData.headline} onChange={(e) => setEditFormData({ ...editFormData, headline: e.target.value })} />
              </div>
              <div className={styles.formGroup}>
                <label>Phone Number</label>
                <input type="text" className={styles.modalInput} value={editFormData.phone} onChange={(e) => setEditFormData({ ...editFormData, phone: e.target.value })} />
              </div>
              <div className={styles.formGroup}>
                <label>Location</label>
                <input type="text" className={styles.modalInput} value={editFormData.location} onChange={(e) => setEditFormData({ ...editFormData, location: e.target.value })} />
              </div>
              <div className={styles.formGroup}>
                <label>GitHub URL</label>
                <input type="text" className={styles.modalInput} value={editFormData.github} onChange={(e) => setEditFormData({ ...editFormData, github: e.target.value })} />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelBtn} onClick={() => setIsEditIntroOpen(false)}>Cancel</button>
                <button type="submit" className={styles.saveBtn}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* --- DEDICATED ABOUT MODAL --- */}
      {isAddAboutOpen && (
        <div className={styles.modalOverlay} onClick={() => setIsAddAboutOpen(false)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3>Edit About</h3>
            <form onSubmit={handleAddAbout}>
              <div className={styles.formGroup}>
                <label>About</label>
                <textarea 
                  rows={6}
                  className={styles.modalInput}
                  value={aboutFormText} 
                  onChange={(e) => setAboutFormText(e.target.value)}
                  placeholder="Write a comprehensive paragraph about your background..."
                />
              </div>
              <div className={styles.modalActions}>
                <button type="button" className={styles.cancelBtn} onClick={() => setIsAddAboutOpen(false)}>Cancel</button>
                <button type="submit" className={styles.saveBtn}>Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
        
          {isAddWorkOpen && (
            <div className={styles.modalOverlay} onClick={() => setIsAddWorkOpen(false)}>
              <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <h3>Add Experience</h3>
                <form onSubmit={handleAddWork}>
                  <div className={styles.formGroup}>
                    <label>Company</label>
                    <input type="text" className={styles.modalInput} value={workForm.company} onChange={(e) => setWorkForm({ ...workForm, company: e.target.value })} required />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Position</label>
                    <input type="text" className={styles.modalInput} value={workForm.position} onChange={(e) => setWorkForm({ ...workForm, position: e.target.value })} required />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Duration / Years</label>
                    <input type="text" className={styles.modalInput} value={workForm.years} onChange={(e) => setWorkForm({ ...workForm, years: e.target.value })} placeholder="e.g. 2024 - Present" required />
                  </div>
                  <div className={styles.modalActions}>
                    <button type="button" className={styles.cancelBtn} onClick={() => setIsAddWorkOpen(false)}>Cancel</button>
                    <button type="submit" className={styles.saveBtn}>Add</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isAddEduOpen && (
            <div className={styles.modalOverlay} onClick={() => setIsAddEduOpen(false)}>
              <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <h3>Add Education</h3>
                <form onSubmit={handleAddEducation}>
                  <div className={styles.formGroup}>
                    <label>School / University</label>
                    <input type="text" className={styles.modalInput} value={eduForm.school} onChange={(e) => setEduForm({ ...eduForm, school: e.target.value })} required />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Degree / Field of Study</label>
                    <input type="text" className={styles.modalInput} value={eduForm.degree} onChange={(e) => setEduForm({ ...eduForm, degree: e.target.value })} required />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Year</label>
                    <input type="text" className={styles.modalInput} value={eduForm.year} onChange={(e) => setEduForm({ ...eduForm, year: e.target.value })} placeholder="e.g. 2023 - 2027" />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Percentage / Grade</label>
                    <input type="text" className={styles.modalInput} value={eduForm.percentage} onChange={(e) => setEduForm({ ...eduForm, percentage: e.target.value })} placeholder="e.g. 85%" />
                  </div>
                  <div className={styles.modalActions}>
                    <button type="button" className={styles.cancelBtn} onClick={() => setIsAddEduOpen(false)}>Cancel</button>
                    <button type="submit" className={styles.saveBtn}>Add</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isAddProjectOpen && (
            <div className={styles.modalOverlay} onClick={() => setIsAddProjectOpen(false)}>
              <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <h3>Add Project</h3>
                <form onSubmit={handleAddProject}>
                  <div className={styles.formGroup}>
                    <label>Project Title</label>
                    <input type="text" className={styles.modalInput} value={projectForm.title} onChange={(e) => setProjectForm({ ...projectForm, title: e.target.value })} required />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Tech Stack</label>
                    <input type="text" className={styles.modalInput} value={projectForm.techStack} onChange={(e) => setProjectForm({ ...projectForm, techStack: e.target.value })} placeholder="React, Node.js, MongoDB" />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Description / Bullet Points</label>
                    <textarea className={styles.modalInput} rows="3" value={projectForm.description} onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })} />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Project Link</label>
                    <input type="text" className={styles.modalInput} value={projectForm.link} onChange={(e) => setProjectForm({ ...projectForm, link: e.target.value })} placeholder="https://..." />
                  </div>
                  <div className={styles.modalActions}>
                    <button type="button" className={styles.cancelBtn} onClick={() => setIsAddProjectOpen(false)}>Cancel</button>
                    <button type="submit" className={styles.saveBtn}>Add</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isAddSkillOpen && (
            <div className={styles.modalOverlay} onClick={() => setIsAddSkillOpen(false)}>
              <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <h3>Add Skill</h3>
                <form onSubmit={handleAddSkill}>
                  <div className={styles.formGroup}>
                    <label>Skill Name</label>
                    <input type="text" className={styles.modalInput} value={skillInput} onChange={(e) => setSkillInput(e.target.value)} required />
                  </div>
                  <div className={styles.modalActions}>
                    <button type="button" className={styles.cancelBtn} onClick={() => setIsAddSkillOpen(false)}>Cancel</button>
                    <button type="submit" className={styles.saveBtn}>Add</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {isAddCertOpen && (
            <div className={styles.modalOverlay} onClick={() => setIsAddCertOpen(false)}>
              <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
                <h3>Add Certification</h3>
                <form onSubmit={handleAddCertification}>
                  <div className={styles.formGroup}>
                    <label>Certification Title</label>
                    <input type="text" className={styles.modalInput} value={certForm.title} onChange={(e) => setCertForm({ ...certForm, title: e.target.value })} required />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Issuer</label>
                    <input type="text" className={styles.modalInput} value={certForm.issuer} onChange={(e) => setCertForm({ ...certForm, issuer: e.target.value })} />
                  </div>
                  <div className={styles.formGroup}>
                    <label>Issue Date</label>
                    <input type="text" className={styles.modalInput} value={certForm.issueDate} onChange={(e) => setCertForm({ ...certForm, issueDate: e.target.value })} placeholder="e.g. 2025" />
                  </div>
                  <div className={styles.modalActions}>
                    <button type="button" className={styles.cancelBtn} onClick={() => setIsAddCertOpen(false)}>Cancel</button>
                    <button type="submit" className={styles.saveBtn}>Add</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* Comments Modal Overlay */}
          {postsState.postId !== '' && (
            <div onClick={() => dispatch(resetpostId())} className={styles.commentsContainer}>
              <div onClick={(e) => e.stopPropagation()} className={styles.allCommentsContainer}>
                <div className={styles.commentsHeader}>
                  <h3>Comments</h3>
                  <button onClick={() => dispatch(resetpostId())} className={styles.closeCommentBtn}>✕</button>
                </div>
                <div className={styles.commentInputRow}>
                  <input
                    type="text"
                    placeholder="Add a comment..."
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') handleAddComment(); }}
                    className={styles.commentInputField}
                  />
                  <button onClick={handleAddComment} className={styles.commentSubmitBtn}>Post</button>
                </div>
                <div className={styles.commentsList}>
                  {postsState.comments && postsState.comments.length > 0 ? (
                    postsState.comments.map((comm) => (
                      <div key={comm._id} className={styles.singleCommentItem}>
                        <img
                          src={`${BASE_URL}/${comm.userId?.profilepicture || 'default.jpg'}`}
                          alt="avatar"
                          className={styles.commentUserAvatar}
                          onError={(e) => { e.target.onerror = null; e.target.src = `${BASE_URL}/default.jpg`; }}
                        />
                        <div className={styles.commentContentBubble}>
                          <div className={styles.commentUserInfo}>
                            <span className={styles.commentUserName}>{comm.userId?.name || 'User'}</span>
                            <span className={styles.commentUserHandle}>@{comm.userId?.username?.trim()}</span>
                          </div>
                          <p className={styles.commentBodyText}>{comm.comment || comm.body}</p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <p className={styles.noCommentsText}>No comments yet.</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </DashboardLayout>
    </UserLayout>
  );
}