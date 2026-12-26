export const ROWS_PER_STEP = 128;

export function finishSteps(steps) {
  let step = steps.next();
  while (!step.done) step = steps.next();
  return step.value;
}

export async function finishStepsAsync(steps, yieldBackground = () => new Promise(setImmediate)) {
  let step = steps.next();
  while (!step.done) {
    await yieldBackground();
    step = steps.next();
  }
  return step.value;
}
