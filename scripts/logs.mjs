// Supabase-naplók lekérdezése (belépések, API-kérések) a Management API-n át. Csak olvas.
//   node scripts/logs.mjs logins [óra=24]        ← minden jelszavas belépési kísérlet: siker/hiba, böngésző, hely, kérés hossza
//   node scripts/logs.mjs "<ClickHouse SQL>" [óra=24]
// A `logs` tábla az egyetlen; forrás: source = 'auth_logs' | 'edge_logs' | 'postgres_logs' …, mezők: log_attributes['…'].
// `select *` és `count(*)` tiltott; kell `limit`; pár kérés után 429 jön (várj fél percet). A .env-ből olvas.
process.loadEnvFile(new URL("../.env", import.meta.url));
const { SUPABASE_ACCESS_TOKEN: token, SUPABASE_PROJECT_REF: ref } = process.env;
const [arg, hours = "24"] = process.argv.slice(2);
if (!token || !ref || !arg) { console.error('Használat: node scripts/logs.mjs logins | "<SQL>" [óra]'); process.exit(1); }

const a = (k) => `log_attributes['${k}']`;
const LOGINS = `select timestamp, ${a("response.status_code")} as status, ${a("request.headers.content_length")} as len,
  ${a("request.cf.city")} as city, ${a("request.cf.asOrganization")} as isp, ${a("request.headers.user_agent")} as ua
  from logs where source = 'edge_logs' and ${a("request.path")} = '/auth/v1/token' and ${a("request.method")} = 'POST'
  and ${a("request.search")} like '%password%' order by timestamp asc limit 500`;

const u = new URL(`https://api.supabase.com/v1/projects/${ref}/analytics/endpoints/logs`);
u.searchParams.set("sql", arg === "logins" ? LOGINS : arg);
u.searchParams.set("iso_timestamp_start", new Date(Date.now() - hours * 3600e3).toISOString());
u.searchParams.set("iso_timestamp_end", new Date().toISOString());
const res = await fetch(u, { headers: { Authorization: `Bearer ${token}` } });
const out = await res.json();
if (!res.ok || out.error) { console.error(res.status, JSON.stringify(out)); process.exit(1); }
if (arg !== "logins") console.log(JSON.stringify(out.result, null, 1));
// len = a kérés törzsének hossza bájtban = 65 + felhasználónév + jelszó hossza (lásd AGENTS.md 8. pont).
else for (const r of out.result) console.log(r.timestamp.slice(0, 19) + "Z", r.status === "200" ? "OK  " : "HIBA", `len=${r.len}`, r.city, "|", r.isp, "|", r.ua);
