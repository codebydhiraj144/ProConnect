import PDFDocument from 'pdfkit';
import Profile from '../models/profile.model.js';
import User from '../models/user.model.js';

export const downloadResumePDF = async (req, res) => {
  try {
    const userId = req.query.id;
    
    if (!userId) {
      return res.status(400).json({ message: "User ID is required" });
    }

    const profile = await Profile.findOne({ userId }).populate('userId');
    const userData = profile ? profile.userId : await User.findById(userId);
    
    if (!userData) {
      return res.status(404).json({ message: "User not found" });
    }

    // Initialize PDF with 36pt (0.5-inch) margins
    const doc = new PDFDocument({ margin: 36, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=ATS_Resume.pdf');
    doc.pipe(res);

    const userName = userData.name || "Professional Developer";
    const userEmail = userData.email || "";
    const userPhone = profile?.phone || "";
    const userLocation = profile?.location || "";
    const githubLink = profile?.github || "";

    // Helper for section headings with a matching thin horizontal rule below
    const drawSectionHeader = (title) => {
      doc.moveDown(0.5);
      doc.fontSize(10).font('Helvetica-Bold').text(title.toUpperCase(), { continued: false });
      const currentY = doc.y + 2;
      doc.save()
         .strokeColor('#000000')
         .lineWidth(0.75)
         .moveTo(36, currentY)
         .lineTo(575, currentY)
         .stroke();
      doc.restore();
      doc.moveDown(0.35);
    };

    // --- 1. HEADER SECTION ---
    doc.fontSize(18).font('Helvetica-Bold').text(userName, { align: 'center' });
    doc.moveDown(0.25);
    
    let contactParts = [];
    if (userPhone) contactParts.push(`+91-${userPhone}`);
    if (userEmail) contactParts.push(userEmail);
    if (githubLink) contactParts.push(`github.com/${githubLink.replace(/^https?:\/\//, '')}`);
    if (userLocation) contactParts.push(userLocation);

    doc.fontSize(8.5).font('Helvetica').text(contactParts.join('   |   '), { align: 'center' });
    doc.moveDown(0.7);

    // --- 2. EDUCATION SECTION ---
    const education = profile?.education || [];
    if (education.length > 0) {
      drawSectionHeader('Education');
      education.forEach(edu => {
        const schoolName = edu.school || 'Institution';
        const degreeTitle = edu.degree || 'Degree';
        const eduYear = edu.year || '';
        const gradeStr = edu.percentage ? ` | Grade/Score: ${edu.percentage}` : '';

        // Top line: Institution (Left) | Year (Right)
        doc.fontSize(10).font('Helvetica-Bold').text(schoolName, { continued: true });
        doc.font('Helvetica').fontSize(9).text(eduYear, { align: 'right' });

        // Bottom line: Degree & Score (Left)
        doc.fontSize(9).font('Helvetica-Oblique').text(`${degreeTitle}${gradeStr}`);
        doc.moveDown(0.3);
      });
    }

    // --- 3. EXPERIENCE SECTION ---
    const pastWork = profile?.pastWork || [];
    if (pastWork.length > 0) {
      drawSectionHeader('Experience');
      pastWork.forEach(work => {
        const position = work.position || 'Software Engineer';
        const companyName = work.company || 'Company';
        const workYears = work.years || '';

        // Top line: Position (Left) | Years (Right)
        doc.fontSize(10).font('Helvetica-Bold').text(position, { continued: true });
        doc.font('Helvetica').fontSize(9).text(workYears, { align: 'right' });

        // Bottom line: Company Name
        doc.fontSize(9.5).font('Helvetica-Oblique').text(companyName);
        
        if (work.description) {
          const descList = Array.isArray(work.description) ? work.description : work.description.split(/(?:\r?\n)+|\.\s+/);
          descList.forEach(pt => {
            const cleaned = pt.trim().replace(/\.$/, '');
            if (cleaned) {
              doc.fontSize(9).font('Helvetica').text(`• ${cleaned}.`, { indent: 10, lineGap: 1.5 });
            }
          });
        }
        doc.moveDown(0.3);
      });
    }

    // --- 4. PROJECTS SECTION ---
    const projects = profile?.projects || [];
    if (projects.length > 0) {
      drawSectionHeader('Projects');
      projects.forEach((proj) => {
        const title = proj.title || 'Project';
        const techStack = proj.techStack ? `Tech Stack: ${proj.techStack}` : '';
        const projYears = proj.years || proj.date || '';

        // Line 1: Project Title (Left) | Years/Date (Right if available)
        if (projYears) {
          doc.fontSize(10).font('Helvetica-Bold').text(title, { continued: true });
          doc.font('Helvetica').fontSize(9).text(projYears, { align: 'right', continued: false });
        } else {
          doc.fontSize(10).font('Helvetica-Bold').text(title);
        }

        // Line 2: Tech Stack (Left, Italic)
        if (techStack) {
          doc.fontSize(9).font('Helvetica-Oblique').text(techStack);
        }

        // Small clean gap before bullet points start
        doc.moveDown(0.15);

        let rawDesc = proj.description || "";
        let descList = [];

        if (Array.isArray(rawDesc)) {
          descList = rawDesc.flatMap(item => 
            typeof item === 'string' ? item.split(/(?:\r?\n)+|\.\s+/) : [item]
          );
        } else if (typeof rawDesc === 'string') {
          descList = rawDesc.split(/(?:\r?\n)+|\.\s+/);
        }

        descList = descList.map(s => s.trim()).filter(Boolean);

        // Render bullet points cleanly with consistent indentation for wrapped lines
        if (descList.length > 0) {
          descList.forEach(point => {
            const cleaned = point.replace(/\.$/, '');
            if (cleaned) {
              doc.fontSize(9).font('Helvetica').text(`•  ${cleaned}.`, { 
                indent: 14,          
                lineGap: 1.5,
                paragraphGap: 2
              });
            }
          });
        }

        if (proj.link && !proj.link.includes('asfsdfsa')) {
          doc.moveDown(0.1);
          doc.fontSize(8.5).font('Helvetica-Oblique').fillColor('blue').text(`Link: ${proj.link}`, { link: proj.link, underline: true, indent: 14 });
          doc.fillColor('black');
        }

        doc.moveDown(0.4);
      });
    }

    // --- 5. CERTIFICATES / ACHIEVEMENTS ---
    const certifications = profile?.certifications || [];
    if (certifications.length > 0) {
      drawSectionHeader('Certificates / Achievements');
      certifications.forEach(cert => {
        const certTitle = typeof cert === 'string' ? cert : cert.title;
        const certIssuer = cert.issuer ? ` — ${cert.issuer}` : '';
        const certDate = cert.issueDate ? ` (${cert.issueDate})` : '';

        doc.fontSize(9).font('Helvetica').text(`• ${certTitle}${certIssuer}${certDate}`, { lineGap: 1 });
      });
      doc.moveDown(0.3);
    }

    // --- 6. TECHNICAL SKILLS ---
    const rawSkills = profile?.skills || [];
    if (rawSkills.length > 0) {
      drawSectionHeader('Technical Skills');

      const frontendKeywords = ['react', 'javascript', 'html', 'css', 'tailwind', 'bootstrap', 'next', 'vue'];
      const backendKeywords = ['node', 'express', 'webrtc', 'socket', 'api', 'java', 'rest', 'spring'];
      const dbKeywords = ['mongo', 'mongoose', 'sql', 'database', 'postgres', 'mysql'];

      const frontend = rawSkills.filter(s => frontendKeywords.some(kw => s.toLowerCase().includes(kw)));
      const backend = rawSkills.filter(s => backendKeywords.some(kw => s.toLowerCase().includes(kw)));
      const databases = rawSkills.filter(s => dbKeywords.some(kw => s.toLowerCase().includes(kw)));
      const tools = rawSkills.filter(s => !frontend.includes(s) && !backend.includes(s) && !databases.includes(s));

      doc.fontSize(9);
      if (frontend.length > 0) {
        doc.font('Helvetica-Bold').text('Frontend: ', { continued: true }).font('Helvetica').text(frontend.join(', '));
      }
      if (backend.length > 0) {
        doc.font('Helvetica-Bold').text('Backend: ', { continued: true }).font('Helvetica').text(backend.join(', '));
      }
      if (databases.length > 0) {
        doc.font('Helvetica-Bold').text('Databases: ', { continued: true }).font('Helvetica').text(databases.join(', '));
      }
      if (tools.length > 0) {
        doc.font('Helvetica-Bold').text('Tools/Technologies: ', { continued: true }).font('Helvetica').text(tools.join(', '));
      }
    }

    doc.end();
  } catch (error) {
    console.error("PDF Error:", error);
    res.status(500).json({ message: error.message });
  }
};