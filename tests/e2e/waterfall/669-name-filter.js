import { expect } from '../fixtures/proof.js';

export async function expectNameFilterPreservesSelection(page, repo, { visible, hidden, name }) {
  const search = page.getByTestId('panel-search');
  const selection = repo.listSelection();
  await search.fill(name);
  await search.press('Enter');
  await expect(page.getByTestId(`artist-row-a${hidden}`)).toHaveCount(0);
  await expect(page.getByTestId(`artist-row-a${visible}`)).toBeVisible();
  expect(repo.listSelection()).toEqual(selection);
}
