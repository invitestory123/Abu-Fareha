import { useState, useRef, useEffect, useCallback } from "react";
import { Volume2, VolumeX, Music } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

const UNLOCK_EVENTS = [
  "pointerdown",
  "touchstart",
  "touchend",
  "mousedown",
  "keydown",
  "click",
] as const;

declare global {
  interface Window {
    __invitationOpened?: boolean;
  }
}

export function AudioPlayer() {
  const [isPlaying, setIsPlaying] = useState(() => {
    if (typeof document === "undefined") return false;
    const existing = document.getElementById("walima-audio") as HTMLAudioElement | null;
    return Boolean(existing && !existing.paused);
  });
  const [isMuted, setIsMuted] = useState(false);
  const [needsGesture, setNeedsGesture] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const userPausedRef = useRef(false);
  const unlockedRef = useRef(false);

  const detachUnlockListeners = useCallback((handler: (e: Event) => void) => {
    for (const evt of UNLOCK_EVENTS) {
      document.removeEventListener(evt, handler, true);
    }
  }, []);

  useEffect(() => {
    let audio = document.getElementById("walima-audio") as HTMLAudioElement | null;
    let ownsElement = false;

    if (!audio) {
      audio = new Audio("./audio.mp3");
      audio.loop = true;
      audio.preload = "auto";
      ownsElement = true;
    }

    audio.volume = 0.55;
    audioRef.current = audio;

    if (!audio.paused) {
      unlockedRef.current = true;
      setIsPlaying(true);
      setNeedsGesture(false);
    }
    setIsMuted(audio.muted);

    const handleEnded = () => setIsPlaying(false);
    const handlePause = () => setIsPlaying(false);
    const handlePlay = () => {
      unlockedRef.current = true;
      setIsPlaying(true);
      setNeedsGesture(false);
    };

    const attemptPlay = (fromGesture: boolean) => {
      const current = audioRef.current;
      if (!current || userPausedRef.current || unlockedRef.current) return;
      if (!current.paused) {
        unlockedRef.current = true;
        setIsPlaying(true);
        setNeedsGesture(false);
        return;
      }

      const playPromise = current.play();
      if (playPromise !== undefined) {
        playPromise
          .then(() => {
            unlockedRef.current = true;
            setIsPlaying(true);
            setNeedsGesture(false);
            detachUnlockListeners(handleFirstInteraction);
          })
          .catch(() => {
            if (!fromGesture && !userPausedRef.current && window.__invitationOpened) {
              setNeedsGesture(true);
            }
          });
      }
    };

    const handleFirstInteraction = (e: Event) => {
      if (!window.__invitationOpened) return;
      if (userPausedRef.current || unlockedRef.current) {
        detachUnlockListeners(handleFirstInteraction);
        return;
      }
      if (e.target instanceof Node && containerRef.current?.contains(e.target)) {
        return;
      }
      attemptPlay(true);
    };

    const handleInvitationOpened = () => {
      if (audioRef.current && audioRef.current.paused && !userPausedRef.current) {
        attemptPlay(false);
      }
    };

    audio.addEventListener("ended", handleEnded);
    audio.addEventListener("pause", handlePause);
    audio.addEventListener("play", handlePlay);
    window.addEventListener("walima:opened", handleInvitationOpened);

    for (const evt of UNLOCK_EVENTS) {
      document.addEventListener(evt, handleFirstInteraction, { capture: true, passive: true });
    }

    if (window.__invitationOpened && audio.paused && !userPausedRef.current) {
      attemptPlay(false);
    }

    return () => {
      audio.removeEventListener("ended", handleEnded);
      audio.removeEventListener("pause", handlePause);
      audio.removeEventListener("play", handlePlay);
      window.removeEventListener("walima:opened", handleInvitationOpened);
      detachUnlockListeners(handleFirstInteraction);
      if (ownsElement) {
        audio.pause();
      }
    };
  }, [detachUnlockListeners]);

  const togglePlay = () => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!audio.paused) {
      userPausedRef.current = true;
      audio.pause();
      setIsPlaying(false);
      setNeedsGesture(false);
    } else {
      userPausedRef.current = false;
      audio
        .play()
        .then(() => {
          unlockedRef.current = true;
          setIsPlaying(true);
          setNeedsGesture(false);
        })
        .catch((err) => {
          console.error("Audio playback error:", err);
        });
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const audio = audioRef.current;
    if (!audio) return;

    const nextMuted = !audio.muted;
    audio.muted = nextMuted;
    setIsMuted(nextMuted);
  };

  return (
    <div ref={containerRef} className="fixed bottom-6 right-5 z-40 flex flex-col items-end gap-2">
      <AnimatePresence>
        {needsGesture && !isPlaying && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="pointer-events-none rounded-full border border-gold/40 bg-[#072219]/90 px-3 py-1 text-[0.62rem] font-medium tracking-wide text-gold-soft shadow-lg backdrop-blur-md"
          >
            Tap anywhere to start music
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-center gap-2">
        <motion.button
          type="button"
          onClick={togglePlay}
          whileTap={{ scale: 0.94 }}
          whileHover={{ scale: 1.03 }}
          aria-label={isPlaying ? "Pause wedding ambience" : "Play wedding ambience"}
          className="group relative flex items-center gap-2.5 rounded-full border border-gold/50 bg-[#072219]/90 px-4 py-2.5 shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all hover:border-gold hover:shadow-[0_0_25px_rgba(230,195,110,0.4)]"
        >
          <span className="relative flex h-4 w-4 items-center justify-center">
            {isPlaying ? (
              <span className="flex items-end gap-[2px] h-3.5">
                <span
                  className="w-[3px] bg-[#e5c178] rounded-full animate-[pulse_0.8s_ease-in-out_infinite]"
                  style={{ height: "70%" }}
                />
                <span
                  className="w-[3px] bg-[#e5c178] rounded-full animate-[pulse_0.6s_ease-in-out_infinite_0.2s]"
                  style={{ height: "100%" }}
                />
                <span
                  className="w-[3px] bg-[#e5c178] rounded-full animate-[pulse_0.9s_ease-in-out_infinite_0.4s]"
                  style={{ height: "55%" }}
                />
              </span>
            ) : (
              <Music className="h-4 w-4 text-gold/80 group-hover:text-gold" />
            )}
          </span>

          <div className="flex flex-col text-left">
            <span className="text-[0.68rem] font-semibold tracking-wider text-cream uppercase">
              {isPlaying ? "Music Playing" : "Play Music"}
            </span>
            <span className="text-[0.55rem] text-gold/80 font-normal truncate max-w-[130px]">
              Maula Ya Salli (Rabab)
            </span>
          </div>
        </motion.button>

        <AnimatePresence>
          {isPlaying && (
            <motion.button
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0, opacity: 0 }}
              type="button"
              onClick={toggleMute}
              whileTap={{ scale: 0.92 }}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-gold/50 bg-[#072219]/90 text-gold shadow-[0_10px_30px_rgba(0,0,0,0.6)] backdrop-blur-md transition-all hover:border-gold hover:text-gold-soft"
              title={isMuted ? "Unmute" : "Mute"}
            >
              {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            </motion.button>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default AudioPlayer;
