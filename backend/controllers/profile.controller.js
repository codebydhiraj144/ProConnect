import PDFDocument from 'pdfkit';
import Profile from '../models/profile.model.js';

export const downloadResumePDF = async (req, res) => {
  try {
    const profile = await Profile.findOne({ userId: req.user._id }).populate('userId');
    if (!profile) return res.status(404).json({ message: "Profile not found" });

    const doc = new PDFDocument({ margin: 40, size: 'A4' });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=ATS_Resume.pdf');
    doc.pipe(res);

    const userName = profile.userId?.name || "Professional Developer";
    const userEmail = profile.userId?.email || "";

    // Header
    doc.fontSize(22).font('Helvetica-Bold').text(userName, { align: 'center' });
    doc.fontSize(10).font('Helvetica').text(`Email: ${userEmail}`, { align: 'center' });
    doc.moveDown(1.5);

    // Summary
    const summaryText = profile.bio || profile.currentPost;
    if (summaryText) {
      doc.fontSize(12).font('Helvetica-Bold').text('PROFESSIONAL SUMMARY', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(10).font('Helvetica').text(summaryText, { align: 'justify' });
      doc.moveDown(1);
    }

    // Skills
    if (profile.skills && profile.skills.length > 0) {
      doc.fontSize(12).font('Helvetica-Bold').text('TECHNICAL SKILLS', { underline: true });
      doc.moveDown(0.4);
      doc.fontSize(10).font('Helvetica').text(profile.skills.join(' • '));
      doc.moveDown(1);
    }

    // Experience
    if (profile.pastWork && profile.pastWork.length > 0) {
      doc.fontSize(12).font('Helvetica-Bold').text('EXPERIENCE', { underline: true });
      doc.moveDown(0.4);

      profile.pastWork.forEach(work => {
        doc.fontSize(11).font('Helvetica-Bold').text(`${work.position || 'Developer'} at ${work.company || 'Company'}`);
        if (work.years) {
          doc.fontSize(10).font('Helvetica-Oblique').text(`Duration: ${work.years} years`);
        }
        doc.moveDown(0.6);
      });
      doc.moveDown(0.5);
    }

    // Projects
    if (profile.projects && profile.projects.length > 0) {
      doc.fontSize(12).font('Helvetica-Bold').text('PROJECTS', { underline: true });
      doc.moveDown(0.4);

      profile.projects.forEach(proj => {
        doc.fontSize(11).font('Helvetica-Bold').text(proj.title || 'Project Title');
        if (proj.description) {
          doc.fontSize(10).font('Helvetica').text(proj.description, { align: 'justify' });
        }
        doc.moveDown(0.8);
      });
    }

    doc.end();
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};