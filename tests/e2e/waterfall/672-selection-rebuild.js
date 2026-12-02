import { expect } from '../fixtures/proof.js';

export async function expectSelectionRebuild(page, checkbox, workId, requests) {
  await checkbox.click({ modifiers: ['Control'] });
  await expect(page.locator(`[data-work-id="${workId}"]`)).toHaveCount(1);
  expect(requests).toHaveLength(1);
  expect(requests[0]).not.toHaveProperty('anchorWorkId');
}
