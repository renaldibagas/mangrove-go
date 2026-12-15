import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ScanLine,
  Play,
  Pause,
  BookOpen,
  MapPin,
  ArrowRight,
  X,
  ChevronRight,
  Check,
  CloudCheck,
  CloudOff,
  Download,
  RefreshCw,
  Search,
  Headphones,
  ArrowLeft,
  SkipBack,
  SkipForward,
  Camera,
  Lock,
  Globe,
  Volume2,
  ImagePlus,
  Leaf,
  Award,
  House,
  Trophy,
} from "lucide-react";
import QrScanner from "qr-scanner";
import "@fontsource-variable/nunito/index.css";
import "@fontsource/fredoka/latin-600.css";
import "@fontsource/fredoka/latin-700.css";
import "./style.css";
import Scene from "./Scene";
import Anatomy, { parts } from "./Anatomy";
import { profiles } from './profiles';
import field from './field.json';
import { Challenges, ChallengeBadges, quests } from './Challenges';
import raw from "./plants.txt?raw";
import credits from "./credits.json";
import { stationCode, decodeStation, initVisit, readVisit, sync, claim } from "./visit";
const plants = raw
  .trim()
  .split(/\r?\n/)
  .map((line, i) => {
    const [name, sci, id, en] = line.split("|");
    const photos = [];
    if(field[i]) photos.push([`/field${i}.webp`,...field[i]]);
    if(credits[i]) photos.push([`/p${i}.webp`,...credits[i]]);
    return { i, name, sci, id, en, photos,alias:i===2?'Avicennia rumphiana':'', ...profiles[name] };
  });
const art = (name, cls = "") => (
  <img className={cls} alt="" src={`/${name}.webp`} />
);
const badge = (i) =>
  art(["bud", "leaf", "flower", "root", "fish", "compass"][i % 6]);
const entry = new URLSearchParams(location.search);
const station = decodeStation(entry.get("station") || "", location.origin);
const build = document.querySelector('meta[name="mgo-build"]')?.content;
function useOfflinePack() {
  const [pack, setPack] = useState({ done: 0 });
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const sw = navigator.serviceWorker;
    if (!sw || !("caches" in window)) {
      setPack({ unsupported: true });
      return;
    }
    let live = true;
    const failed = () => {
      if (live)
        setPack((previous) => ({ ...previous, error: true, ready: false }));
    };
    let checkedWorker;
    async function progress({ data, source }) {
      if (data?.type !== "offline-pack") return;
      if (!build || data.build !== build) {
        // A hard refresh can load new HTML while the previous worker is still active.
        if (!data.ready || checkedWorker === source) return;
        const registration = await sw.getRegistration();
        if (!live || source !== registration?.active) return;
        checkedWorker = source;
        if (registration.installing || registration.waiting) return;
        try {
          await registration.update();
        } catch {
          failed();
          return;
        }
        if (live && source === registration.active && !registration.installing && !registration.waiting)
          setPack({ done: 0, reload: true });
        return;
      }
      if (data.ready && sw.controller && source !== sw.controller) return;
      if (data.error) failed();
      else setPack(data);
    }
    function prepare() {
      checkedWorker = undefined;
      if (sw.controller) sw.controller.postMessage("prepare");
      else
        sw.register("/sw.js")
          .then((registration) => {
            if (live && registration.active && !sw.controller)
              registration.active.postMessage("prepare");
          })
          .catch(failed);
    }
    function changed() {
      setPack({done: 0});
      prepare();
    }
    sw.addEventListener("message", progress);
    sw.addEventListener("controllerchange", changed);
    window.addEventListener("online", prepare);
    setPack((previous) => ({ ...previous, error: false }));
    prepare();
    return () => {
      live = false;
      sw.removeEventListener("message", progress);
      sw.removeEventListener("controllerchange", changed);
      window.removeEventListener("online", prepare);
    };
  }, [attempt]);
  useEffect(() => {
    if (!pack.error || !navigator.onLine) return;
    const timer = setTimeout(() => retry((n) => n + 1), 20000);
    return () => clearTimeout(timer);
  }, [pack.error]);
  return {
    ...pack,
    percent: pack.total ? Math.floor((100 * pack.done) / pack.total) : 0,
    retry: () => retry((n) => n + 1),
  };
}
function Scanner({ t, accept }) {
  const video = useRef(null),
    [error, fail] = useState(""),
    [active, start] = useState(false);
  const invalid = t(
    "Kode tidak dikenal. Coba MG04.",
    "Unknown code. Try MG04.",
  );
  function check(value) {
    const i = decodeStation(value, location.origin);
    if (i < 0) fail(invalid);
    else accept(i);
  }
  useEffect(() => {
    if (!active) return;
    const scanner = new QrScanner(video.current, (r) => check(r.data), {
      preferredCamera: "environment",
      returnDetailedScanResult: true,
    });
    scanner.start().catch(() => {
      fail(
        t(
          "Kamera tidak tersedia. Izinkan kamera atau ketik kode.",
          "Camera unavailable. Allow camera access or enter the code.",
        ),
      );
      start(false);
    });
    return () => scanner.destroy();
  }, [active]);
  return (
    <>
      <h2>{t("Pindai kode QR", "Scan a QR code")}</h2>
      <p>
        {t(
          "Temukan kode di pos tanaman untuk mendengar cerita dan mendapatkan lencana.",
          "Find a plant station code to hear a story and earn a badge.",
        )}
      </p>
      {active ? (
        <video muted playsInline ref={video} />
      ) : (
        <button
          className="primary"
          onClick={() => {
            fail("");
            start(true);
          }}
        >
          <Camera />
          {t("Buka kamera", "Open camera")}
        </button>
      )}
      <button
        className="link"
        onClick={() => document.getElementById("upload").click()}
      >
        <ImagePlus />
        {t("Pilih gambar QR", "Choose QR image")}
      </button>
      <input
        hidden
        id="upload"
        type="file"
        accept="image/*"
        onChange={async (e) => {
          const f = e.target.files[0];
          if (!f) return;
          try {
            check(
              (await QrScanner.scanImage(f, { returnDetailedScanResult: true }))
                .data,
            );
          } catch {
            fail(invalid);
          }
          e.target.value = "";
        }}
      />
      <form
        onSubmit={(e) => {
          e.preventDefault();
          check(e.target.code.value);
        }}
      >
        <label htmlFor="code">
          {t("Atau ketik kode pos", "Or enter a station code")}
        </label>
        <div className="row">
          <input
            id="code"
            name="code"
            placeholder="MG04"
            autoCapitalize="characters"
            required
          />
          <button className="primary">{t("Buka", "Open")}</button>
        </div>
      </form>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
function Listen({ p, t, lang, ready, autoPlay=false, onEnded, children }) {
  const file = `/stories-${p.i}.dat`,
    [src, set] = useState(""),
    [error, fail] = useState(false);
  useEffect(() => {
    let url,
      live = true;
    if (src) return;
    (async () => {
      try {
        const res = await fetch(file);
        if (res.status !== 200) throw Error(file);
        const bytes = await res.arrayBuffer();
        const header = new DataView(bytes);
        const split = 8 + header.getUint32(0, true);
        if (split + header.getUint32(4, true) !== bytes.byteLength)
          throw Error(file);
        const track =
          lang === "id" ? bytes.slice(8, split) : bytes.slice(split);
        if (live) {
          url = URL.createObjectURL(new Blob([track], { type: "audio/mpeg" }));
          fail(false);
          set(url);
        }
      } catch {
        if (live) fail(true);
      }
    })();
    return () => {
      live = false;
    };
  }, [file, lang, ready, src]);
  useEffect(
    () => () => {
      if (src) URL.revokeObjectURL(src);
    },
    [src],
  );
  return (
    <article className="narration">
      <h3>
        <Volume2 /> {t("Dengarkan cerita", "Listen to the story")}
      </h3>
      {src && (
        <audio
          aria-label={p.name}
          controls
          autoPlay={autoPlay}
          onEnded={onEnded}
          preload="metadata"
          src={src}
          onError={() => fail(true)}
        />
      )}
      {error && (
        <p>
          {t(
            "Audio belum tersedia. Sambungkan internet atau baca ceritanya.",
            "Audio unavailable. Reconnect or read the story below.",
          )}
        </p>
      )}
      {children}
      <p>{p[lang]}</p>
    </article>
  );
}
function Radio({t,lang,ready}) {
  const [track,select]=useState(()=>plants[Number(localStorage.lastStory)]?.i ?? 0);
  const [started,start]=useState(false);
  const p=plants[track];
  function change(i){
    const next=(i+plants.length)%plants.length;
    localStorage.lastStory=next;
    select(next);
    start(true);
  }
  return <div className="radio">
    <h2>{t('Cerita audio','Audio stories')}</h2>
    <div className="album" key={`cover-${track}`}>
      <img src={p.photos[0][0]} alt={p.name}/>
      <div><small><Headphones size={16}/> {track+1} / {plants.length}</small><h3>{p.name}</h3>
      <div className="equalizer" aria-hidden="true">{Array.from({length:16},(_,i)=><i key={i} style={{animationDelay:`-${i*.19}s`,height:`${30+i*31%71}%`}}/>)}</div></div>
    </div>
    <Listen key={track} {...{p,t,lang,ready}} autoPlay={started} onEnded={()=>{if(track<plants.length-1)change(track+1)}}>
      <div className="transport"><button onClick={()=>change(track-1)}><SkipBack size={18}/>{t('Sebelumnya','Previous')}</button><button onClick={()=>change(track+1)}>{t('Berikutnya','Next')}<SkipForward size={18}/></button></div>
    </Listen>
    <label className="track-select">{t('Pilih cerita','Choose a story')}<select value={track} onChange={e=>change(Number(e.target.value))}>{plants.map(a=><option key={a.i} value={a.i}>{a.i+1}. {a.name}</option>)}</select></label>
    <PhotoCredit item={p.photos[0]} t={t}/>
  </div>
}
function PhotoCredit({item,t}){
  const [,id,author,license]=item;
  return <small className="credit"><a href={`https://www.inaturalist.org/photos/${id}`} target="_blank" rel="noreferrer">iNaturalist · {author}</a><a target="_blank" rel="noreferrer" href={license==='cc0'?'https://creativecommons.org/publicdomain/zero/1.0/':`https://creativecommons.org/licenses/${license.slice(3)}/4.0/`}>{t('Lisensi','License')}</a></small>
}
function Profile({p,t,lang,ready,open,scanned,notes}){
  const [view,setView]=useState(0);
  const audio=<Listen {...{p,t,lang,ready}}/>;
  const labels=parts(p,t);
  const note=notes[p.i]?.[lang];
  return <div className="profile">
    {scanned&&audio}
    <figure><img className="photo" src={p.photos[view][0]} alt={p.name+' · '+p.sci}/>
      {p.photos.length>1&&<div className="views">{[t('Tanaman','Plant'),t('Detail','Detail')].map((v,i)=><button key={v} onClick={()=>setView(i)} aria-pressed={view===i}>{v}</button>)}</div>}
    </figure>
    <button className="primary study" onClick={()=>open('anatomy')}><img src="/loupe.webp" alt=""/>{t(`Pelajari anatomi ${p.name}`,`Explore ${p.name} anatomy`)}<ArrowRight size={19}/></button>
    <PhotoCredit item={p.photos[view]} t={t}/>
    {note&&<article className="field-note"><h3>{t('Catatan petugas','Park notes')}</h3><p>{note}</p></article>}
    <h3><Leaf/>{t('Karakteristik tanaman','Plant characteristics')}</h3>
    <dl>{[[t('Nama lokal','Local name'),p.name],[t('Nama ilmiah','Scientific name'),<i>{p.sci}</i>],...(p.alias?[[t('Nama lain','Also known as'),<i>{p.alias}</i>]]:[]),[t('Famili','Family'),p.family],...labels].map(([title,value])=><div key={title}><dt>{title}</dt><dd>{value}</dd></div>)}</dl>
    <article><h3><MapPin/>{t('Habitat','Habitat')}</h3><p>{t(...p.habitat)}</p></article>
    <article className="role"><h3><Leaf/>{t('Peran di habitat','Role in the habitat')}</h3><p>{t(...p.role)}</p></article>
    {!scanned&&audio}
  </div>
}
function Offline({ t, pack, packLabel, status, refresh }) {
  return (
    <>
      <h2>{packLabel}</h2>
      {!pack.unsupported && !pack.reload && (
        <progress aria-label={packLabel} max="100" value={pack.percent} />
      )}
      <p>
        {pack.reload ? t('Muat ulang untuk membuka panduan terbaru. Lencanamu tetap tersimpan.', 'Reload to open the updated guide. Your badges are saved.') : pack.unsupported
          ? t(
              "Gunakan peramban yang mendukung penyimpanan offline dan buka situs melalui HTTPS.",
              "Use a browser with offline storage and open this site over HTTPS.",
            )
          : pack.ready
            ? t(
                "Panduan 24 tanaman, foto, pemindai QR, dan 48 cerita audio dalam dua bahasa sudah tersimpan di perangkat ini.",
                "The guide to 24 plants, photos, QR scanner and 48 audio stories in both languages are saved on this device.",
              )
            : pack.error
              ? t(
                  "Periksa koneksi dan ruang penyimpanan. Unduhan akan dilanjutkan saat kamu terhubung kembali.",
                  "Check your connection and available storage. Your download will resume when you reconnect.",
                )
              : t(
                  "Tetap buka halaman ini hingga panduan, pemindai QR, foto, dan 48 cerita audio selesai diunduh (sekitar 7 MB).",
                  "Keep this page open while the guide, QR scanner, photos and 48 audio stories download (about 7 MB).",
                )}
      </p>
      {pack.reload && <button className="primary" onClick={()=>location.reload()}><RefreshCw/>{t('Muat ulang','Reload')}</button>}
      {pack.error && (
        <button className="primary" onClick={pack.retry}>
          <Download />
          {t("Lanjutkan unduhan", "Resume download")}
        </button>
      )}
      <h3>{t("Lencana saya", "My badges")}</h3>
      <p>
        {t(
          "Lencana tersimpan di perangkat ini dan disinkronkan saat ada koneksi.",
          "Badges save on this device and sync when you’re online.",
        )}
      </p>
      <button className="link" onClick={refresh}>
        <RefreshCw size={18} />
        {status} · {t("Coba sinkronkan", "Sync now")}
      </button>
    </>
  );
}
function App({first, initialVisit}) {
  const [motion, setMotion] = useState(
    () =>
      localStorage.motion ??
      (matchMedia("(prefers-reduced-motion: reduce)").matches ? "off" : "on"),
  );
  const playing = motion === "on";
  const [topic,setTopic]=useState(null);
  const [notes,setNotes]=useState(()=>JSON.parse(localStorage.fieldNotes||'{}'));
  useEffect(()=>{
    async function load(){
      try{
        const res=await fetch('/api/notes');
        if(!res.ok)return;
        const data=await res.json();
        localStorage.fieldNotes=JSON.stringify(data);
        setNotes(data);
      }catch{} // Retain the last published notes offline.
    }
    load();window.addEventListener('online',load);
    return ()=>window.removeEventListener('online',load);
  },[]);
  const [lang, language] = useState(localStorage.lang || "id"),
    [page, open] = useState(
      station >= 0 ? "plant" : entry.has("station") ? "scan" : "",
    ),
    [index, select] = useState(Math.max(station, 0)),
    [reward, celebrate] = useState(
      first ? "new" : station >= 0 ? "repeat" : "",
    ),
    [back, from] = useState(""),
    [query, search] = useState(""),
    [filter, group] = useState(0),
    [visit, update] = useState(initialVisit),
    [online, connect] = useState(navigator.onLine),
    [reset, confirm] = useState(false);
  const t = (id, en) => (lang === "id" ? id : en);
  const pack = useOfflinePack();
  const packLabel = pack.reload ? t('Pembaruan tersedia','Update available') : pack.unsupported
    ? t("Akses offline tidak tersedia", "Offline mode unavailable")
    : pack.ready
      ? t("Siap offline", "Ready offline")
      : (pack.error
          ? t("Unduhan terhenti", "Download paused")
          : t("Mengunduh data offline", "Downloading offline data")) +
        ` · ${pack.percent}%`;
  const dialog = useRef(),
    panel = useRef();
  const p = plants[index],
    count = visit.stations.length;
  const status = !online
    ? "Offline"
    : visit.pending
      ? t("Menunggu sinkronisasi", "Sync pending")
      : t("Tersinkron", "Synced");
  async function refresh(restore = false) {
    if (!navigator.onLine) return connect(false);
    try {
      await sync(restore === true);
      connect(navigator.onLine);
    } catch {
      connect(false);
    }
    update(await readVisit());
  }
  useEffect(() => {
    const restore = () => refresh(true);
    restore();
    const off = () => connect(false),
      change = async ({key}) => {
        if (key === 'visit' || key === 'badgeChange') update(await readVisit());
      };
    window.addEventListener("storage", change);
    window.addEventListener("online", restore);
    window.addEventListener("offline", off);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("online", restore);
      window.removeEventListener("offline", off);
      window.removeEventListener("storage", change);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  useEffect(() => {
    if (!visit.pending && online) return;
    const timer = setInterval(() => refresh(!online), 20000);
    return () => clearInterval(timer);
  }, [visit.pending, online]);
  useEffect(() => {
    document.documentElement.lang = lang;
    localStorage.lang = lang;
  }, [lang]);
  useEffect(() => {
    if (!dialog.current) return;
    if (page) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0;
      panel.current.focus();
    } else dialog.current.close();
    confirm(false);
    if(page!=='challenges')setTopic(null);
  }, [page]);
  async function earn(i,kind) {
    const won = await claim(i, kind);
    update(await readVisit());
    refresh();
    return won;
  }
  const scanning = useRef(false);
  async function showPlant(i, scan = false) {
    if (scanning.current) return;
    scanning.current = scan;
    let result = '';
    try {
      if (scan) result = await earn(i) ? 'new' : 'repeat';
    } finally {
      scanning.current = false;
    }
    from(scan ? "" : page);
    select(i);
    celebrate(result);
    open("plant");
  }
  const toggle = (
    <button
      className="lang"
      aria-label={t("Switch to English", "Ganti ke bahasa Indonesia")}
      onClick={() => language(t("en", "id"))}
    >
      <Globe size={17} />
      {lang.toUpperCase()} <span>{t("EN", "ID")}</span>
    </button>
  );
  const nav = [
    ["", House, t("Beranda", "Home")],
    ["guide", BookOpen, t("Ensiklopedia", "Encyclopedia")],
    ["challenges", Trophy, t("Tantangan", "Challenges")],
    ["badges", Award, t("Lencana", "Badges")],
  ];
  const title = t("Pindai QR", "Scan QR"),
    guide = nav[1][2],
    collection = t("Lencana saya", "My badges");
  const cards = [
    ["guide", "book", guide, t("Kenali 24 tanaman", "Meet 24 plants")],
    [
      "challenges",
      "compass",
      nav[2][2],
      t("Ikuti kuis Biji", "Try Biji’s quizzes"),
    ],
    [
      "listen",
      "listen",
      t("Cerita audio", "Audio stories"),
      t("Dengarkan kisah alam", "Hear nature’s stories"),
    ],
    [
      "badges",
      "star",
      collection,
      `${count+visit.challenges.length}/${plants.length+quests.length} ` + t("terkumpul", "collected"),
    ],
  ];
  const filtered = plants.filter(
    (a) =>
      (filter === 0 || (filter === 1) === a.i < 17) &&
      `${a.name} ${a.sci} ${a.alias} ${a.family} ${stationCode(a.i)}`
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div data-motion={motion}>
      <header>
        <div className="wrap top">
          <a className="logo" href="/">
            {art("leaf")}
            <span>
              Mangrove <em>Go</em>
            </span>
          </a>
          <nav>
            {nav.map(([key, Icon, text]) => (
              <button
                className={!key ? "active" : ""}
                key={text}
                onClick={() =>
                  key
                    ? open(key)
                    : window.scrollTo({
                        top: 0,
                        behavior: playing ? "smooth" : "instant",
                      })
                }
              >
                <Icon size={19} />
                {text}
              </button>
            ))}
          </nav>
          <div className="tools">
            {toggle}
            <button
              className="network"
              onClick={() => open("offline")}
              aria-label={`${packLabel} · ${status}`}
            >
              {pack.ready ? (
                online ? (
                  <CloudCheck size={22} />
                ) : (
                  <CloudOff size={22} />
                )
              ) : (
                <Download size={21} />
              )}
              <span>
                {pack.ready
                  ? packLabel
                  : pack.error || pack.unsupported || pack.reload
                    ? "!"
                    : `${pack.percent}%`}
              </span>
            </button>
          </div>
        </div>
      </header>
      {!pack.ready && (
        <button className="saving" onClick={() => open("offline")}>
          <Download size={17} />
          {packLabel}
          <ChevronRight size={16} />
          <i style={{ width: pack.percent + "%" }} />
        </button>
      )}
      <main>
        <section className="hero">
          <Scene
            label={t("Kenalan dengan Biji", "Meet Biji")}
            onTap={() => open("meet")}
          />
          <button
            className="motion"
            onClick={() => {
              const next = playing ? "off" : "on";
              setMotion(next);
              localStorage.motion = next;
            }}
          >
            {playing ? (
              <Pause size={16} fill="currentColor" />
            ) : (
              <Play size={16} fill="currentColor" />
            )}
            {playing
              ? t("Jeda animasi", "Pause animation")
              : t("Putar animasi", "Play animation")}
          </button>
          <div className="wrap copy">
            <div className="place">
              <MapPin size={17} /> Wonorejo, Surabaya
            </div>
            <h1>
              {t("Jelajahi Hutan", "Explore the")}
              <br />
              <strong>{t("Mangrove!", "Mangroves!")}</strong>
            </h1>
            <p>
              {t(
                "Temani Biji mengenal tanaman, mendengarkan cerita, dan mengumpulkan lencana!",
                "Join Biji to discover plants, listen to stories and collect badges along the way!",
              )}
            </p>
            <div className="actions">
              <button className="primary" onClick={() => open("scan")}>
                <ScanLine />
                {title}
              </button>
              <button className="secondary" onClick={() => open("guide")}>
                <BookOpen />
                {t("Lihat tanaman", "Explore plants")}
              </button>
            </div>
          </div>
        </section>
        <section className="wrap adventures">
          <h2>
            <Leaf />
            {t("Pilih petualanganmu", "Pick your adventure")}
          </h2>
          <div className="grid">
            {cards.map(([key, img, title, sub]) => (
              <button
                key={key}
                className={"card " + key}
                onClick={() => open(key)}
              >
                {art(img)}
                <div>
                  <h3>{title}</h3>
                  <span>{sub}</span>
                </div>
                <ChevronRight size={20} />
              </button>
            ))}
          </div>
          <button className="download" onClick={() => open("offline")}>
            {pack.ready ? <Check size={17} /> : <Download size={17} />}
            {packLabel}
            <span>·</span>
            {status}
            <ChevronRight size={16} />
          </button>
        </section>
      </main>
      <dialog
        ref={dialog}
        onCancel={() => open("")}
        onClick={(e) => {
          if (e.target === e.currentTarget) open("");
        }}
      >
        <div key={page} className="panel" tabIndex={-1} ref={panel}>
          <div className="bar">
            {page === 'anatomy' || (page === "plant" && back) ? (
              <button
                aria-label={t("Kembali", "Back")}
                onClick={() => open(page==='anatomy'?'plant':back)}
              >
                <ArrowLeft />
              </button>
            ) : (
              <span className="mini">{art("leaf")} Mangrove Go</span>
            )}
            <button aria-label={t("Tutup", "Close")} onClick={() => open("")}>
              <X />
            </button>
          </div>
          {page === "offline" && (
            <Offline {...{ t, pack, packLabel, status }} refresh={()=>refresh(true)} />
          )}
          {page === "meet" && (
            <div className="meet">
              {art("seed")}
              <h2>{t("Halo, aku Biji!", "Hi, I’m Biji!")}</h2>
              <p>
                {t(
                  "Aku penjaga kecil hutan Wonorejo. Tetaplah di jalur kayu, amati tanaman tanpa memetiknya, dan cari kode QR di tiap pos.",
                  "I’m the little guardian of Wonorejo. Stay on the boardwalk, look without picking, and find QR codes at each station.",
                )}
              </p>
              <button className="primary" onClick={() => open("scan")}>
                <ScanLine />
                {title}
              </button>
            </div>
          )}
          {page === "scan" && (
            <Scanner t={t} accept={(i) => showPlant(i, true)} />
          )}
          {page === "anatomy" && <Anatomy t={t} p={p} />}
          {page === 'listen' && <Radio t={t} lang={lang} ready={pack.ready}/>}
          {page === 'challenges' && <Challenges initial={topic} key={visit.id} t={t} earned={visit.challenges} onWin={i=>earn(i,'challenge')} showBadges={()=>open('badges')}/>}
          {page === "guide" && (
            <>
              <h2>{guide}</h2>
              <p>
                {t(
                  "Koleksi uji coba Wonorejo · 24 tanaman",
                  "Wonorejo pilot collection · 24 plants",
                )}
              </p>
              <label className="search">
                <Search />
                <input
                  type="search"
                  placeholder={t(
                    "Cari nama tanaman atau kode",
                    "Search plant names or codes",
                  )}
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
              <div className="chips">
                {[
                  t("Semua", "All"),
                  t("Sejati", "True mangroves"),
                  t("Asosiasi", "Associates"),
                ].map((text, i) => (
                  <button
                    key={text}
                    aria-pressed={filter === i}
                    onClick={() => group(i)}
                  >
                    {text}
                  </button>
                ))}
              </div>
              {!filtered.length && (
                <p>
                  {t(
                    "Tidak ada hasil. Coba nama lain.",
                    "No matches. Try another name.",
                  )}
                </p>
              )}
              {filtered.map((a) => (
                <button
                  className="item"
                  key={a.i}
                  onClick={() => showPlant(a.i)}
                >
                  <img src={a.photos[0][0]} alt=""/>
                  <div>
                    <b>{a.name}</b>
                    <i>{a.sci}</i>
                  </div>
                  {visit.stations.includes(a.i) && <Check size={16} />}{" "}
                  <ChevronRight />
                </button>
              ))}
            </>
          )}
          {page === "plant" && (
            <>
              {reward && (
                <div className={reward === "new" ? "won celebrate" : "won"}>
                  {badge(index)}
                  {reward === "new"
                    ? t("Lencana baru! +10 poin", "New badge! +10 points")
                    : t("Lencana sudah terkumpul", "Already collected")}
                  <button onClick={() => open("badges")}>
                    {count}/24 <ChevronRight />
                  </button>
                </div>
              )}
              <small>
                {stationCode(index)} ·{" "}
                {index < 17
                  ? t("Mangrove sejati", "True mangrove")
                  : t("Tumbuhan asosiasi", "Mangrove associate")}
              </small>
              <h2>{p.name}</h2>
              <i>{p.sci}</i>
              <Profile {...{p,t,lang,open,notes}} scanned={!!reward} ready={pack.ready}/>
            </>
          )}
          {page === "badges" && (
            <>
              <h2>{collection}</h2>
              <ChallengeBadges t={t} earned={visit.challenges} start={i=>{setTopic(i);open('challenges')}}/>
              <h3>{t('Lencana tanaman','Plant badges')}</h3>
              <p>
                {count}/24 {t("lencana", "badges")} · {count * 10}{" "}
                {t("poin", "points")} · {status}
              </p>
              <progress aria-label={collection} max="24" value={count} />
              <p>
                {t(
                  "Pindai setiap pos sekali per kunjungan. Kamu bisa mendengarkan ceritanya lagi kapan saja.",
                  "Scan each station once per visit. Replay stories as often as you like.",
                )}
              </p>
              <button className="primary" onClick={() => open("scan")}>
                <ScanLine />
                {title}
              </button>
              <div className="badges">
                {plants.map((a) => (
                  <button key={a.i} onClick={() => showPlant(a.i)}>
                    {visit.stations.includes(a.i) ? badge(a.i) : <Lock />}
                    {a.name}
                  </button>
                ))}
              </div>
              {reset ? (
                <article>
                  <p>
                    {t(
                      "Mulai koleksi kosong untuk kunjungan baru?",
                      "Start an empty collection for a new visit?",
                    )}
                  </p>
                  <button
                    className="primary"
                    onClick={async () => {
                      localStorage.visit = crypto.randomUUID();
                      update(await readVisit());
                      refresh();
                      confirm(false);
                    }}
                  >
                    {t("Mulai", "Start")}
                  </button>{" "}
                  <button onClick={() => confirm(false)}>
                    {t("Batal", "Cancel")}
                  </button>
                </article>
              ) : (
                <button className="link" onClick={() => confirm(true)}>
                  <RefreshCw size={18} />
                  {t("Kunjungan baru", "New visit")}
                </button>
              )}
            </>
          )}
        </div>
      </dialog>
    </div>
  );
}
async function start() {
  await initVisit();
  const first = station >= 0 && await claim(station);
  if (entry.has('station')) history.replaceState(null, '', '/');
  const initialVisit = await readVisit();
  createRoot(document.getElementById('root')).render(<App first={first} initialVisit={initialVisit} />);
}
start();
