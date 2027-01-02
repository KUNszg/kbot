'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { sendGAEvent } from '@next/third-parties/google';

import { getFullPageTitle } from '@/lib/pageTitles';

// GA only records the initial load by itself; sections are switched with client-side
// navigation, so send a page_view for every subsequent route change.
export default function PageViewTracker() {
  const pathname = usePathname();
  const lastTrackedPath = useRef<string | null>(null);

  useEffect(() => {
    if (!pathname) return;

    // initial page_view is already sent by the GoogleAnalytics config call
    if (lastTrackedPath.current === null) {
      lastTrackedPath.current = pathname;
      return;
    }
    if (lastTrackedPath.current === pathname) return;
    lastTrackedPath.current = pathname;

    sendGAEvent('event', 'page_view', {
      page_title: getFullPageTitle(pathname),
      page_location: window.location.href,
      page_path: pathname
    });
  }, [pathname]);

  return null;
}
