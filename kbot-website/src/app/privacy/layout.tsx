import type { Metadata } from 'next';
import React from 'react';

import { getPageTitle } from '@/lib/pageTitles';

export const metadata: Metadata = {
  title: getPageTitle('/privacy')
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
