// Server kecil tanpa pustaka tambahan: hanya mengirim berkas di folder public.
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib");
const AKAR = path.join(__dirname, "public");
const JENIS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".wasm": "application/wasm", ".pck": "application/octet-stream", ".png": "image/png" };
// Dikompres sekali saat mulai supaya unduhan pemain dan kuota lebih hemat.
const berkas = new Map(fs.readdirSync(AKAR).map((n) => {
  const mentah = fs.readFileSync(path.join(AKAR, n));
  const isi = n.endsWith(".gz") ? zlib.gunzipSync(mentah) : mentah; // index.wasm disimpan .gz karena batas unggah GitHub 25 MB
  n = n.replace(/\.gz$/, "");
  return ["/" + n, { isi, gzip: zlib.gzipSync(isi), jenis: JENIS[path.extname(n)] || "application/octet-stream", etag: `"${require("crypto").createHash("sha1").update(isi).digest("hex")}"` }];
}));
http.createServer((req, res) => {
  const alamat = req.url.split("?")[0];
  const b = berkas.get(alamat === "/" ? "/index.html" : alamat);
  if (!b) return res.writeHead(404, { "Content-Type": "text/plain" }).end("Tidak ditemukan");
  const kepala = { "Content-Type": b.jenis, ETag: b.etag, "Cache-Control": "no-cache", Vary: "Accept-Encoding" };
  if (req.headers["if-none-match"] === b.etag) return res.writeHead(304, kepala).end();
  const pakaiGzip = /\bgzip\b/.test(req.headers["accept-encoding"] || "");
  if (pakaiGzip) kepala["Content-Encoding"] = "gzip";
  const isi = pakaiGzip ? b.gzip : b.isi;
  res.writeHead(200, { ...kepala, "Content-Length": isi.length }).end(req.method === "HEAD" ? undefined : isi);
}).listen(process.env.PORT || 3000, "0.0.0.0", () => console.log("Mathoo siap"));
