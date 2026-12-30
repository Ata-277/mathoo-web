// Server kecil tanpa pustaka tambahan: hanya mengirim berkas di folder public.
const http = require("http"), fs = require("fs"), path = require("path"), zlib = require("zlib"), crypto = require("crypto");
const AKAR = path.join(__dirname, "public");
const JENIS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".wasm": "application/wasm", ".pck": "application/octet-stream", ".png": "image/png" };
// Berkas .br sudah dikompres lewat kompres.js. Berkas lain dikompres sekali saat server mulai.
const berkas = new Map(fs.readdirSync(AKAR).map((n) => {
  const mentah = fs.readFileSync(path.join(AKAR, n));
  const siap = n.endsWith(".br");
  const isi = siap ? zlib.brotliDecompressSync(mentah) : mentah;
  n = n.replace(/\.br$/, "");
  const br = siap ? mentah : zlib.brotliCompressSync(isi, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 5 } });
  return ["/" + n, { isi, br, gzip: zlib.gzipSync(isi), jenis: JENIS[path.extname(n)] || "application/octet-stream", etag: `"${crypto.createHash("sha1").update(isi).digest("hex")}"` }];
}));
http.createServer((req, res) => {
  const alamat = req.url.split("?")[0];
  const b = berkas.get(alamat === "/" ? "/index.html" : alamat);
  if (!b) return res.writeHead(404, { "Content-Type": "text/plain" }).end("Tidak ditemukan");
  // Alt-Svc: clear meminta browser memakai HTTP/2, karena HTTP/3 di hosting ini sering tersendat.
  const kepala = { "Content-Type": b.jenis, ETag: b.etag, "Cache-Control": "no-cache", Vary: "Accept-Encoding", "Alt-Svc": "clear" };
  if (req.headers["if-none-match"] === b.etag) return res.writeHead(304, kepala).end();
  const bisa = req.headers["accept-encoding"] || "";
  const cara = /\bbr\b/.test(bisa) ? "br" : /\bgzip\b/.test(bisa) ? "gzip" : "";
  if (cara) kepala["Content-Encoding"] = cara;
  const isi = cara ? b[cara] : b.isi;
  res.writeHead(200, { ...kepala, "Content-Length": isi.length }).end(req.method === "HEAD" ? undefined : isi);
}).listen(process.env.PORT || 3000, "0.0.0.0", () => console.log("Mathoo siap"));
