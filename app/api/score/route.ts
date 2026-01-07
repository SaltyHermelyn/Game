import { NextResponse } from 'next/server';
import { put, list } from '@vercel/blob';


const FILE = 'scores.json';


export async function GET() {
try {
const blobs = await list();
const file = blobs.blobs.find(b => b.pathname === FILE);
if (!file) return NextResponse.json([]);
const res = await fetch(file.url);
return NextResponse.json(await res.json());
} catch {
return NextResponse.json([]);
}
}


export async function POST(req: Request) {
const { name, score } = await req.json();
const blobs = await list();
const file = blobs.blobs.find(b => b.pathname === FILE);
let data: any[] = [];
if (file) {
const res = await fetch(file.url);
data = await res.json();
}
data.push({ name, score });
data.sort((a, b) => b.score - a.score);
await put(FILE, JSON.stringify(data), { access: 'public' });
return NextResponse.json({ ok: true });
}