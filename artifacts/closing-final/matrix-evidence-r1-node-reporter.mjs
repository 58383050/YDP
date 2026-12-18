import { fileURLToPath } from 'node:url';

export default async function* report(source) {
  for await (const { type, data } of source) {
    if (!['test:pass','test:fail','test:summary','test:stderr','test:stdout','test:diagnostic'].includes(type)) continue;
    const details = data.details;
    const error = details?.error;
    const file = data.file?.startsWith('file:') ? fileURLToPath(data.file) : data.file;
    yield JSON.stringify({
      type, file, line: data.line, column: data.column, name: data.name, nesting: data.nesting,
      testType: details?.type, skip: data.skip, todo: data.todo, durationMs: details?.duration_ms,
      error: error && { message: error.message, cause: error.cause?.message, code: error.code, stack: error.stack },
      success: data.success, counts: data.counts, message: data.message,
    }) + '\n';
  }
}
