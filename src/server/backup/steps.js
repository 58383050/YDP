export const ROWS_PER_STEP = 1024;

export function finishSteps(steps) {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

export async function finishStepsAsync(steps) {
  await new Promise((resolve) => setTimeout(resolve, 0));
  let step = steps.next();
  while (!step.done) {
    await new Promise((resolve) => setTimeout(resolve, 0));
    step = steps.next();
  }
  return step.value;
}
