'use client';

import { useParams } from 'next/navigation';
import SharedProfile from '@/components/SharedProfile';

export default function SharedCollectionPage() {
  const params = useParams<{ token: string }>();
  const token = Array.isArray(params?.token) ? params?.token[0] : params?.token;
  return <SharedProfile token={String(token || '')} />;
}
