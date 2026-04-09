import express from 'express';
import { createServer as createViteServer } from 'vite';
import path from 'path';
import cors from 'cors';
import multer from 'multer';
import fs from 'fs';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { initDb } from './db';

const JWT_SECRET = process.env.JWT_SECRET || 'chunar-digital-media-secret-key-2026';
const PORT = 3000;

// Setup upload directories
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const ARTWORK_DIR = path.join(UPLOADS_DIR, 'artwork');
const TRACKS_DIR = path.join(UPLOADS_DIR, 'tracks');
const PROFILES_DIR = path.join(UPLOADS_DIR, 'profiles');

[ARTWORK_DIR, TRACKS_DIR, PROFILES_DIR].forEach(dir => {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
});

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    if (file.fieldname === 'artwork') cb(null, ARTWORK_DIR);
    else if (file.fieldname === 'track') cb(null, TRACKS_DIR);
    else if (file.fieldname === 'profile_photo') cb(null, PROFILES_DIR);
    else cb(null, UPLOADS_DIR);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ storage });

async function startServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());
  app.use('/uploads', express.static(UPLOADS_DIR));

  const db = await initDb();

  // Middleware to authenticate JWT
  const authenticateToken = (req: any, res: any, next: any) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];
    if (token == null) return res.sendStatus(401);

    jwt.verify(token, JWT_SECRET, (err: any, user: any) => {
      if (err) return res.sendStatus(403);
      req.user = user;
      next();
    });
  };

  const requireAdmin = (req: any, res: any, next: any) => {
    if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });
    next();
  };

  // --- AUTH ROUTES ---
  app.post('/api/auth/login', async (req, res) => {
    const { email, password } = req.body;
    const user = await db.get('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) return res.status(400).json({ error: 'User not found' });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(400).json({ error: 'Invalid password' });

    const token = jwt.sign({ id: user.id, email: user.email, role: user.role }, JWT_SECRET);
    const { password: _, ...userWithoutPassword } = user;
    res.json({ token, user: userWithoutPassword });
  });

  app.post('/api/auth/register', async (req, res) => {
    const { name, email, password } = req.body;
    try {
      const hash = await bcrypt.hash(password, 10);
      const result = await db.run('INSERT INTO users (name, email, password) VALUES (?, ?, ?)', [name, email, hash]);
      const token = jwt.sign({ id: result.lastID, email, role: 'user' }, JWT_SECRET);
      res.json({ token, user: { id: result.lastID, name, email, role: 'user', amount: 0 } });
    } catch (err) {
      res.status(400).json({ error: 'Email already exists' });
    }
  });

  app.get('/api/auth/me', authenticateToken, async (req: any, res) => {
    const user = await db.get('SELECT id, name, email, role, amount, profile_photo FROM users WHERE id = ?', [req.user.id]);
    res.json(user);
  });

  // --- RELEASES ROUTES ---
  app.post('/api/releases', authenticateToken, upload.fields([{ name: 'artwork', maxCount: 1 }, { name: 'track', maxCount: 1 }]), async (req: any, res) => {
    const { song_name, singer, lyricist, music_director, label, c_line, p_line, release_year, meta_id } = req.body;
    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    const artwork_path = files['artwork']?.[0]?.filename || null;
    const track_path = files['track']?.[0]?.filename || null;

    try {
      const result = await db.run(
        `INSERT INTO releases (user_id, song_name, singer, lyricist, music_director, label, c_line, p_line, release_year, meta_id, artwork_path, track_path) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [req.user.id, song_name, singer, lyricist, music_director, label, c_line, p_line, release_year, meta_id, artwork_path, track_path]
      );
      res.json({ id: result.lastID, message: 'Release submitted successfully' });
    } catch (err) {
      res.status(500).json({ error: 'Failed to submit release' });
    }
  });

  app.get('/api/releases', authenticateToken, async (req: any, res) => {
    if (req.user.role === 'admin') {
      const releases = await db.all('SELECT releases.*, users.name as user_name, users.email as user_email FROM releases JOIN users ON releases.user_id = users.id ORDER BY created_at DESC');
      res.json(releases);
    } else {
      const releases = await db.all('SELECT * FROM releases WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
      res.json(releases);
    }
  });

  app.put('/api/releases/:id', authenticateToken, requireAdmin, async (req: any, res) => {
    const { id } = req.params;
    const { status, isrc_code, upc_code } = req.body;
    await db.run(
      'UPDATE releases SET status = ?, isrc_code = ?, upc_code = ? WHERE id = ?',
      [status, isrc_code, upc_code, id]
    );
    res.json({ message: 'Release updated' });
  });

  // --- YT CLAIMS ROUTES ---
  app.post('/api/yt-claims', authenticateToken, async (req: any, res) => {
    const { yt_link } = req.body;
    await db.run('INSERT INTO yt_claims (user_id, yt_link) VALUES (?, ?)', [req.user.id, yt_link]);
    res.json({ message: 'Claim submitted' });
  });

  app.get('/api/yt-claims', authenticateToken, async (req: any, res) => {
    if (req.user.role === 'admin') {
      const claims = await db.all('SELECT yt_claims.*, users.name as user_name FROM yt_claims JOIN users ON yt_claims.user_id = users.id ORDER BY created_at DESC');
      res.json(claims);
    } else {
      const claims = await db.all('SELECT * FROM yt_claims WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
      res.json(claims);
    }
  });

  app.put('/api/yt-claims/:id', authenticateToken, requireAdmin, async (req: any, res) => {
    const { status } = req.body;
    await db.run('UPDATE yt_claims SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'Claim updated' });
  });

  // --- OAC ROUTES ---
  app.post('/api/oac', authenticateToken, async (req: any, res) => {
    const { artist_name, topic_links, yt_channel } = req.body;
    await db.run('INSERT INTO oac_requests (user_id, artist_name, topic_links, yt_channel) VALUES (?, ?, ?, ?)', [req.user.id, artist_name, topic_links, yt_channel]);
    res.json({ message: 'OAC request submitted' });
  });

  app.get('/api/oac', authenticateToken, async (req: any, res) => {
    if (req.user.role === 'admin') {
      const requests = await db.all('SELECT oac_requests.*, users.name as user_name FROM oac_requests JOIN users ON oac_requests.user_id = users.id ORDER BY created_at DESC');
      res.json(requests);
    } else {
      const requests = await db.all('SELECT * FROM oac_requests WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
      res.json(requests);
    }
  });

  app.put('/api/oac/:id', authenticateToken, requireAdmin, async (req: any, res) => {
    const { status } = req.body;
    await db.run('UPDATE oac_requests SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'OAC request updated' });
  });

  // --- MCN ROUTES ---
  app.post('/api/mcn', authenticateToken, async (req: any, res) => {
    const { yt_channel } = req.body;
    await db.run('INSERT INTO mcn_requests (user_id, yt_channel) VALUES (?, ?)', [req.user.id, yt_channel]);
    res.json({ message: 'MCN request submitted' });
  });

  app.get('/api/mcn', authenticateToken, async (req: any, res) => {
    if (req.user.role === 'admin') {
      const requests = await db.all('SELECT mcn_requests.*, users.name as user_name FROM mcn_requests JOIN users ON mcn_requests.user_id = users.id ORDER BY created_at DESC');
      res.json(requests);
    } else {
      const requests = await db.all('SELECT * FROM mcn_requests WHERE user_id = ? ORDER BY created_at DESC', [req.user.id]);
      res.json(requests);
    }
  });

  app.put('/api/mcn/:id', authenticateToken, requireAdmin, async (req: any, res) => {
    const { status } = req.body;
    await db.run('UPDATE mcn_requests SET status = ? WHERE id = ?', [status, req.params.id]);
    res.json({ message: 'MCN request updated' });
  });

  // --- USERS ROUTES (ADMIN) ---
  app.get('/api/users', authenticateToken, requireAdmin, async (req: any, res) => {
    const users = await db.all('SELECT id, name, email, role, amount, profile_photo FROM users ORDER BY id DESC');
    res.json(users);
  });

  app.post('/api/users', authenticateToken, requireAdmin, async (req: any, res) => {
    const { name, email, password, role } = req.body;
    try {
      const hash = await bcrypt.hash(password, 10);
      await db.run('INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)', [name, email, hash, role || 'user']);
      res.json({ message: 'User created' });
    } catch (err) {
      res.status(400).json({ error: 'Email already exists' });
    }
  });

  app.put('/api/users/:id/amount', authenticateToken, requireAdmin, async (req: any, res) => {
    const { amount } = req.body;
    await db.run('UPDATE users SET amount = ? WHERE id = ?', [amount, req.params.id]);
    res.json({ message: 'Amount updated' });
  });

  // --- ACCOUNT ROUTES ---
  app.put('/api/account/password', authenticateToken, async (req: any, res) => {
    const { password } = req.body;
    const hash = await bcrypt.hash(password, 10);
    await db.run('UPDATE users SET password = ? WHERE id = ?', [hash, req.user.id]);
    res.json({ message: 'Password updated' });
  });

  app.put('/api/account/photo', authenticateToken, upload.single('profile_photo'), async (req: any, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    await db.run('UPDATE users SET profile_photo = ? WHERE id = ?', [req.file.filename, req.user.id]);
    res.json({ message: 'Photo updated', photo: req.file.filename });
  });

  // --- DASHBOARD STATS ---
  app.get('/api/stats', authenticateToken, async (req: any, res) => {
    let stats;
    if (req.user.role === 'admin') {
      const total = await db.get('SELECT COUNT(*) as count FROM releases');
      const pending = await db.get('SELECT COUNT(*) as count FROM releases WHERE status = "Pending"');
      const approved = await db.get('SELECT COUNT(*) as count FROM releases WHERE status = "Approved"');
      const rejected = await db.get('SELECT COUNT(*) as count FROM releases WHERE status = "Rejected"');
      stats = { total: total.count, pending: pending.count, approved: approved.count, rejected: rejected.count };
    } else {
      const total = await db.get('SELECT COUNT(*) as count FROM releases WHERE user_id = ?', [req.user.id]);
      const pending = await db.get('SELECT COUNT(*) as count FROM releases WHERE user_id = ? AND status = "Pending"', [req.user.id]);
      const approved = await db.get('SELECT COUNT(*) as count FROM releases WHERE user_id = ? AND status = "Approved"', [req.user.id]);
      const rejected = await db.get('SELECT COUNT(*) as count FROM releases WHERE user_id = ? AND status = "Rejected"', [req.user.id]);
      stats = { total: total.count, pending: pending.count, approved: approved.count, rejected: rejected.count };
    }
    res.json(stats);
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch(console.error);
