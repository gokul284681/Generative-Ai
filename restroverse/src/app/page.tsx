import { GuestSessionProvider } from "@/context/GuestSessionContext";
import { RestroverseExperience } from "@/components/RestroverseExperience";

export default function HomePage() {
  return (
    <GuestSessionProvider>
      <RestroverseExperience />
    </GuestSessionProvider>
  );
}
