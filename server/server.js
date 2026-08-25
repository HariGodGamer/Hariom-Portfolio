const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const mongoose = require('mongoose');
const cloudinary = require('cloudinary').v2;
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for frontend client
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Local uploads directory initialization
const uploadDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Serve local uploads statically
app.use('/uploads', express.static(uploadDir));

// Connect to MongoDB
const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/portfolio_submissions';
mongoose.connect(mongoUri)
  .then(() => console.log('>>> SECURE DATABASE CONNECTED SUCCESSFULLY.'))
  .catch(err => console.error('>>> DATABASE CONNECTION DEFICIENCY:', err));

// Database Model
const Submission = require('./models/Submission');

// Multer Local Storage Configuration
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    const fileExt = path.extname(file.originalname);
    const fileBase = path.basename(file.originalname, fileExt).replace(/[^a-zA-Z0-9]/g, '_');
    cb(null, `${uniqueSuffix}-${fileBase}${fileExt}`);
  }
});

// Multer upload filter
const upload = multer({
  storage: storage,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: function (req, file, cb) {
    const allowedExtensions = ['.png', '.jpg', '.jpeg', '.pdf', '.zip'];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowedExtensions.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`Security breach: Payload format ${ext} not supported.`));
    }
  }
});

// Configure Cloudinary if credentials present
const isCloudinaryConfigured = !!(
  process.env.CLOUDINARY_CLOUD_NAME &&
  process.env.CLOUDINARY_API_KEY &&
  process.env.CLOUDINARY_API_SECRET
);

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET
  });
  console.log('>>> CLOUDINARY ENGINE CONFIGURATION READY.');
} else {
  console.log('>>> WARNING: Cloudinary credentials deficient. Defaulting to local filesystem storage.');
}

// CSV database helpers
function escapeCSV(val) {
  if (val === null || val === undefined) {
    return '""';
  }
  let str = String(val);
  str = str.replace(/"/g, '""');
  return `"${str}"`;
}

function logToCSV(data) {
  const csvPath = path.join(__dirname, 'submissions.csv');
  const headers = ['Timestamp', 'Name', 'Email', 'Phone', 'Subject', 'Message', 'Attachments'];
  
  const fileExists = fs.existsSync(csvPath);
  const timestamp = new Date().toISOString();
  const subjectVal = data.subject === 'Other' ? `Other: ${data.subject_other}` : data.subject;
  const attachmentsVal = data.attachments && data.attachments.length > 0 ? data.attachments.join('; ') : '';
  
  const row = [
    escapeCSV(timestamp),
    escapeCSV(data.name),
    escapeCSV(data.email),
    escapeCSV(data.phone || ''),
    escapeCSV(subjectVal),
    escapeCSV(data.message),
    escapeCSV(attachmentsVal)
  ].join(',');
  
  if (!fileExists) {
    const headerRow = headers.map(h => escapeCSV(h)).join(',');
    fs.writeFileSync(csvPath, headerRow + '\n' + row + '\n', 'utf8');
  } else {
    fs.appendFileSync(csvPath, row + '\n', 'utf8');
  }
}

// Submissions API endpoint
app.post('/api/submissions', upload.array('attachments', 10), async (req, res) => {
  try {
    const { name, email, phone, subject, subject_other, message } = req.body;
    
    // Core parameters validation
    if (!name || !email || !subject || !message) {
      return res.status(400).json({ 
        success: false, 
        error: 'TRANSMISSION ABORTED: REQUIRED PARAMETERS DEFICIENT.' 
      });
    }

    if (subject === 'Other' && !subject_other) {
      return res.status(400).json({ 
        success: false, 
        error: 'TRANSMISSION ABORTED: CUSTOM SUBJECT NOT SPECIFIED.' 
      });
    }

    const fileUrls = [];

    // Process attachments
    if (req.files && req.files.length > 0) {
      for (const file of req.files) {
        if (isCloudinaryConfigured) {
          try {
            // Upload local file to Cloudinary
            const result = await cloudinary.uploader.upload(file.path, {
              folder: 'portfolio_attachments',
              resource_type: 'auto'
            });
            fileUrls.push(result.secure_url);
            
            // Delete local temp file
            fs.unlinkSync(file.path);
          } catch (cloudErr) {
            console.error('Cloudinary upload failure, falling back to local path:', cloudErr);
            // Fallback to local URL if Cloudinary fails
            const localUrl = `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
            fileUrls.push(localUrl);
          }
        } else {
          // Serve locally
          const localUrl = `${req.protocol}://${req.get('host')}/uploads/${file.filename}`;
          fileUrls.push(localUrl);
        }
      }
    }

    // Save submission to database
    const newSubmission = new Submission({
      name,
      email,
      phone: phone || '',
      subject,
      customSubject: subject === 'Other' ? subject_other : '',
      payload: message,
      attachments: fileUrls
    });

    await newSubmission.save();
    console.log(`>>> SECURE DISPATCH RECEIVED: ${name.toUpperCase()} (${email})`);

    // Log submission to CSV file (simple tabular database)
    try {
      logToCSV({
        name,
        email,
        phone,
        subject,
        subject_other,
        message,
        attachments: fileUrls
      });
      console.log('>>> SUBMISSION LOGGED TO CSV FILE.');
    } catch (csvErr) {
      console.error('CSV logging failure:', csvErr);
    }

    res.status(200).json({
      success: true,
      message: 'TRANSMISSION SECURED SUCCESSFUL. SECURE UPLINK ESTABLISHED.',
      data: newSubmission
    });

  } catch (err) {
    console.error('Submission parsing error:', err);
    res.status(500).json({
      success: false,
      error: `SERVER UPLINK FAILURE: ${err.message}`
    });
  }
});

// Error handling middleware (e.g. Multer limit errors)
app.use((err, req, res, next) => {
  if (err) {
    console.error('Global Server Error caught:', err.message);
    res.status(500).json({
      success: false,
      error: `UPLINK DISCREPANCY: ${err.message}`
    });
  } else {
    next();
  }
});

// Start Server
app.listen(PORT, () => {
  console.log(`>>> SECURE OS PORTFOLIO BACKEND EXPOSED ON PORT ${PORT}`);
});
