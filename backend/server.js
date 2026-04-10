const express = require('express');
const multer = require('multer');
const cors = require('cors');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const upload = multer({ dest: 'uploads/' });

// --- Route: The Detection Engine ---
app.post('/api/detect', upload.single('audio'), (req, res) => {
    if (!req.file) return res.status(400).send('No audio file uploaded.');

    // Multer strips the extension — rename file so librosa can detect the format
    const ext = path.extname(req.file.originalname) || '.wav';
    const filePath = req.file.path + ext;
    fs.renameSync(req.file.path, filePath);

    const pythonPath = 'py';
    const scriptPath = path.join(__dirname, '../ml_model/predict.py');

    const pythonProcess = spawn(pythonPath, [scriptPath, filePath]);

    let resultData = '';
    let errorData = '';

    pythonProcess.stdout.on('data', (data) => {
        resultData += data.toString();
    });

    pythonProcess.stderr.on('data', (data) => {
        errorData += data.toString();
    });

    pythonProcess.on('close', (code) => {
        // Clean up the uploaded file
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);

        // TensorFlow logs many lines — only the last line is the score
        const lines = resultData.trim().split('\n');
        const lastLine = lines[lines.length - 1];
        const score = parseFloat(lastLine);

        console.log("Parsed Score:", score);

        if (isNaN(score)) {
            return res.status(500).json({
                success: false,
                error: "AI Model failed to return a valid score.",
                details: errorData
            });
        }

        const isFake = score > 0.5;
        res.json({
            filename: req.file.originalname,
            label: isFake ? 'Deepfake' : 'Real',
            score: score,
            risk: isFake ? 'High' : 'Low'
        });
    });
});

app.listen(5000, () => console.log('🚀 Backend running on http://localhost:5000'));