'use client';

import { useParams } from 'next/navigation';
import SharedProfile from '@/components/SharedProfile';

export default function SharedProfileBySlugPage() {
  const params = useParams<{ slug: string }>();
  const slug = Array.isArray(params?.slug) ? params?.slug[0] : params?.slug;
  return <SharedProfile slug={String(slug || '')} />;
}
