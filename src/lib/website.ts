// Opens a zivofly.app page in the phone's secure browser tab (Chrome Custom Tab / Safari View).
// Used for pages that stay on the website: Privacy, Terms, and connecting channels
// (Facebook and Google block their login inside apps' web views).
import * as WebBrowser from 'expo-web-browser';

export const WEBSITE = 'https://zivofly.app';

export async function openWebsite(path: string) {
  await WebBrowser.openBrowserAsync(`${WEBSITE}${path}`, {
    presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
  });
}
