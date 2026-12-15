import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/router';
import { clientServer } from '@/config';

const normalizeUrl = (val = '') => {
  const trimmed = String(val || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
};

const formatDisplayUrl = (url = '') =>
  String(url || '')
    .trim()
    .replace(/^https?:\/\/(www\.)?/i, '')
    .replace(/\/+$/, '');

const SKILL_LABEL_MAP = {
  javascript: 'JavaScript',
  js: 'JavaScript',
  typescript: 'TypeScript',
  ts: 'TypeScript',
  java: 'Java',
  python: 'Python',
  'c++': 'C++',
  'c#': 'C#',
  c: 'C',
  react: 'React.js',
  'react.js': 'React.js',
  reactjs: 'React.js',
  next: 'Next.js',
  'next.js': 'Next.js',
  nextjs: 'Next.js',
  html: 'HTML5',
  html5: 'HTML5',
  css: 'CSS3',
  css3: 'CSS3',
  tailwind: 'Tailwind CSS',
  'tailwind css': 'Tailwind CSS',
  bootstrap: 'Bootstrap',
  node: 'Node.js',
  'node.js': 'Node.js',
  nodejs: 'Node.js',
  express: 'Express.js',
  'express.js': 'Express.js',
  expressjs: 'Express.js',
  mongodb: 'MongoDB',
  mongoose: 'Mongoose',
  mysql: 'MySQL',
  postgres: 'PostgreSQL',
  postgresql: 'PostgreSQL',
  sql: 'SQL',
  git: 'Git',
  github: 'GitHub',
  postman: 'Postman',
  vercel: 'Vercel',
  render: 'Render',
  docker: 'Docker',
  linux: 'Linux',
  aws: 'AWS',
  junit: 'JUnit',
  'socket.io': 'Socket.io',
  socketio: 'Socket.io',
  webrtc: 'WebRTC',
  'rest api': 'REST APIs',
  'rest apis': 'REST APIs',
};

const formatSkillName = (skill = '') => {
  const cleaned = String(skill || '').trim();
  if (!cleaned) return '';
  const mapped = SKILL_LABEL_MAP[cleaned.toLowerCase()];
  if (mapped) return mapped;
  return cleaned.charAt(0).toUpperCase() + cleaned.slice(1);
};

const protectTechNames = (text = '') =>
  String(text || '').replace(
    /\b(Node|Express|React|Next|Vue|Angular|Socket)\.js\b|\bSocket\.io\b/gi,
    (match) => match.replace(/\./g, '__DOT__')
  );

const restoreTechNames = (text = '') =>
  String(text || '').replace(/__DOT__/g, '.');

const sliceAtWordBoundary = (text = '', maxLen = 280) => {
  const cleaned = String(text || '').trim();
  if (cleaned.length <= maxLen) return cleaned;
  const cut = cleaned.slice(0, maxLen);
  const lastSpace = cut.lastIndexOf(' ');
  const safeSlice = lastSpace > 40 ? cut.slice(0, lastSpace) : cut;
  return `${safeSlice.replace(/[,;:\-\s]+$/, '')}...`;
};

const formatShortSummary = (raw = '') => {
  const normalized = restoreTechNames(
    protectTechNames(String(raw || '')).replace(/\s+/g, ' ').trim()
  );
  if (!normalized) return '';

  const protectedStr = protectTechNames(normalized);
  const sentences = protectedStr.match(/[^.!?]+[.!?]?/g) || [protectedStr];
  const firstTwo = restoreTechNames(sentences.slice(0, 2).join(' ')).trim();
  return sliceAtWordBoundary(firstTwo, 280);
};

const isJunkLine = (line = '') => {
  const trimmed = String(line || '').trim();
  if (!trimmed) return true;
  if (!/\s/.test(trimmed) && /^[a-z0-9]{1,14}$/i.test(trimmed)) {
    return true;
  }
  return false;
};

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

  if (loading) {
    return <div style={{ textAlign: 'center', marginTop: '50px' }}>Loading resume preview...</div>;
  }
  if (!profileData) {
    return <div style={{ textAlign: 'center', marginTop: '50px' }}>Profile not found</div>;
  }

  const user = profileData.userId || {};
  const education = Array.isArray(profileData.education) ? profileData.education : [];
  const experience = Array.isArray(profileData.pastWork) ? profileData.pastWork : [];
  const projects = Array.isArray(profileData.projects) ? profileData.projects : [];
  const certifications = Array.isArray(profileData.certifications) ? profileData.certifications : [];
  const skills = Array.isArray(profileData.skills) ? profileData.skills : [];

  const summaryText = formatShortSummary(profileData.bio || user.bio || '');

  const rawGithub = profileData.github || profileData.githubUrl || user.github || '';
  const githubHref = rawGithub
    ? normalizeUrl(rawGithub.includes('/') ? rawGithub : `github.com/${rawGithub}`)
    : '';
  const githubLabel = githubHref ? formatDisplayUrl(githubHref) : '';

  const rawLinkedin = profileData.linkedin || profileData.linkedinUrl || user.linkedin || '';
  const linkedinHref = rawLinkedin
    ? normalizeUrl(rawLinkedin.includes('/') ? rawLinkedin : `linkedin.com/in/${rawLinkedin}`)
    : '';
  const linkedinLabel = linkedinHref ? formatDisplayUrl(linkedinHref) : '';

  const langSkills = skills.filter((s) =>
    /^(javascript|js|typescript|ts|python|c\+\+|c#|java|c)$/i.test(String(s || '').trim())
  );

  const frontendSkills = skills.filter((s) => {
    const clean = String(s || '').trim().toLowerCase();
    return (
      /react|next|tailwind|bootstrap|vue|angular|html|css/i.test(clean) && !langSkills.includes(s)
    );
  });

  const backendSkills = skills.filter((s) => {
    const clean = String(s || '').trim().toLowerCase();
    return (
      /node|express|spring|rest|api/i.test(clean) &&
      !langSkills.includes(s) &&
      !frontendSkills.includes(s)
    );
  });

  const databaseSkills = skills.filter((s) =>
    /mongo|mongoose|sql|postgres|mysql/i.test(String(s || '').trim())
  );

  const toolSkills = skills.filter((s) =>
    /git|github|postman|vercel|render|docker|linux|aws|junit|socket|webrtc/i.test(
      String(s || '').trim()
    )
  );

  const otherSkills = skills.filter(
    (s) =>
      !langSkills.includes(s) &&
      !frontendSkills.includes(s) &&
      !backendSkills.includes(s) &&
      !databaseSkills.includes(s) &&
      !toolSkills.includes(s)
  );

  const linkStyle = {
    color: '#0a66c2',
    textDecoration: 'none',
    fontWeight: 500,
  };

  return (
    <div style={{ background: '#525659', minHeight: '100vh', padding: '30px 0' }}>
      {/* Toolbar */}
      <div
        style={{
          maxWidth: '800px',
          margin: '0 auto 20px auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: '10px',
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          onClick={() => router.back()}
          style={{
            background: '#fff',
            border: 'none',
            padding: '8px 16px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: 500,
          }}
        >
          ← Back
        </button>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            type="button"
            onClick={() => router.push('/profile')}
            style={{
              background: '#fff',
              color: '#111',
              border: 'none',
              padding: '8px 16px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            Update Details
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            style={{
              background: '#0a66c2',
              color: '#fff',
              border: 'none',
              padding: '8px 20px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 600,
            }}
          >
            Download Resume
          </button>
        </div>
      </div>

      {/* Resume Document Sheet */}
      <div
        className="resume-sheet"
        style={{
          maxWidth: '800px',
          background: '#fff',
          margin: '0 auto',
          padding: '36px 44px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          color: '#111',
          fontFamily: 'Arial, Helvetica, sans-serif',
        }}
      >
        {/* Header */}
        <div
          style={{
            textAlign: 'center',
            borderBottom: '1px solid #111',
            paddingBottom: '10px',
            marginBottom: '14px',
          }}
        >
          <h1
            style={{
              margin: 0,
              fontSize: '21px',
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
            }}
          >
            {user.name || 'Developer'}
          </h1>

          <p
            style={{
              margin: '5px 0 0 0',
              fontSize: '10px',
              color: '#222',
              lineHeight: '1.45',
            }}
          >
            {[
              profileData.phone ? `+91-${profileData.phone}` : '',
              user.email || '',
              profileData.location || '',
            ]
              .filter(Boolean)
              .join('  |  ')}
          </p>

          {(githubHref || linkedinHref) && (
            <p
              style={{
                margin: '4px 0 0 0',
                fontSize: '10px',
                color: '#222',
                lineHeight: '1.45',
              }}
            >
              {githubHref && (
                <a href={githubHref} target="_blank" rel="noreferrer" style={linkStyle}>
                  {githubLabel}
                </a>
              )}
              {githubHref && linkedinHref && <span>  |  </span>}
              {linkedinHref && (
                <a href={linkedinHref} target="_blank" rel="noreferrer" style={linkStyle}>
                  {linkedinLabel}
                </a>
              )}
            </p>
          )}
        </div>

        {/* Summary Section */}
        {summaryText && (
          <div style={{ marginBottom: '13px' }}>
            <h3
              style={{
                fontSize: '10.5px',
                textTransform: 'uppercase',
                borderBottom: '1px solid #111',
                paddingBottom: '2px',
                marginBottom: '5px',
                letterSpacing: '0.5px',
              }}
            >
              Summary
            </h3>
            <p style={{ margin: 0, fontSize: '10.5px', lineHeight: '1.4', color: '#222' }}>
              {summaryText}
            </p>
          </div>
        )}

        {/* Education Section */}
        {education.length > 0 && (
          <div style={{ marginBottom: '13px' }}>
            <h3
              style={{
                fontSize: '10.5px',
                textTransform: 'uppercase',
                borderBottom: '1px solid #111',
                paddingBottom: '2px',
                marginBottom: '5px',
                letterSpacing: '0.5px',
              }}
            >
              Education
            </h3>
            {education.map((edu, idx) => (
              <div key={idx} style={{ marginBottom: '6px', fontSize: '10.5px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                  <span>{edu.school}</span>
                  <span>{edu.year || edu.dates}</span>
                </div>
                <div style={{ color: '#222' }}>
                  {edu.degree}
                  {edu.percentage ? ` • Score/CGPA: ${edu.percentage}` : ''}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Experience Section */}
        {experience.length > 0 && (
          <div style={{ marginBottom: '13px' }}>
            <h3
              style={{
                fontSize: '10.5px',
                textTransform: 'uppercase',
                borderBottom: '1px solid #111',
                paddingBottom: '2px',
                marginBottom: '5px',
                letterSpacing: '0.5px',
              }}
            >
              Experience
            </h3>
            {experience.map((work, idx) => {
              const workBullets = String(work.description || '')
                .split(/\r?\n/)
                .map((line) => line.replace(/^[•\-\*]\s*/, '').trim())
                .filter((line) => !isJunkLine(line));

              return (
                <div key={idx} style={{ marginBottom: '7px', fontSize: '10.5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                    <span>
                      {work.position}
                      {work.company ? (
                        <span style={{ fontWeight: 'normal' }}> — {work.company}</span>
                      ) : null}
                    </span>
                    <span style={{ fontWeight: 'normal' }}>{work.years || work.date}</span>
                  </div>
                  {workBullets.length > 0 && (
                    <ul style={{ margin: '3px 0 0 16px', padding: 0, lineHeight: '1.35' }}>
                      {workBullets.map((pt, bIdx) => (
                        <li key={bIdx} style={{ marginBottom: '2px' }}>
                          {pt.replace(/\.$/, '')}.
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Projects Section */}
        {projects.length > 0 && (
          <div style={{ marginBottom: '13px' }}>
            <h3
              style={{
                fontSize: '10.5px',
                textTransform: 'uppercase',
                borderBottom: '1px solid #111',
                paddingBottom: '2px',
                marginBottom: '5px',
                letterSpacing: '0.5px',
              }}
            >
              Projects
            </h3>
            {projects.map((proj, idx) => {
              const rawDesc = proj.description || '';
              const points = (Array.isArray(rawDesc) ? rawDesc : [rawDesc])
                .flatMap((item) => (typeof item === 'string' ? item.split(/\r?\n/) : [item]))
                .map((s) =>
                  s != null
                    ? String(s)
                        .replace(/^[•\-\*]\s*/, '')
                        .trim()
                        .replace(/\.$/, '')
                    : ''
                )
                .filter((line) => !isJunkLine(line))
                .slice(0, 3);

              const projUrl = proj.link ? normalizeUrl(proj.link) : '';

              return (
                <div key={idx} style={{ marginBottom: '8px', fontSize: '10.5px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold' }}>
                    <span>
                      {proj.title}
                      {proj.techStack ? (
                        <span style={{ fontWeight: 'normal' }}> | {proj.techStack}</span>
                      ) : null}
                    </span>
                    <span style={{ fontWeight: 'normal' }}>{proj.years || proj.date}</span>
                  </div>

                  {points.length > 0 && (
                    <ul style={{ margin: '3px 0 2px 16px', padding: 0, lineHeight: '1.35' }}>
                      {points.map((pt, i) => (
                        <li key={i} style={{ marginBottom: '2px' }}>
                          {pt}.
                        </li>
                      ))}
                    </ul>
                  )}

                  {projUrl && (
                    <div style={{ margin: '2px 0 0 16px', fontSize: '9.8px' }}>
                      <a href={projUrl} target="_blank" rel="noreferrer" style={linkStyle}>
                        {formatDisplayUrl(projUrl)}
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
          <div style={{ marginBottom: '13px' }}>
            <h3
              style={{
                fontSize: '10.5px',
                textTransform: 'uppercase',
                borderBottom: '1px solid #111',
                paddingBottom: '2px',
                marginBottom: '5px',
                letterSpacing: '0.5px',
              }}
            >
              Certificates / Achievements
            </h3>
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
            <h3
              style={{
                fontSize: '10.5px',
                textTransform: 'uppercase',
                borderBottom: '1px solid #111',
                paddingBottom: '2px',
                marginBottom: '5px',
                letterSpacing: '0.5px',
              }}
            >
              Technical Skills
            </h3>
            <div style={{ fontSize: '10.5px', lineHeight: '1.4' }}>
              {langSkills.length > 0 && (
                <div>
                  <strong>Languages:</strong> {langSkills.map(formatSkillName).join(', ')}
                </div>
              )}
              {frontendSkills.length > 0 && (
                <div>
                  <strong>Frontend:</strong> {frontendSkills.map(formatSkillName).join(', ')}
                </div>
              )}
              {backendSkills.length > 0 && (
                <div>
                  <strong>Backend:</strong> {backendSkills.map(formatSkillName).join(', ')}
                </div>
              )}
              {databaseSkills.length > 0 && (
                <div>
                  <strong>Databases:</strong> {databaseSkills.map(formatSkillName).join(', ')}
                </div>
              )}
              {toolSkills.length > 0 && (
                <div>
                  <strong>Tools & Technologies:</strong> {toolSkills.map(formatSkillName).join(', ')}
                </div>
              )}
              {otherSkills.length > 0 && (
                <div>
                  <strong>Additional:</strong> {otherSkills.map(formatSkillName).join(', ')}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        @page {
          margin: 10mm;
        }
        @media print {
          body {
            background: white !important;
          }
          button {
            display: none !important;
          }
          .resume-sheet {
            box-shadow: none !important;
            padding: 0 !important;
            margin: 0 !important;
            width: 100% !important;
          }
        }
      `}</style>
    </div>
  );
}