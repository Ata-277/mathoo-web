// Jalankan sekali setelah ekspor dari Godot: npm run kompres
// Mengubah index.wasm dan index.pck jadi .br (Brotli terkuat), supaya unduhan pemain lebih kecil.
const fs = require("fs"), path = require("path"), zlib = require("zlib"), P = zlib.constants;
for (const n of ["index.wasm", "index.pck"]) {
  const f = path.join(__dirname, "public", n);
  if (!fs.existsSync(f)) continue;
  const isi = fs.readFileSync(f);
  const br = zlib.brotliCompressSync(isi, { params: { [P.BROTLI_PARAM_QUALITY]: 11, [P.BROTLI_PARAM_LGWIN]: 24, [P.BROTLI_PARAM_SIZE_HINT]: isi.length } });
  fs.writeFileSync(f + ".br", br);
  fs.unlinkSync(f);
  console.log(n, (isi.length / 1e6).toFixed(1), "MB jadi", (br.length / 1e6).toFixed(1), "MB");
}
