import { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

/** Silent looping film behind the home page heading. The still photo shows first, so the page opens fast. */
export function HeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState("");
  const [playing, setPlaying] = useState(true);

  useEffect(() => {
    // Only data saving keeps the still photo. The film always has a pause button for people who dislike motion.
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving) setPlaying(false);
    setSrc(window.matchMedia("(max-width: 767px)").matches ? "/videos/hero-bus-film-mobile.mp4" : "/videos/hero-bus-film.mp4");
  }, []);

  useEffect(() => {
    const v = ref.current;
    if (!v || !src) return;
    // Phones only allow automatic play when the video is muted before play() is called.
    v.muted = true;
    if (!playing) {
      v.pause();
      return;
    }
    // Browsers may refuse or interrupt the first try (battery saver, hidden tab), so try again at the next chance.
    const start = () => void v.play().catch(() => undefined);
    start();
    const events = ["pointerdown", "keydown", "scroll", "touchstart"] as const;
    v.addEventListener("canplay", start);
    document.addEventListener("visibilitychange", start);
    events.forEach((e) => window.addEventListener(e, start, { once: true, passive: true }));
    return () => {
      v.removeEventListener("canplay", start);
      document.removeEventListener("visibilitychange", start);
      events.forEach((e) => window.removeEventListener(e, start));
    };
  }, [src, playing]);

  return (
    <>
      <img src="/images/site/hero-bus-film.webp" alt="White luxury coach on a mountain road in Himachal" width={1600} height={900} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover object-bottom" />
      {src ? <video ref={ref} src={src} muted loop playsInline autoPlay={playing} preload={playing ? "auto" : "none"} aria-hidden tabIndex={-1} className="absolute inset-0 h-full w-full object-cover object-bottom" /> : null}
      <div className="absolute inset-0 bg-gradient-to-r from-slate-950/80 via-slate-950/45 to-slate-950/10" aria-hidden />
      <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-slate-950/60 to-transparent" aria-hidden />
      <button
        type="button"
        onClick={() => setPlaying((p) => !p)}
        aria-label={playing ? "Pause background video" : "Play background video"}
        className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full bg-slate-950/45 text-white backdrop-blur hover:bg-slate-950/70"
      >
        {playing ? <Pause className="h-4 w-4" aria-hidden /> : <Play className="h-4 w-4" aria-hidden />}
      </button>
    </>
  );
}
