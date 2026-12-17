import {randomUUID} from 'node:crypto';
import postgres from 'postgres';

// Same object interface as SQLite and R2, shared by all Vercel instances.
export function postgresBucket(url) {
  const sql = postgres(url, {prepare: false, max: 3, connect_timeout: 5, idle_timeout: 10, onnotice: () => {}});
  let ready;
  function init() {
    return ready ??= sql`CREATE TABLE IF NOT EXISTS maydan_objects (
      key text COLLATE "C" PRIMARY KEY, etag text NOT NULL, metadata jsonb NOT NULL, body bytea NOT NULL
    )`.catch(error => { ready = undefined; throw error; });
  }
  function meta({key, etag, metadata}) {
    return {key, etag, version: etag, customMetadata: metadata};
  }
  return {
    async get(key) {
      await init();
      const [row] = await sql`SELECT * FROM maydan_objects WHERE key = ${key}`;
      if (!row) return null;
      const {body} = row;
      return {...meta(row), body, text: async () => body.toString(), json: async () => JSON.parse(body.toString()),
        arrayBuffer: async () => Uint8Array.from(body).buffer};
    },
    async put(key, value, {onlyIf = {}, customMetadata = {}} = {}) {
      await init();
      const body = typeof value === 'string' ? Buffer.from(value) : Buffer.from(await new Response(value).arrayBuffer());
      const etag = randomUUID(), metadata = sql.json(customMetadata);
      // Conditional writes must be atomic even if two requests run on different hosts.
      const insert = sql`INSERT INTO maydan_objects (key, etag, metadata, body) VALUES (${key}, ${etag}, ${metadata}, ${body})`;
      const result = onlyIf.etagMatches !== undefined
        ? await sql`UPDATE maydan_objects SET etag = ${etag}, metadata = ${metadata}, body = ${body}
                    WHERE key = ${key} AND etag = ${onlyIf.etagMatches}`
        : onlyIf.etagDoesNotMatch === '*'
          ? await sql`${insert} ON CONFLICT (key) DO NOTHING`
          : await sql`${insert} ON CONFLICT (key) DO UPDATE
                      SET etag = excluded.etag, metadata = excluded.metadata, body = excluded.body`;
      return result.count ? meta({key, etag, metadata: customMetadata}) : null;
    },
    async list({prefix = '', cursor = '', limit = 1000} = {}) {
      await init();
      const rows = await sql`SELECT key, etag, metadata FROM maydan_objects
        WHERE key > ${cursor} AND starts_with(key, ${prefix}) ORDER BY key LIMIT ${limit + 1}`;
      const objects = rows.slice(0, limit).map(meta);
      return {objects, truncated: rows.length > limit, cursor: objects.at(-1)?.key};
    },
    async delete(key) {
      await init();
      await sql`DELETE FROM maydan_objects WHERE key = ${key}`;
    },
    close() { return sql.end(); }
  };
}
