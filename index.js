import 'dotenv/config';
import express from 'express';
import multer from 'multer';
import fs from 'fs/promises';
import { GoogleGenAI } from '@google/genai';

const app = express();
const upload = multer({ dest: 'uploads/' });
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

const GEMINI_MODEL = 'gemini-2.5-flash';

app.use(express.json());
const port = process.env.PORT || 3000;

function extractText(resp) {
    try {
        const text=
            resp?.response?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.candidates?.[0]?.content?.parts?.[0]?.text ??
            resp?.candidates?.[0]?.content?.text;
        return text ?? JSON.stringify(resp, null, 2);

    }catch (err){
        console.error('Error extracting text:', err);
        return JSON.stringify(resp, null, 2);
    }
}

app.post('/generate-text', async (req, res) => {
    const { prompt } = req.body;

    if (!prompt) {
        return res.status(400).json({ error: 'Prompt is required' });
    }

    try {
        const { prompt } = req.body;
        const resp = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: prompt
        });

        res.json({ result: extractText(resp) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/generate-from-image', upload.single('image'), async (req, res) => {

    try {
        const { prompt } = req.body;

        if (!req.file) {
            return res.status(400).json({ error: 'Image file is required (field name: image)' });
        }

        const imageBase64 = await fs.readFile(req.file.path, {encoding: 'base64'});

        const resp = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: [
                {text: prompt}, 
                {inlineData: {mimeType: req.file.mimetype, data: imageBase64}}
            ]
        });

        res.json({ result: extractText(resp) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/generate-from-document', upload.single('document'), async (req, res) => {
    try {
        const { prompt } = req.body;
        
        if (!req.file) {
            return res.status(400).json({ error: 'Document file is required (field name: document)' });
        }

        const docBase64 = await fs.readFile(req.file.path, {encoding: 'base64'});

        const resp = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: [
                {text: prompt || "Ringkas dokumen berikut:"}, 
                {inlineData: {mimeType: req.file.mimetype, data: docBase64}}
            ]
        });

        res.json({ result: extractText(resp) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/generate-from-audio', upload.single('audio'), async (req, res) => {  
    try {
        const { prompt } = req.body;

        if (!req.file) {
            return res.status(400).json({ error: 'Audio file is required (field name: audio)' });
        }

        const audioBase64 = await fs.readFile(req.file.path, {encoding: 'base64'});
        const resp = await ai.models.generateContent({
            model: GEMINI_MODEL,
            contents: [
                {text: prompt || "Transkrip audio berikut:"},
                {inlineData: {mimeType: req.file.mimetype, data: audioBase64}}
            ]
        });

        res.json({ result: extractText(resp) });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
})

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});
