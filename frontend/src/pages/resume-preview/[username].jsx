import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { clientServer } from '@/config';

export default function ResumePreview() {
  const router = useRouter();
  const { username } = router.query;
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!router.isReady || !username) return;

    const fetchProfile = async () => {
      try {
        const res = await clientServer.get('/user/get_user_profile_and_user_based_username', {
          params: { username },
        });
        setProfileData(res.data.profile || res.data);
      } catch (err) {
        console.error('Failed to load resume data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [router.isReady, username]);

  if (loading) return <div style={{ textAlign: 'center', marginTop: '50px' }}>Loading resume preview...</div>;
  if (!profileData) return <div style={{ textAlign: 'center', marginTop: '50px' }}>Profile not found</div>;

  const user = profileData.userId || {};
  const education = profileData.education || [];
  const experience = profileData.pastWork || [];
  const projects = profileData.projects || [];
  const certifications = profileData.certifications || [];
  const skills = profileData.skills || [];
  const summaryText = profileData.summary || profileData.bio || user.bio || '';

  // Precise mutually exclusive skill filters
  const langSkills = skills.filter(s => /^(javascript|js|typescript|ts|python|c\+\+|c#|java|c)$/i.test(s.trim()));
  
  const frontendSkills = skills.filter(s => {
    const clean = s.trim().toLowerCase();
    return (/react|next|tailwind|bootstrap|vue|angular|html|css/i.test(clean)) && !langSkills.includes(s);
  });

  const backendSkills = skills.filter(s => {
    const clean = s.trim().toLowerCase();
    return (/node|express|spring|rest|api/i.test(clean)) && !langSkills.includes(s) && !frontendSkills.includes(s);
  });

  const databaseSkills = skills.filter(s => /mongo|mongoose|sql|postgres|mysql/i.test(s.trim()));
  
  const toolSkills = skills.filter(s => /git|github|postman|vercel|render|docker|linux|aws|junit|socket|webrtc/i.test(s.trim()));
  
  const otherSkills = skills.filter(s => 
    !langSkills.includes(s) && 
    !frontendSkills.includes(s) && 
    !backendSkills.includes(s) && 
    !databaseSkills.includes(s) && 
    !toolSkills.includes(s)
  );

  return (
    <div style={{ background: '#525659', minHeight: '100vh', padding: '30px 0' }}>
      {/* Toolbar */}
      <div style={{ maxWidth: '800px', margin: '0 auto 20px auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <button 
          onClick={() => router.back()} 
          style={{ background: '#fff', border: 'none', padding: '8px 16px', borderRadius: '6px', cursor: 'pointer', fontWeight: 500 }}
        >
          ← Back
        </button>
        <button 
          onClick={() => window.print()} 
          style={{ background: '#0a66c2', color: '#fff', border: 'none', padding: '8px 20px', borderRadius: '6px', cursor: 'pointer', fontWeight: 600 }}
        >
          Print / Save as PDF 🖨️
        </button>
      </div>

      {/* Resume Document Sheet */}
      <div className="resume-sheet" style={{ 
        maxWidth: '800px', 
        background: '#fff', 
        margin: '0 auto', 
        padding: '40px 48px', 
        boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
        color: '#111',
        fontFamily: 'Helvetica, Arial, sans-serif'
      }}>
        {/* Header */}
        <div style={{ textAlign: 'center', borderBottom: '1px solid #111', paddingBottom: '10px', marginBottom: '16px' }}>
          <h1 style={{ margin: 0, fontSize: '22px', textTransform: 'uppercase', letterSpacing: '1px' }}>{user.name || 'Developer'}</h1>
          <p style={{ margin: '4px 0 0 0', fontSize: '10.5px', color: '#333' }}>
            {[
              profileData.phone ? `+91-${profileData.phone}` : '',
              user.email,
              profileData.github ? `github.com/${profileData.github.replace(/^https?:\/\//, '')}` : '',
              profileData.location
            ].filter(Boolean).join('  |  ')}
          </p>
        </div>

        {/* Summary Section */}
        {summaryText && (
          <div style={{ marginBottom: '14px' }}>
            <h3 style={{ fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid #111', paddingBottom: '2px', marginBottom: '6px', letterSpacing: '0.5px' }}>Summary</h3>
            <p style={{ margin: 0, fontSize: '10.5px', lineHeight: '1.4', color: '#333' }}>
              {summaryText}
            </p>
          </div>
        )}

        {/* Education Section */}
        {education.length > 0 && (
          <div style={{ marginBottom: '14px' }}>
            <h3 style={{ fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid #111', paddingBottom: '2px', marginBottom: '6px', letterSpacing: '0.5px' }}>Education</h3>
            {education.map((edu, idx) => (
              <div key={idx} style={{ marginBottom: '6px', fontSize: '10.5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                  <span>{edu.school}</span>
                  <span>{edu.year || edu.dates}</span>
                </div>
                <div style={{ fontStyle: 'italic', color: '#333' }}>
                  {edu.degree} {edu.percentage ? `• Grade/Score: ${edu.percentage}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Experience Section */}
        {experience.length > 0 && (
          <div style={{ marginBottom: '14px' }}>
            <h3 style={{ fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid #111', paddingBottom: '2px', marginBottom: '6px', letterSpacing: '0.5px' }}>Experience</h3>
            {experience.map((work, idx) => (
              <div key={idx} style={{ marginBottom: '8px', fontSize: '10.5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                  <span>{work.position} — <span style={{ fontWeight: 'normal', fontStyle: 'italic' }}>{work.company}</span></span>
                  <span>{work.years || work.date}</span>
                </div>
                {work.description && (
                  <ul style={{ margin: '3px 0 0 16px', padding: 0, lineHeight: '1.35' }}>
                    <li>{work.description}</li>
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Projects Section */}
        {projects.length > 0 && (
          <div style={{ marginBottom: '14px' }}>
            <h3 style={{ fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid #111', paddingBottom: '2px', marginBottom: '6px', letterSpacing: '0.5px' }}>Projects</h3>
            {projects.map((proj, idx) => {
              const rawDesc = proj.description || "";
              const points = (Array.isArray(rawDesc) ? rawDesc : [rawDesc])
                .flatMap(item => (typeof item === 'string' ? item.split(/\r?\n/) : [item]))
                .map(s => (s != null ? String(s).replace(/^[•\-\*]\s*/, '').trim().replace(/\.$/, '') : ''))
                .filter(Boolean)
                .slice(0, 4); // Limits each project to a maximum of 4 bullet points to fit 1 page

              return (
                <div key={idx} style={{ marginBottom: '8px', fontSize: '10.5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                    <span>
                      {proj.title}
                      {proj.techStack ? <span style={{ fontWeight: 'normal' }}> | <span style={{ fontStyle: 'italic' }}>{proj.techStack}</span></span> : ''}
                    </span>
                    <span style={{ fontWeight: 'normal' }}>{proj.years || proj.date}</span>
                  </div>

                  {points.length > 0 && (
                    <ul style={{ margin: '3px 0 2px 16px', padding: 0, lineHeight: '1.35' }}>
                      {points.map((pt, i) => (
                        <li key={i} style={{ marginBottom: '2px' }}>{pt}.</li>
                      ))}
                    </ul>
                  )}

                  {proj.link && (
                    <div style={{ margin: '2px 0 0 16px', fontSize: '10px' }}>
                      <a 
                        href={proj.link.startsWith('http') ? proj.link : `https://${proj.link}`} 
                        target="_blank" 
                        rel="noreferrer" 
                        style={{ color: '#0a66c2', textDecoration: 'none', fontWeight: '600' }}
                      >
                        View Project ↗
                      </a>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Certificates / Achievements Section */}
        {certifications.length > 0 && (
          <div style={{ marginBottom: '14px' }}>
            <h3 style={{ fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid #111', paddingBottom: '2px', marginBottom: '6px', letterSpacing: '0.5px' }}>Certificates / Achievements</h3>
            <ul style={{ margin: '3px 0 0 16px', padding: 0, fontSize: '10.5px', lineHeight: '1.35' }}>
              {certifications.map((cert, idx) => {
                const title = typeof cert === 'string' ? cert : cert.title;
                const issuer = cert.issuer ? `— ${cert.issuer}` : '';
                const date = cert.issueDate ? `(${cert.issueDate})` : '';
                return (
                  <li key={idx} style={{ marginBottom: '2px' }}>
                    <strong>{title}</strong> {issuer} {date}
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Technical Skills Section */}
        {skills.length > 0 && (
          <div>
            <h3 style={{ fontSize: '11px', textTransform: 'uppercase', borderBottom: '1px solid #111', paddingBottom: '2px', marginBottom: '6px', letterSpacing: '0.5px' }}>Technical Skills</h3>
            <div style={{ fontSize: '10.5px', lineHeight: '1.4' }}>
              {langSkills.length > 0 && (
                <div><strong>Languages:</strong> {langSkills.map(s => s.trim().charAt(0).toUpperCase() + s.trim().slice(1)).join(', ')}</div>
              )}
              {frontendSkills.length > 0 && (
                <div><strong>Frontend:</strong> {frontendSkills.map(s => s.trim().charAt(0).toUpperCase() + s.trim().slice(1)).join(', ')}</div>
              )}
              {backendSkills.length > 0 && (
                <div><strong>Backend:</strong> {backendSkills.map(s => s.trim().charAt(0).toUpperCase() + s.trim().slice(1)).join(', ')}</div>
              )}
              {databaseSkills.length > 0 && (
                <div><strong>Databases:</strong> {databaseSkills.map(s => s.trim().charAt(0).toUpperCase() + s.trim().slice(1)).join(', ')}</div>
              )}
              {toolSkills.length > 0 && (
                <div><strong>Tools & Technologies:</strong> {toolSkills.map(s => s.trim().toUpperCase() === 'WEBRTC' ? 'WebRTC' : s.trim().charAt(0).toUpperCase() + s.trim().slice(1)).join(', ')}</div>
              )}
              {otherSkills.length > 0 && (
                <div><strong>Additional:</strong> {otherSkills.map(s => s.trim().toUpperCase() === 'CSS3' ? 'CSS3' : s.trim().charAt(0).toUpperCase() + s.trim().slice(1)).join(', ')}</div>
              )}
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        @media print {
          body { background: white !important; }
          button { display: none !important; }
          .resume-sheet { box-shadow: none !important; padding: 0 !important; margin: 0 !important; width: 100% !important; }
        }
      `}</style>
    </div>
  );
}