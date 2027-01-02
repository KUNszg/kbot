import type { Metadata } from 'next';
import React from 'react';

import { getPageTitle } from '@/lib/pageTitles';

export async function generateMetadata({
  params
}: {
  params: Promise<{ slug?: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return { title: getPageTitle(`/${slug?.join('/') ?? ''}`) };
}

export default function SlugLayout({ children }: { children: React.ReactNode }) {
  return children;
}
