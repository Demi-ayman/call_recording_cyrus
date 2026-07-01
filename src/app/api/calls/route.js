import { NextResponse } from 'next/server';
import { getCalls } from '@/lib/db';

export async function GET() {
  try {
    const calls = await getCalls();
    return NextResponse.json(calls);
  } catch (error) {
    console.error('API Error in /api/calls:', error);
    return NextResponse.json({ error: 'Failed to fetch calls' }, { status: 500 });
  }
}
