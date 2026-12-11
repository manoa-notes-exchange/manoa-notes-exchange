// #47: a friendly label for a material's link, for example "Open in Google Docs",
// instead of showing the raw address. Used on the course page and My Home.
// Upload only allows Google Drive, Google Docs (which also hosts Slides, Sheets
// and Forms) and GitHub (#26 allowed hosts), so "Open link" is just a fallback.
export const linkLabel = (link: string): string => {
  try {
    const url = new URL(link);
    if (url.hostname === 'github.com') return 'Open on GitHub';
    if (url.hostname === 'drive.google.com') return 'Open in Google Drive';
    if (url.hostname === 'docs.google.com') {
      if (url.pathname.startsWith('/presentation')) return 'Open in Google Slides';
      if (url.pathname.startsWith('/spreadsheets')) return 'Open in Google Sheets';
      if (url.pathname.startsWith('/forms')) return 'Open in Google Forms';
      return 'Open in Google Docs';
    }
    return 'Open link';
  } catch {
    return 'Open link';
  }
};
