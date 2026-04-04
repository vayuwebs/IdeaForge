import { NextResponse } from 'next/server';
import { getAuthUrl } from '@/lib/gmail';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const next = searchParams.get('next') || '/management/email';
  const url = getAuthUrl(next);
  return NextResponse.redirect(new URL(url, process.env.NEXTAUTH_URL || 'http://localhost:3000'));
}
