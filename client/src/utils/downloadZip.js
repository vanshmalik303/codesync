/** Puts the files into one ZIP and saves it to the user's computer. */
export async function downloadZip(zipName, files) {
  // Loaded only when someone clicks Download, so the page itself stays small.
  // Loading fails if the website was updated while this tab was open.
  const { default: JSZip } = await import('jszip').catch(() => {
    throw new Error('CodeSync was updated. Refresh the page and try again.');
  });

  const zip = new JSZip();
  for (const file of files) {
    zip.file(file.name, file.content);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });

  // Browsers save a file when a link with the "download" attribute is clicked.
  const link = document.createElement('a');
  link.href = URL.createObjectURL(zipBlob);
  link.download = zipName;
  link.click();

  // Free the memory a little later, because Safari needs time to start saving.
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}
