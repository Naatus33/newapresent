const express = require('express');
const fs = require('fs');
const path = require('path');
const cheerio = require('cheerio');

const app = express();
const PORT = 5173;
const SLIDES_DIR = path.resolve(__dirname);

app.use(express.json({ limit: '10mb' }));
app.use(express.text({ limit: '10mb', type: 'text/html' }));

app.use('/editor', express.static(path.join(__dirname, 'editor')));

app.get('/', (req, res) => {
    res.redirect('/editor/');
});

function getSlideFiles() {
    const files = fs.readdirSync(SLIDES_DIR)
        .filter(f => f.startsWith('slide') && f.endsWith('.html'))
        .sort((a, b) => {
            const numA = parseInt(a.match(/\d+/)?.[0] || '0');
            const numB = parseInt(b.match(/\d+/)?.[0] || '0');
            if (numA !== numB) return numA - numB;
            return a.localeCompare(b);
        });
    return files;
}

function safeSlidePath(name) {
    if (!name || typeof name !== 'string') return null;
    const base = name.replace(/\.html$/i, '').replace(/[/\\]/g, '');
    const filename = `${base}.html`;
    if (!/^slide[\w.-]+\.html$/i.test(filename)) return null;
    const resolved = path.resolve(SLIDES_DIR, filename);
    const root = path.resolve(SLIDES_DIR);
    if (!resolved.startsWith(root + path.sep) && resolved !== root) return null;
    return resolved;
}

function extractTitle(html) {
    const $ = cheerio.load(html);
    return $('title').text() || 'Sem título';
}

app.get('/api/slides', (req, res) => {
    try {
        const files = getSlideFiles();
        const slides = files.map((file, index) => {
            const html = fs.readFileSync(path.join(SLIDES_DIR, file), 'utf-8');
            return {
                name: file.replace('.html', ''),
                filename: file,
                title: extractTitle(html),
                order: index
            };
        });
        res.json(slides);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.get('/api/slides/:name', (req, res) => {
    try {
        const filepath = safeSlidePath(req.params.name);
        if (!filepath || !fs.existsSync(filepath)) {
            return res.status(404).json({ error: 'Slide não encontrado' });
        }
        const html = fs.readFileSync(filepath, 'utf-8');
        res.json({ name: req.params.name.replace(/\.html$/i, ''), filename: path.basename(filepath), html });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.put('/api/slides/:name', (req, res) => {
    try {
        const filepath = safeSlidePath(req.params.name);
        if (!filepath || !fs.existsSync(filepath)) {
            return res.status(404).json({ error: 'Slide não encontrado' });
        }
        const { html } = req.body;
        if (!html) {
            return res.status(400).json({ error: 'HTML não fornecido' });
        }
        fs.writeFileSync(filepath, html, 'utf-8');
        res.json({ success: true, name: req.params.name });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/slides/reorder', (req, res) => {
    try {
        const { order } = req.body;
        if (!Array.isArray(order) || order.length === 0) {
            return res.status(400).json({ error: 'order deve ser um array de nomes de slides' });
        }
        const allFiles = getSlideFiles();
        const nameSet = new Set(allFiles.map(f => f.replace(/\.html$/i, '')));
        if (order.length !== allFiles.length) {
            return res.status(400).json({ error: 'order deve incluir todos os slides' });
        }
        for (const n of order) {
            const key = String(n).replace(/\.html$/i, '');
            if (!nameSet.has(key)) {
                return res.status(400).json({ error: 'Nome de slide inválido na ordem' });
            }
        }
        const contents = [];
        for (const rawName of order) {
            const filepath = safeSlidePath(rawName);
            if (!filepath || !fs.existsSync(filepath)) {
                return res.status(400).json({ error: 'Slide não encontrado: ' + rawName });
            }
            contents.push(fs.readFileSync(filepath, 'utf-8'));
        }
        const tmpDir = path.join(SLIDES_DIR, '.reorder_tmp');
        if (!fs.existsSync(tmpDir)) fs.mkdirSync(tmpDir, { recursive: true });
        for (let i = 0; i < contents.length; i++) {
            fs.writeFileSync(path.join(tmpDir, `t${i}.html`), contents[i], 'utf-8');
        }
        for (const f of allFiles) {
            fs.unlinkSync(path.join(SLIDES_DIR, f));
        }
        for (let i = 0; i < contents.length; i++) {
            const dest = path.join(SLIDES_DIR, `slide${i + 1}.html`);
            fs.renameSync(path.join(tmpDir, `t${i}.html`), dest);
        }
        try {
            fs.rmSync(tmpDir, { recursive: true, force: true });
        } catch (e) { /* ignore */ }
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/slides', (req, res) => {
    try {
        const { html } = req.body;
        if (!html) {
            return res.status(400).json({ error: 'HTML não fornecido' });
        }
        const files = getSlideFiles();
        const numbers = files.map(f => parseInt(f.match(/\d+/)?.[0] || '0'));
        const nextNum = Math.max(...numbers, 0) + 1;
        const filename = `slide${nextNum}.html`;
        const filepath = path.join(SLIDES_DIR, filename);
        fs.writeFileSync(filepath, html, 'utf-8');
        res.json({ success: true, name: `slide${nextNum}`, filename });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.delete('/api/slides/:name', (req, res) => {
    try {
        const filepath = safeSlidePath(req.params.name);
        if (!filepath || !fs.existsSync(filepath)) {
            return res.status(404).json({ error: 'Slide não encontrado' });
        }
        fs.unlinkSync(filepath);
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/slides/:name/duplicate', (req, res) => {
    try {
        const filepath = safeSlidePath(req.params.name);
        if (!filepath || !fs.existsSync(filepath)) {
            return res.status(404).json({ error: 'Slide não encontrado' });
        }
        const html = fs.readFileSync(filepath, 'utf-8');
        const files = getSlideFiles();
        const numbers = files.map(f => parseInt(f.match(/\d+/)?.[0] || '0'));
        const nextNum = Math.max(...numbers, 0) + 1;
        const newFilename = `slide${nextNum}.html`;
        const $ = cheerio.load(html);
        const oldTitle = $('title').text();
        $('title').text(oldTitle + ' (cópia)');
        fs.writeFileSync(path.join(SLIDES_DIR, newFilename), $.html(), 'utf-8');
        res.json({ success: true, name: `slide${nextNum}`, filename: newFilename });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.post('/api/upload', express.raw({ type: '*/*', limit: '20mb' }), (req, res) => {
    try {
        const uploadsDir = path.join(__dirname, 'editor', 'uploads');
        if (!fs.existsSync(uploadsDir)) {
            fs.mkdirSync(uploadsDir, { recursive: true });
        }
        const filename = `img_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.png`;
        fs.writeFileSync(path.join(uploadsDir, filename), req.body);
        res.json({ url: `/editor/uploads/${filename}` });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`\n  Editor de Slides rodando em: http://localhost:${PORT}\n`);
});
