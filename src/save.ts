/** Resolves to `false` if the user cancels. Rejects if the browser can't save the file. */
export async function saveFile(name: string, content: string): Promise<boolean> {
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown;charset=utf-8" }));
  try {
    // Without a dialog: in Firefox it would close the popup, and the file's address with it.
    const id = await chrome.downloads.download({ url, filename: name, saveAs: false });
    return await finished(id);
  } finally {
    URL.revokeObjectURL(url);
  }
}

function finished(id: number): Promise<boolean> {
  const { promise, resolve, reject } = Promise.withResolvers<boolean>();
  const settle = (state: string | undefined, error: string | undefined): void => {
    if (state === "complete") resolve(true);
    else if (error === "USER_CANCELED") resolve(false);
    else if (state === "interrupted") reject(new Error(error ?? "interrupted"));
  };
  const onChanged = (change: chrome.downloads.DownloadDelta): void => {
    if (change.id === id) settle(change.state?.current, change.error?.current);
  };
  chrome.downloads.onChanged.addListener(onChanged);
  // A small file can be done before the listener is in place.
  chrome.downloads
    .search({ id })
    .then(([item]) => settle(item?.state, item?.error))
    .catch(reject);
  return promise.finally(() => chrome.downloads.onChanged.removeListener(onChanged));
}
