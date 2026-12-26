export async function* galleryFrames(stream) {
  const fragments = [];
  let response;
  let offset = 0;
  for await (const chunk of stream) {
    let start = 0;
    while (start < chunk.length) {
      if (response) {
        const copied = chunk.copy(response.body, offset, start);
        start += copied;
        offset += copied;
        if (offset === response.body.length) {
          yield response;
          response = undefined;
        }
        continue;
      }
      const end = chunk.indexOf(10, start);
      if (end < 0) {
        fragments.push(chunk.subarray(start));
        break;
      }
      const tail = chunk.subarray(start, end);
      const line = fragments.length ? Buffer.concat([...fragments, tail]) : tail;
      fragments.length = 0;
      start = end + 1;
      const row = JSON.parse(line.toString());
      if (row?._bodyLength == null) {
        yield row;
        continue;
      }
      const { _bodyLength, ...metadata } = row;
      response = { ...metadata, body: Buffer.allocUnsafe(_bodyLength) };
      offset = 0;
      if (!_bodyLength) {
        yield response;
        response = undefined;
      }
    }
  }
}
