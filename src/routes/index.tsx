import { createFileRoute } from "@tanstack/react-router";
import { ARCamera } from "@/components/ar/ARCamera";
import { ARWorldNodes } from "@/components/ar/ARWorldNodes";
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
import { AchievementToast } from "@/components/panels/AchievementToast";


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
    <PlayerProvider>
      <CompanionProvider>
        <LibraryProvider>
          <GameProvider>
            <SecretQuestProvider>
              <main className="relative h-[100dvh] w-full overflow-hidden select-none">
                <h1 className="sr-only">Libraries Adventure — AR Library Explorer</h1>
                <ARCamera />
                <LibraryAmbience />
                <ARWorldNodes />
                <Companion />
                <HUD />
                <AdventurePanel />
                <LibraryDiscovery />
                <AchievementToast />
                <SecretQuestLayer />
                <AdventureDrawer />
              </main>
            </SecretQuestProvider>
          </GameProvider>
        </LibraryProvider>
      </CompanionProvider>
    </PlayerProvider>
  );
}
