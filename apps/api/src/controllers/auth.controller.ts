import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../db/pool';

function signToken(userId: string) {
  return jwt.sign({ sub: userId }, process.env.JWT_SECRET as string);
} 
export async function register(req: Request, res: Response) {
  const { email, name, password } = req.body;
  const hash = await bcrypt.hash(password, 12);
  try {
    const [user] = await query(
      `INSERT INTO users (email, name, password_hash) VALUES ($1, $2, $3) RETURNING id, email, name`,
      [email, name, hash]
    );
    res.json({ token: signToken(user.id), user });
  } catch {
    res.status(400).json({ error: 'Email already in use' });
  }
}

export async function login(req: Request, res: Response) {
  const { email, password } = req.body;
  const [user] = await query(`SELECT * FROM users WHERE email = $1`, [email]);
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  res.json({ token: signToken(user.id), user: { id: user.id, email: user.email, name: user.name } });
}

export async function me(req: Request, res: Response) {
  const [user] = await query(`SELECT id, email, name FROM users WHERE id = $1`, [(req as any).userId]);
  res.json(user);
}