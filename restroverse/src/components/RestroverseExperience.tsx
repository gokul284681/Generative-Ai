"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import gsap from "gsap";
import { detectRuntimeCapabilities } from "@/lib/webglSupport";
import { audioEngine } from "@/lib/audioEngine";
import { useGuestSession } from "@/context/GuestSessionContext";
import type {
  ActiveOverlay,
  ChefAnimationState,
  RuntimeCapabilities,
  ScenePhase,
} from "@/types/restroverse";
import { RestroverseCanvas } from "./three/RestroverseCanvas";
import { LoadingCurtain } from "./ui/LoadingCurtain";
import { HeaderNav } from "./ui/HeaderNav";
import { HeroOverlay } from "./ui/HeroOverlay";
import { DiscoverModal } from "./ui/DiscoverModal";
import { FooterBar } from "./ui/FooterBar";
import { Phase2MansionExplorer } from "./phases/Phase2MansionExplorer";
import { Phase3TableSelection } from "./phases/Phase3TableSelection";
import { Phase4TakeawayDelivery } from "./phases/Phase4TakeawayDelivery";
import { Phase5MenuExperience } from "./phases/Phase5MenuExperience";
import { CartDrawer } from "./phases/CartDrawer";
import { Phase8Checkout } from "./phases/Phase8Checkout";
import { Phase9Payment } from "./phases/Phase9Payment";
import { Phase10OrderTracking } from "./phases/Phase10OrderTracking";

export function RestroverseExperience() {
  const {
    sessionId,
    language,
    setLanguage,
    appPhase,
    setAppPhase,
    activeZone,
    setActiveZone,
    setOrderMode,
    tables,
    selectedTableId,
    setSelectedTableId,
    cartCount,
    setCartOpen,
  } = useGuestSession();

  const [capabilities, setCapabilities] = useState<RuntimeCapabilities>({
    webglSupported: true,
    qualityTier: "high",
    device: "desktop",
    dpr: [1, 2],
  });

  const [sceneReady, setSceneReady] = useState(false);
  const [scenePhase, setScenePhase] = useState<ScenePhase>("loading");
  const [chefAnim, setChefAnim] = useState<ChefAnimationState>("LookingAtCamera");
  const [chefDialogue, setChefDialogue] = useState(
    "Vanakkam! Step onto our Athangudi verandah."
  );
  const [isCtaHovered, setIsCtaHovered] = useState(false);
  const [doorsOpen, setDoorsOpen] = useState(false);
  const [lightsProgress, setLightsProgress] = useState(0.5);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [activeOverlay, setActiveOverlay] = useState<ActiveOverlay>("none");

  const pointerRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const timersRef = useRef<number[]>([]);
  const lightTweenRef = useRef<{ val: number }>({ val: 0.5 });

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  useEffect(() => {
    const updateCaps = () => {
      const caps = detectRuntimeCapabilities(window.innerWidth);
      setCapabilities(caps);
      if (!caps.webglSupported) setSceneReady(true);
    };
    updateCaps();

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onMqChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onMqChange);

    window.addEventListener("resize", updateCaps);
    return () => {
      window.removeEventListener("resize", updateCaps);
      mq.removeEventListener("change", onMqChange);
    };
  }, []);

  useEffect(() => {
    const onPointerMove = (e: PointerEvent) => {
      if (window.innerWidth === 0 || window.innerHeight === 0) return;
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    return () => window.removeEventListener("pointermove", onPointerMove);
  }, []);

  const runOpeningSequence = useCallback(() => {
    clearTimers();
    setAppPhase("entry");
    setActiveZone("facade");
    setDoorsOpen(false);
    setIsCtaHovered(false);
    setChefDialogue("Vanakkam! Step onto our Athangudi verandah.");

    if (reducedMotion) {
      setLightsProgress(1.0);
      setScenePhase("interactive");
      setChefAnim("IdleBreathing");
      return;
    }

    setScenePhase("establishing");
    setChefAnim("LookingAround");
    lightTweenRef.current.val = 0.5;
    gsap.to(lightTweenRef.current, {
      val: 1.0,
      duration: 2.3,
      ease: "power2.out",
      onUpdate: () => setLightsProgress(lightTweenRef.current.val),
    });

    const t1 = window.setTimeout(() => {
      setScenePhase("tileReveal");
      setChefAnim("LookingAtCamera");
    }, 1300);

    const t2 = window.setTimeout(() => {
      setScenePhase("chefIntro");
      setChefAnim("VanakkamGreeting");
      audioEngine.playChefGreeting();
    }, 2600);

    const t3 = window.setTimeout(() => {
      setScenePhase("interactive");
      setChefAnim("IdleBreathing");
    }, 4200);

    timersRef.current.push(t1, t2, t3);
  }, [clearTimers, reducedMotion, setAppPhase, setActiveZone]);

  const handleSceneReady = useCallback(() => {
    setSceneReady((prev) => {
      if (!prev) runOpeningSequence();
      return true;
    });
  }, [runOpeningSequence]);

  useEffect(() => {
    const safety = window.setTimeout(() => handleSceneReady(), 3200);
    return () => window.clearTimeout(safety);
  }, [handleSceneReady]);

  useEffect(() => {
    if (appPhase !== "entry" || scenePhase !== "interactive" || isCtaHovered || reducedMotion) return;
    const cycle: ChefAnimationState[] = ["IdleBreathing", "Smiling", "VanakkamGreeting", "FriendlyWaving"];
    let idx = 0;
    const iv = window.setInterval(() => {
      idx = (idx + 1) % cycle.length;
      setChefAnim(cycle[idx]);
    }, 5200);
    return () => window.clearInterval(iv);
  }, [appPhase, scenePhase, isCtaHovered, reducedMotion]);

  const handleHoverCta = useCallback(
    (hovered: boolean) => {
      if (appPhase !== "entry" || scenePhase === "entering") return;
      setIsCtaHovered(hovered);
      if (hovered) {
        setChefAnim("PointingEntrance");
        setChefDialogue("Right through the Burma teak doors — welcome!");
        audioEngine.playHoverChime();
      } else {
        setChefAnim("IdleBreathing");
        setChefDialogue("Vanakkam! Step onto our Athangudi verandah.");
      }
    },
    [appPhase, scenePhase]
  );

  const handleExploreAsGuest = useCallback(() => {
    clearTimers();
    setActiveOverlay("none");
    setIsCtaHovered(false);
    setScenePhase("entering");
    setChefAnim("TransitionGesture");
    setDoorsOpen(true);
    audioEngine.playDoorOpen();

    const tEnter = window.setTimeout(() => {
      setAppPhase("mansion");
      setActiveZone("mutram");
      setChefAnim("VanakkamGreeting");
    }, reducedMotion ? 450 : 1800);

    timersRef.current.push(tEnter);
  }, [clearTimers, reducedMotion, setActiveZone, setAppPhase]);

  const handleChefClick = useCallback(() => {
    setChefAnim("ExcitedReaction");
    setChefDialogue("Vanakkam! Let me show you our Chettinad hospitality!");
    audioEngine.playChefGreeting();
  }, []);

  const handleToggleSound = useCallback(() => {
    const next = audioEngine.toggle();
    setSoundEnabled(next);
    if (next) audioEngine.playClickSoft();
  }, []);

  const handleSelectHome = useCallback(() => {
    audioEngine.playClickSoft();
    setActiveOverlay("none");
    runOpeningSequence();
  }, [runOpeningSequence]);

  useEffect(() => {
    return () => clearTimers();
  }, [clearTimers]);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-[#140d09]">
      <RestroverseCanvas
        appPhase={appPhase}
        scenePhase={scenePhase}
        activeZone={activeZone}
        chefAnim={chefAnim}
        capabilities={capabilities}
        isCtaHovered={isCtaHovered}
        doorsOpen={doorsOpen}
        lightsProgress={lightsProgress}
        reducedMotion={reducedMotion}
        pointerRef={pointerRef}
        tables={tables}
        selectedTableId={selectedTableId}
        sessionId={sessionId}
        onSelectTable3D={(id) => setSelectedTableId(id)}
        onSceneReady={handleSceneReady}
        onChefClick={handleChefClick}
      />

      <LoadingCurtain isReady={sceneReady} />

      <HeaderNav
        appPhase={appPhase}
        activeOverlay={activeOverlay}
        soundEnabled={soundEnabled}
        language={language}
        cartCount={cartCount}
        onSelectHome={handleSelectHome}
        onNavigatePhase={(phase) => {
          audioEngine.playClickSoft();
          setAppPhase(phase);
          if (phase === "dine-in") setOrderMode("dine-in");
          if (phase === "takeaway") setOrderMode("takeaway");
          if (phase === "delivery") setOrderMode("delivery");
        }}
        onOpenOverlay={(ov) => {
          audioEngine.playClickSoft();
          setActiveOverlay(ov);
        }}
        onToggleSound={handleToggleSound}
        onToggleLanguage={() => setLanguage(language === "en" ? "ta" : "en")}
        onOpenCart={() => {
          audioEngine.playClickSoft();
          setCartOpen(true);
        }}
      />

      {appPhase === "entry" && scenePhase !== "entering" && (
        <HeroOverlay
          scenePhase={scenePhase}
          language={language}
          isCtaHovered={isCtaHovered}
          chefDialogue={chefDialogue}
          reducedMotion={reducedMotion}
          onHoverCta={handleHoverCta}
          onExploreAsGuest={handleExploreAsGuest}
          onDiscoverHeritage={() => {
            audioEngine.playClickSoft();
            setActiveOverlay("discover");
          }}
        />
      )}

      {appPhase === "mansion" && (
        <Phase2MansionExplorer
          onSelectMode={(mode) => {
            audioEngine.playClickSoft();
            if (mode === "dine-in") {
              setOrderMode("dine-in");
              setAppPhase("dine-in");
              setChefAnim("PointingEntrance");
            } else if (mode === "takeaway") {
              setOrderMode("takeaway");
              setAppPhase("takeaway");
              setChefAnim("WelcomingGesture");
            } else if (mode === "delivery") {
              setOrderMode("delivery");
              setAppPhase("delivery");
              setChefAnim("FriendlyWaving");
            } else {
              setAppPhase("menu");
            }
          }}
          onReturnEntrance={handleSelectHome}
          onChefSpeak={(anim) => setChefAnim(anim)}
        />
      )}

      {appPhase === "dine-in" && (
        <Phase3TableSelection
          onBackToMansion={() => {
            setAppPhase("mansion");
            setActiveZone("mutram");
          }}
          onProceedToMenu={() => setAppPhase("menu")}
        />
      )}

      {(appPhase === "takeaway" || appPhase === "delivery") && (
        <Phase4TakeawayDelivery
          initialTab={appPhase}
          onSwitchTab={(tab) => {
            setOrderMode(tab);
            setAppPhase(tab);
          }}
          onBackToMansion={() => {
            setAppPhase("mansion");
            setActiveZone("mutram");
          }}
          onProceedToMenu={() => setAppPhase("menu")}
        />
      )}

      {appPhase === "menu" && (
        <Phase5MenuExperience
          onBackToMansion={() => {
            setAppPhase("mansion");
            setActiveZone("mutram");
          }}
          onChangeMode={(mode) => {
            setOrderMode(mode);
            setAppPhase(mode);
          }}
          onProceedCheckout={() => setAppPhase("checkout")}
        />
      )}

      {appPhase === "checkout" && (
        <Phase8Checkout
          onBackToMenu={() => setAppPhase("menu")}
          onEditCart={() => {
            setAppPhase("menu");
            setCartOpen(true);
          }}
          onProceedToPayment={() => setAppPhase("payment")}
        />
      )}

      {appPhase === "payment" && (
        <Phase9Payment
          onBackToCheckout={() => setAppPhase("checkout")}
          onPaymentConfirmed={() => {
            setChefAnim("ExcitedReaction");
            setAppPhase("tracking");
          }}
        />
      )}

      {appPhase === "tracking" && (
        <Phase10OrderTracking
          onReturnMansion={() => {
            setAppPhase("mansion");
            setActiveZone("mutram");
          }}
          onBrowseMenu={() => setAppPhase("menu")}
        />
      )}

      <CartDrawer onProceedCheckout={() => setAppPhase("checkout")} />

      <DiscoverModal
        overlay={activeOverlay}
        onClose={() => setActiveOverlay("none")}
        onSwitchTab={(tab) => {
          audioEngine.playClickSoft();
          setActiveOverlay(tab);
        }}
        onEnterAsGuest={handleExploreAsGuest}
      />

      {appPhase === "entry" && <FooterBar />}
    </main>
  );
}
