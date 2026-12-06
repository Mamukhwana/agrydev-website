export const publicOrigin = 'https://agrydev.co.za';
export const publicWebsite = publicOrigin + '/';
export const adminWebsite = 'https://admin.agrydev.co.za';
export const legacyAdminWebsite = 'https://agrydev-owner-inbox.pages.dev';

export function isAdminOrigin(origin) {
  return origin === adminWebsite || origin === legacyAdminWebsite;
}
