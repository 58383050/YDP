export async function openBlacklistFromSettings(page) {
  await page.getByTestId('topbar-settings').click();
}
