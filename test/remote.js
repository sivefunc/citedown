/**
 * Only in the test copy, loaded before the popup's own script. Automation can't look inside
 * Firefox's extension pages, so the popup reports to the chat page and takes its orders there.
 */
const query = chrome.tabs.query.bind(chrome.tabs);
// A tab can't be its own popup, so it reads the chat's tab instead of the active one.
chrome.tabs.query = async () =>
  (await query({})).filter((tab) => /^https:\/\/chatgpt\.com\/(c|s|share)\//.test(tab.url ?? ""));

const visibleText = (id) => {
  const element = document.getElementById(id);
  return element?.checkVisibility() ? element.textContent.trim() : "";
};

async function report() {
  const ids = ["title", "meta", "status", "missing", "notice-title"];
  const state = {
    ...Object.fromEntries(ids.map((id) => [id, visibleText(id)])),
    footnotes: document.querySelector("input[value=footnotes]").checked,
    reports: [...document.querySelectorAll("#picker option")].map((option) => option.textContent),
  };
  const [tab] = await chrome.tabs.query({});
  if (tab) {
    const [{ result: order }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      args: [JSON.stringify(state)],
      func: (json) => {
        const { dataset } = document.documentElement;
        dataset.popup = json;
        const { order: next } = dataset;
        delete dataset.order;
        return next;
      },
    });
    if (order) document.querySelector(order).click();
  }
  setTimeout(report, 30);
}

document.addEventListener("DOMContentLoaded", report);
