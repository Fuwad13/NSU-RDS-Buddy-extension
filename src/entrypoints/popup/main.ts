import { browser } from "wxt/browser";

document.addEventListener("DOMContentLoaded", () => {
  document
    .querySelectorAll<HTMLAnchorElement>('a[target="_blank"]')
    .forEach((link) => {
      link.addEventListener("click", (event) => {
        event.preventDefault();
        browser.tabs.create({ url: link.href });
      });
    });
});
