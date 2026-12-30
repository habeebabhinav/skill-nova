import PDFDocument from 'pdfkit';
import * as pdfjsLib from 'pdfjs-dist/legacy/build/pdf.mjs';

function reconstructLinesFromItems(items = []) {
  const lines = [];
  let currentLine = [];
  let lastY = null;

  for (const item of items) {
    if (!item || typeof item.str !== 'string') continue;
    const text = item.str;
    const y = Array.isArray(item.transform) ? Math.round(item.transform[5]) : null;

    if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
      if (currentLine.length > 0) {
        lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
        currentLine = [];
      }
    }

    if (text.trim().length > 0) {
      currentLine.push(text.trim());
    }
    if (item.hasEOL && currentLine.length > 0) {
      lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
      currentLine = [];
      lastY = null;
      continue;
    }

    if (y !== null) lastY = y;
  }

  if (currentLine.length > 0) {
    lines.push(currentLine.join(' ').replace(/\s+/g, ' ').trim());
  }

  return lines.filter(Boolean).join('\n');
}

export async function extractTextFromPdfBuffer(buffer) {
  if (!buffer || !Buffer.isBuffer(buffer) || buffer.length === 0) {
    const err = new Error('Uploaded file is empty. Please choose a valid PDF resume.');
    err.statusCode = 400;
    throw err;
  }

  const header = buffer.subarray(0, 8).toString('ascii');
  if (!header.startsWith('%PDF-')) {
    const err = new Error('Invalid file format. Only valid PDF documents (.pdf) are supported.');
    err.statusCode = 400;
    throw err;
  }

  let pdfDoc;
  try {
    const uint8 = new Uint8Array(buffer.buffer, buffer.byteOffset, buffer.byteLength);
    const loadingTask = pdfjsLib.getDocument({
      data: uint8,
      verbosity: 0,
      useSystemFonts: true,
      disableFontFace: true,
    });
    pdfDoc = await loadingTask.promise;
  } catch (parseErr) {
    const err = new Error(`Could not read PDF document (${parseErr.message || 'corrupted or encrypted PDF'}).`);
    err.statusCode = 400;
    throw err;
  }

  const pageCount = pdfDoc.numPages || 1;
  const pageTexts = [];

  for (let p = 1; p <= pageCount; p++) {
    const page = await pdfDoc.getPage(p);
    const content = await page.getTextContent();
    const pageStr = reconstructLinesFromItems(content.items || []);
    if (pageStr) pageTexts.push(pageStr);
  }

  if (typeof pdfDoc.destroy === 'function') {
    await pdfDoc.destroy().catch(() => {});
  } else if (typeof pdfDoc.cleanup === 'function') {
    await pdfDoc.cleanup().catch(() => {});
  }

  const text = pageTexts
    .join('\n')
    .replace(/\u0000/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (text.length < 40) {
    const err = new Error(
      'This PDF appears to be blank or an image-only scan with no selectable text. Please upload a text-based PDF resume or enter your profile details manually.'
    );
    err.statusCode = 400;
    throw err;
  }

  return {
    text,
    pageCount,
  };
}

export const SAMPLE_RESUMES = {
  'data-analyst': {
    fileName: 'sample-maya-patel-data-analyst.pdf',
    name: 'Maya Patel',
    email: 'maya.patel@university.edu',
    location: 'Austin, TX',
    headline: 'Aspiring Data Analyst | Python, Excel & SQL Enthusiast',
    summary:
      'Statistics & Business Analytics undergraduate skilled in Excel financial modeling, introductory SQL querying, and Python data scripts. Built exploratory dashboards for campus retail operations.',
    skills: ['Python', 'SQL', 'Excel & Spreadsheets', 'Pandas & NumPy', 'Git & GitHub'],
    education: [
      'B.S. in Data Science & Analytics — University of Texas at Austin (2023 – 2027, GPA: 3.78/4.0)',
    ],
    certifications: [
      'Google Data Analytics Foundations Certificate (Coursera, 2025)',
      'Microsoft Excel Expert Essentials (2024)',
    ],
    experience: [
      'Operations Analytics Intern — Campus Bookstore Co. (Summer 2025): Built weekly Excel pivot table reports tracking inventory turnover across 12 product categories; wrote SQL SELECT/JOIN queries to audit point-of-sale discrepancies.',
    ],
    projects: [
      'Austin Bike Share Usage Explorer (Python, Pandas, Matplotlib): Cleaned 85,000 trip records and plotted weekday vs weekend commuter demand spikes.',
      'Retail Inventory Forecast Sheet (Excel, XLOOKUP, Pivot Tables): Reduced stockouts by 14% across seasonal textbook orders.',
    ],
  },
  'full-stack': {
    fileName: 'sample-liam-chen-fullstack.pdf',
    name: 'Liam Chen',
    email: 'liam.chen@devmail.io',
    location: 'Seattle, WA',
    headline: 'Junior Web Developer | React, JavaScript & Node.js',
    summary:
      'Computer Science senior experienced in building responsive React frontends, HTML/CSS interfaces, and Node.js/Express prototypes with MongoDB persistence.',
    skills: ['JavaScript', 'React', 'HTML & CSS', 'Node.js & Express', 'MongoDB', 'Git & GitHub'],
    education: [
      'B.S. in Computer Science — University of Washington (2022 – 2026, GPA: 3.65/4.0)',
    ],
    certifications: [
      'Meta Front-End Developer Specialization (2025)',
    ],
    experience: [
      'Web Developer Intern — LocalPulse Studio (May 2025 – Aug 2025): Built reusable React UI cards and responsive CSS layouts for 3 client websites; connected REST endpoints in Express.',
    ],
    projects: [
      'StudySync Campus Notes App (React, JavaScript, Node.js, MongoDB): Built a real-time course note sharing app with search filters and tag categories.',
      'Personal Portfolio & Weather Dashboard (HTML5, CSS3, Fetch API): Responsive 3-column dashboard fetching Open-Meteo forecasts.',
    ],
  },
  'ai-engineer': {
    fileName: 'sample-priya-nair-ai.pdf',
    name: 'Priya Nair',
    email: 'priya.nair@techmail.org',
    location: 'Boston, MA',
    headline: 'CS Graduate Focusing on Applied ML & Data Systems',
    summary:
      'Strong Python programmer with coursework in scikit-learn, Pandas, SQL analytics, and FastAPI backend services.',
    skills: ['Python', 'Pandas & NumPy', 'Machine Learning', 'SQL', 'FastAPI', 'Git & GitHub'],
    education: [
      'M.S. in Computer Science — Northeastern University (2024 – 2026)',
      'B.Tech in Information Technology — Anna University (2020 – 2024)',
    ],
    certifications: [
      'Machine Learning Specialization — DeepLearning.AI (2025)',
    ],
    experience: [
      'Graduate Teaching Assistant (Data Mining) — Northeastern University (2025 – Present): Guided 60 students on scikit-learn feature engineering, cross-validation, and Pandas preprocessing.',
    ],
    projects: [
      'Heart Risk Prediction Pipeline (Python, Scikit-learn, Pandas): Trained Random Forest and Logistic Regression models achieving 0.88 ROC-AUC.',
      'FastAPI Movie Recommender Endpoint (Python, FastAPI, Cosine Similarity): Served top-10 item recommendations via REST API.',
    ],
  },
};

export async function generateSampleResumePdf(presetKey = 'data-analyst') {
  const sample = SAMPLE_RESUMES[presetKey] || SAMPLE_RESUMES['data-analyst'];

  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'LETTER' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve({ buffer: Buffer.concat(chunks), fileName: sample.fileName }));
    doc.on('error', reject);

    doc.fontSize(20).font('Helvetica-Bold').text(sample.name);
    doc.fontSize(11).font('Helvetica').text(`${sample.headline}`);
    doc.fontSize(10).text(`${sample.email} | ${sample.location}`);
    doc.moveDown(0.8);

    const addSection = (title, lines) => {
      doc.fontSize(12).font('Helvetica-Bold').text(title.toUpperCase());
      doc.moveDown(0.25);
      doc.fontSize(10).font('Helvetica');
      for (const line of lines) {
        doc.text(line, { lineGap: 3 });
        doc.moveDown(0.2);
      }
      doc.moveDown(0.5);
    };

    addSection('Summary', [sample.summary]);
    addSection('Skills', [sample.skills.join(', ')]);
    addSection('Education', sample.education);
    addSection('Certifications', sample.certifications);
    addSection('Experience', sample.experience);
    addSection('Projects', sample.projects);

    doc.end();
  });
}

export async function generateResumePdfFromData(resume = {}) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 48, size: 'LETTER' });
    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => {
      const safeName = String(resume.candidateName || 'Student')
        .replace(/[^a-zA-Z0-9_-]+/g, '_')
        .replace(/^_+|_+$/g, '');
      resolve({
        buffer: Buffer.concat(chunks),
        fileName: `${safeName || 'SkillNova'}_Enhanced_Resume.pdf`,
      });
    });
    doc.on('error', reject);

    // Header
    doc.fontSize(20).font('Helvetica-Bold').fillColor('#0f172a').text(resume.candidateName || 'Student Candidate');
    if (resume.headline) {
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#4338ca').text(resume.headline);
    }
    const contactParts = [resume.email, resume.phone].filter(Boolean);
    if (contactParts.length > 0) {
      doc.fontSize(9.5).font('Helvetica').fillColor('#475569').text(contactParts.join('  |  '));
    }
    doc.moveDown(0.7);

    const drawSectionHeader = (title) => {
      doc.fontSize(11).font('Helvetica-Bold').fillColor('#1e293b').text(title.toUpperCase());
      doc.moveTo(doc.page.margins.left, doc.y + 1)
        .lineTo(doc.page.width - doc.page.margins.right, doc.y + 1)
        .strokeColor('#cbd5e1')
        .lineWidth(0.75)
        .stroke();
      doc.moveDown(0.35);
    };

    if (resume.summary) {
      drawSectionHeader('Professional Summary');
      doc.fontSize(10).font('Helvetica').fillColor('#334155').text(resume.summary, { lineGap: 2.5 });
      doc.moveDown(0.7);
    }

    if (Array.isArray(resume.skills) && resume.skills.length > 0) {
      drawSectionHeader('Technical Skills');
      const skillNames = resume.skills.map((s) => (typeof s === 'string' ? s : s.name)).filter(Boolean);
      doc.fontSize(10).font('Helvetica').fillColor('#334155').text(skillNames.join('  •  '), { lineGap: 2.5 });
      doc.moveDown(0.7);
    }

    if (Array.isArray(resume.experience) && resume.experience.length > 0) {
      drawSectionHeader('Experience');
      for (const exp of resume.experience) {
        const titleLine = [exp.role, exp.company ? `@ ${exp.company}` : ''].filter(Boolean).join(' ');
        doc.fontSize(10.5).font('Helvetica-Bold').fillColor('#0f172a').text(titleLine, { continued: Boolean(exp.duration) });
        if (exp.duration) {
          doc.fontSize(9.5).font('Helvetica').fillColor('#64748b').text(`   (${exp.duration})`);
        }
        if (exp.highlights) {
          doc.fontSize(9.8).font('Helvetica').fillColor('#334155').text(`• ${exp.highlights}`, { lineGap: 2 });
        }
        doc.moveDown(0.35);
      }
      doc.moveDown(0.35);
    }

    if (Array.isArray(resume.projects) && resume.projects.length > 0) {
      drawSectionHeader('Key Projects');
      for (const proj of resume.projects) {
        const tech = Array.isArray(proj.technologies) && proj.technologies.length > 0
          ? ` (${proj.technologies.join(', ')})`
          : '';
        doc.fontSize(10.5).font('Helvetica-Bold').fillColor('#0f172a').text(`${proj.title || 'Project'}${tech}`);
        if (proj.description) {
          doc.fontSize(9.8).font('Helvetica').fillColor('#334155').text(`• ${proj.description}`, { lineGap: 2 });
        }
        doc.moveDown(0.35);
      }
      doc.moveDown(0.35);
    }

    if (Array.isArray(resume.education) && resume.education.length > 0) {
      drawSectionHeader('Education');
      for (const edu of resume.education) {
        const main = [edu.degree, edu.institution].filter(Boolean).join(' — ');
        const meta = [edu.period, edu.gpa ? `GPA: ${edu.gpa}` : ''].filter(Boolean).join(' | ');
        doc.fontSize(10).font('Helvetica-Bold').fillColor('#0f172a').text(main);
        if (meta) {
          doc.fontSize(9.5).font('Helvetica').fillColor('#475569').text(meta);
        }
        doc.moveDown(0.25);
      }
      doc.moveDown(0.35);
    }

    if (Array.isArray(resume.certifications) && resume.certifications.length > 0) {
      drawSectionHeader('Certifications');
      for (const cert of resume.certifications) {
        const line = [cert.name, cert.issuer, cert.year].filter(Boolean).join(' — ');
        doc.fontSize(9.8).font('Helvetica').fillColor('#334155').text(`• ${line}`);
      }
    }

    doc.end();
  });
}
