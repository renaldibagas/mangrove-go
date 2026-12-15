import { readFileSync, writeFileSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { build as bundle } from 'vite';
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile() && !["sw.js", "_routes.json", "_headers", "staff.css", "staff-qr.js"].includes(f.name))
  .map((f) => `${f.parentPath}/${f.name}`.replaceAll("\\", "/").slice(4));
const guide = files.filter((file) => !/\.(mp3|dat)$/.test(file));
// A station downloads as a pair. The first two uint32s give each MP3 length.
const audio = Array.from({ length: 24 }, (_, i) => {
  const tracks = ["id", "en"].map((lang) =>
    readFileSync(`dist/${lang}${i}.mp3`),
  );
  const header = Buffer.alloc(8);
  tracks.forEach((track, j) => {
    if (!track.length) throw Error(`Empty story ${i}`);
    header.writeUInt32LE(track.length, j * 4);
  });
  const path = `/stories-${i}.dat`;
  writeFileSync("dist" + path, Buffer.concat([header, ...tracks]));
  return path;
});
const html = readFileSync('dist/index.html', 'utf8').replace(/<meta name="mgo-build" content="[a-f0-9]+">/, '');
function revision(paths) {
  const hash = createHash("sha256");
  for (const file of paths)
    hash.update(file).update(file === '/index.html' ? html : readFileSync("dist" + file));
  return hash.digest("hex").slice(0, 16);
}
const build = revision([...guide, ...audio]);
writeFileSync('dist/index.html', html.replace('</head>', `<meta name="mgo-build" content="${build}"></head>`));
writeFileSync(
  "dist/sw.js",
  `const build='${build}', version='mgo-'+build, files=${JSON.stringify(guide)}, audioVersion='mgo-audio-${revision(audio)}', audio=${JSON.stringify(audio)};\n` +
    readFileSync("worker.js", "utf8"),
);
await bundle({ publicDir:false, define:{'process.env.NODE_ENV':'"production"'}, build:{
  emptyOutDir:false, lib:{entry:'staff-qr.jsx',formats:['es'],fileName:()=> 'staff-qr.js'},
}});
