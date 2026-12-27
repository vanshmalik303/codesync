// The page is built in memory, so this address only helps us work out paths.
const WORKSPACE_URL = 'http://workspace/';

const FILE_TYPES = {
  css: 'text/css',
  js: 'text/javascript',
  mjs: 'text/javascript',
  svg: 'image/svg+xml',
};

/** Finds the workspace file that a link in the page points to, like "../style.css". */
function findLinkedFile(link, htmlFile, files) {
  const pageUrl = new URL(htmlFile.name, WORKSPACE_URL);
  if (!URL.canParse(link, pageUrl)) return undefined;

  const linkUrl = new URL(link, pageUrl);
  return files.find((file) => {
    const fileUrl = new URL(file.name, WORKSPACE_URL);
    return fileUrl.host === linkUrl.host && fileUrl.pathname === linkUrl.pathname;
  });
}

/**
 * Returns the HTML of a page with its CSS, JavaScript and SVG files packed inside it.
 * src="app.js" becomes src="data:text/javascript,...the code of app.js...".
 * Links to other websites stay as they are.
 */
export function buildPreviewPage(htmlFile, files) {
  const linkPattern = /(\s)(src|href)\s*=\s*(["'])(.*?)\3/gi;

  return htmlFile.content.replace(linkPattern, (original, space, attribute, quote, link) => {
    const file = findLinkedFile(link, htmlFile, files);
    const fileType = file && FILE_TYPES[file.name.split('.').pop().toLowerCase()];
    if (!fileType) return original;

    const code = encodeURIComponent(file.content);
    return `${space}${attribute}="data:${fileType};charset=utf-8,${code}"`;
  });
}
