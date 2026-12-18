import { frame, loadFilm } from "../tests/film-harness.ts";

const { scenes, model, timeline } = loadFilm();
const plain = (s: string) => s.replace(/<[^>]+>/g, "").replace(/&#39;/g, "'").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();

for (const scene of scenes) {
  timeline.beats
    .filter((x) => x.sc === scene)
    .forEach((x, i) => {
      for (const h of model.ORDER) {
        const c = frame(h), at = `${scene.id}.${i} ${h}`;
        if (x.b.cap) console.log(`${at} cap: ${plain(x.b.cap(c))}`);
        if (x.b.note) console.log(`${at} note: ${plain(x.b.note(c))}`);
        for (const s of x.b.src ? x.b.src(c) : []) console.log(`${at} src: ${plain(s.title)}`);
      }
    });
}
