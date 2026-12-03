export async function openBlacklistFromSettings(page) {
  await page.getByTestId('topbar-settings').click();
  await page.getByTestId('settings-drawer').getByTestId('settings-blacklist').click();
}
