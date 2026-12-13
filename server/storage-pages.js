// R2 may split a class or activity across several pages.
async function* storageObjects(bucket, options) {
  let cursor;
  do {
    const page = await bucket.list({...options, cursor});
    yield* page.objects;
    cursor = page.truncated ? page.cursor : undefined;
  } while (cursor);
}
