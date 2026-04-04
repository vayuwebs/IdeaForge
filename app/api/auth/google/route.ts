import { NextResponse } from 'next/server';
import { getAuthUrl } from '@/lib/gmail';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const next = searchParams.get('next') || '/management/email';
  const url = getAuthUrl(next, origin);
  return NextResponse.redirect(new URL(url, origin));
}
