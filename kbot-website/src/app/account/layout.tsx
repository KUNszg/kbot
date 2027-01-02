import type { Metadata } from 'next';
import React from 'react';

import SessionProvider from '../providers/SessionProvider';
import { getPageTitle } from '@/lib/pageTitles';

export const metadata: Metadata = {
  title: getPageTitle('/account')
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return <SessionProvider>{children}</SessionProvider>;
}
