import type { LanguageCode } from "@/types/restroverse";

export const COPY: Record<
  LanguageCode,
  {
    vanakkam: string;
    heroHeadlineLead: string;
    heroHeadlineAccent: string;
    heroSub: string;
    exploreGuest: string;
    discoverHeritage: string;
    mansionWelcome: string;
    mansionPrompt: string;
    dineWithUs: string;
    takeawayTitle: string;
    deliveryTitle: string;
    browseMenu: string;
    thankYou: string;
  }
> = {
  en: {
    vanakkam: "VANAKKAM!",
    heroHeadlineLead: "EVERY MEAL HAS A",
    heroHeadlineAccent: "STORY.",
    heroSub: "Discover the timeless flavours and warm hospitality of Chettinad.",
    exploreGuest: "EXPLORE AS GUEST",
    discoverHeritage: "DISCOVER OUR HERITAGE",
    mansionWelcome: "Vanakkam! Welcome to our home.",
    mansionPrompt:
      "Would you like to dine with us in the Chettinad hall, collect your takeaway, or enjoy it at home?",
    dineWithUs: "Dine-In (Select Table)",
    takeawayTitle: "Takeaway (Counter Pickup)",
    deliveryTitle: "Delivery (To Your Home)",
    browseMenu: "Explore Chettinad Menu",
    thankYou: "Nandri!",
  },
  ta: {
    vanakkam: "வணக்கம்!",
    heroHeadlineLead: "ஒவ்வொரு உணவிலும் ஒரு",
    heroHeadlineAccent: "கதை உண்டு.",
    heroSub: "செட்டிநாட்டின் பாரம்பரிய சுவையும் அன்பான உபசரிப்பும் உங்களை வரவேற்கிறது.",
    exploreGuest: "விருந்தினராக உள்ளே செல்லுங்கள்",
    discoverHeritage: "எங்கள் பாரம்பரியம்",
    mansionWelcome: "வணக்கம்! எங்கள் இல்லத்திற்கு அன்புடன் வரவேற்கிறோம்.",
    mansionPrompt:
      "எங்கள் செட்டிநாடு உணவகத்தில் அமர்ந்து சாப்பிட விரும்புகிறீர்களா, பார்சல் எடுத்துச் செல்லவா, அல்லது வீட்டிற்கு டெலிவரி செய்யவா?",
    dineWithUs: "உணவகத்தில் அமர்ந்து சாப்பிட",
    takeawayTitle: "நேரடி பார்சல் (Takeaway)",
    deliveryTitle: "வீட்டு டெலிவரி (Delivery)",
    browseMenu: "உணவு பட்டியலைப் பார்க்க",
    thankYou: "நன்றி!",
  },
};
