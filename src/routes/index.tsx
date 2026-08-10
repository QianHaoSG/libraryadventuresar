import { createFileRoute } from "@tanstack/react-router";
import { MapScene } from "@/components/map/MapScene";
import { ARScannerView } from "@/components/ar/ARScannerView";
import { AdventureDrawer } from "@/components/ar/AdventureDrawer";
import { Companion } from "@/components/ar/Companion";
import { HUD } from "@/components/ar/HUD";
import { AdventurePanel } from "@/components/ar/AdventurePanel";
import { LibraryDiscovery } from "@/components/ar/LibraryDiscovery";
import { LibraryAmbience } from "@/components/ar/LibraryAmbience";
import { SecretQuestLayer } from "@/components/ar/SecretQuestLayer";
import { CompanionProvider } from "@/hooks/useCompanion";
import { LibraryProvider } from "@/hooks/useLibrary";
import { PlayerProvider } from "@/hooks/usePlayer";
import { GameProvider } from "@/hooks/useGame";
import { SecretQuestProvider } from "@/hooks/useSecretQuest";
import { ChromeProvider, useChrome } from "@/hooks/useChrome";
import { GeoProvider } from "@/hooks/useGeo";
import { AudioProvider } from "@/hooks/useAudio";
import { AnnouncerProvider } from "@/hooks/useAnnouncer";
import { ARViewProvider, useARView } from "@/hooks/useARView";
import { AchievementToast } from "@/components/panels/AchievementToast";
import { DebugProvider } from "@/hooks/useDebug";
import { DebugPanel } from "@/components/debug/DebugPanel";
import { DebugIndicator } from "@/components/debug/DebugIndicator";



export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Libraries Adventure — WebAR Library Explorer RPG" },
      {
        name: "description",
        content:
          "Turn Singapore public libraries into magical AR adventure zones. Become a Library Explorer, collect cards, grow your knowledge tree and rank up.",
      },
      { property: "og:title", content: "Libraries Adventure — WebAR Library Explorer RPG" },
      {
        property: "og:description",
        content:
          "Turn Singapore public libraries into magical AR adventure zones. Become a Library Explorer, collect cards, grow your knowledge tree and rank up.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  return (
    <GeoProvider>
      <PlayerProvider>
        <CompanionProvider>
          <LibraryProvider>
            <GameProvider>
              <SecretQuestProvider>
                <DebugProvider>
                <ChromeProvider>
                  <AudioProvider>
                    <AnnouncerProvider>
                      <ARViewProvider>
                        <main className="relative h-[100dvh] w-full overflow-hidden select-none">
                          <h1 className="sr-only">Libraries Adventure — AR Library Explorer</h1>
                          <MapScene />
                          <LibraryAmbience />
                          <Overlays />
                          <AdventureDrawer />
                          <ARLayer />
                          <DebugIndicator />
                          <DebugPanel />
                        </main>
                      </ARViewProvider>
                    </AnnouncerProvider>
                  </AudioProvider>
                </ChromeProvider>
                </DebugProvider>
              </SecretQuestProvider>
            </GameProvider>
          </LibraryProvider>
        </CompanionProvider>
      </PlayerProvider>
    </GeoProvider>
  );
}

/** The dedicated AR scanner lives above everything and is opt-in. */
function ARLayer() {
  const { open, closeAR } = useARView();
  if (!open) return null;
  return <ARScannerView onClose={closeAR} />;
}

/** Everything except the map + drawer fades away when the UI is hidden. */
function Overlays() {
  const { hidden } = useChrome();
  return (
    <div
      className="transition-opacity duration-500"
      style={{ opacity: hidden ? 0 : 1, pointerEvents: hidden ? "none" : undefined }}
      aria-hidden={hidden}
    >
      <Companion />
      <HUD />
      <AdventurePanel />
      <LibraryDiscovery />
      <AchievementToast />
      <SecretQuestLayer />
    </div>
  );
}
