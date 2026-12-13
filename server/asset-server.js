async function readBinaryAsset(path, file, env) {
  if(file.inline)return Uint8Array.from(atob(file.inline),char=>char.charCodeAt(0));
  if (env.LOCAL_ASSETS) return env.LOCAL_ASSETS(path);
  const key = 'assets/sha256/' + file.hash;
  try {
    const saved = await env.BUCKET.get(key);
    if (saved) return saved.body;
  } catch {
    // The immutable origin can still serve this read while R2 is unavailable.
  }

  const source = file.source.split('/').map(encodeURIComponent).join('/');
  const origins = [
    'https://raw.githubusercontent.com/momenarman-max/EduVerse-AI/' + assetRevision + '/',
    'https://cdn.jsdelivr.net/gh/momenarman-max/EduVerse-AI@' + assetRevision + '/'
  ];
  for (const origin of origins) {
    try {
      const response = await fetch(origin + source, {signal: AbortSignal.timeout(9000)});
      if (!response.ok) continue;
      const bytes = await response.arrayBuffer();
      if (bytes.byteLength !== file.size) continue;
      const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
      const hash = Array.from(digest, n => n.toString(16).padStart(2, '0')).join('');
      if (hash !== file.hash) continue;
      // Concurrent fills of this content-addressed key have identical bytes.
      try { await env.BUCKET.put(key, bytes, {onlyIf:{etagDoesNotMatch:'*'}}); }
      catch { /* A later request can retry the cache fill. */ }
      return bytes;
    } catch {
      // Try the other distribution endpoint on a temporary origin failure.
    }
  }
  return null;
}
