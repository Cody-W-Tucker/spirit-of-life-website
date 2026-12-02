import type { Metadata } from "next";

import { DiscoverTrackClient } from "./discover-track-client";

export const metadata: Metadata = {
  title: "Discover Track | Spirit of Life Church",
  description:
    "Discover Track guides you to discover your redemptive purpose and live the life God created for you. Four steps: Discover Your Church, Discover Your Design, Discover Your Leadership, and Discover Your Team.",
};

export default function DiscoverTrackPage(): React.JSX.Element {
  return (
    <main className="bg-background">
      <DiscoverTrackClient />
    </main>
  );
}
