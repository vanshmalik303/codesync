import { describe, expect, it } from 'vitest';
import { buildPreviewPage } from './previewPage.js';

const files = [
  { name: 'style.css', content: 'body { color: red }' },
  { name: 'site/app.js', content: 'alert("hi")' },
  { name: 'site/about.html', content: 'About' },
];

function build(content) {
  return buildPreviewPage({ name: 'site/index.html', content }, files);
}

describe('buildPreviewPage', () => {
  it('packs in files from the same folder and the folder above', () => {
    expect(build('<script src="./app.js?v=2" defer></script>')).toBe(
      '<script src="data:text/javascript;charset=utf-8,alert(%22hi%22)" defer></script>'
    );
    expect(build("<link href='../style.css'>")).toBe(
      '<link href="data:text/css;charset=utf-8,body%20%7B%20color%3A%20red%20%7D">'
    );
  });

  it('leaves other links alone', () => {
    const page =
      '<a href="about.html"><a href="#top"><a href="http://[bad">' +
      '<script src="https://cdn.com/site/app.js"></script><img src="missing.svg">';
    expect(build(page)).toBe(page);
  });
});
