export const SITE_NAME = 'KsyncBot';

const pageTitles: Record<string, string> = {
  '/': 'Home',
  '/commands': 'Commands',
  '/emotechecker': 'Emote Checker',
  '/docs': 'Docs',
  '/privacy': 'Privacy Policy',
  '/account': 'Account',
  '/side-projects/niedziele-handlowe': 'Niedziele Handlowe',
  '/side-projects/evolutionle': 'Evolutionle'
};

export function getPageTitle(pathname: string): string {
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  return pageTitles[normalized] ?? normalized;
}

export function getFullPageTitle(pathname: string): string {
  return `${getPageTitle(pathname)} | ${SITE_NAME}`;
}
