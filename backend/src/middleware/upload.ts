import multer, { FileFilterCallback as FFCB } from 'multer';
import path from 'path';
import fs from 'fs';
import { Request as Req } from 'express';

const DIR = path.join(__dirname, '..', '..', 'uploads');

if (!fs.existsSync(DIR)) fs.mkdirSync(DIR, { recursive: true });

const store = multer.diskStorage({
  destination: (req, file, cb) => cb(null, DIR),
  filename: (req, file, cb) => {
    const id = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${id}${path.extname(file.originalname)}`);
  },
});

const filter = (req: Req, file: Express.Multer.File, cb: FFCB) => {
  const ok = ['application/pdf', 'text/plain'];
  ok.includes(file.mimetype) 
    ? cb(null, true) 
    : cb(new Error('Only PDF or .txt allowed.'));
};

export const upload = multer({
  storage: store,
  fileFilter: filter,
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});