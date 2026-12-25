export type AppPhase =
  | "entry"
  | "mansion"
  | "dine-in"
  | "takeaway"
  | "delivery"
  | "menu"
  | "checkout"
  | "payment"
  | "tracking";

export type ScenePhase =
  | "loading"
  | "establishing"
  | "tileReveal"
  | "chefIntro"
  | "interactive"
  | "entering"
  | "guestWelcome";

export type MansionZoneId =
  | "facade"
  | "thinnai"
  | "entrance_hall"
  | "mutram"
  | "corridor"
  | "dining_hall"
  | "takeaway_counter";

export type OrderMode = "dine-in" | "takeaway" | "delivery";

export type LanguageCode = "en" | "ta";

export type ChefAnimationState =
  | "IdleBreathing"
  | "LookingAround"
  | "LookingAtCamera"
  | "FriendlyWaving"
  | "WelcomingGesture"
  | "PointingEntrance"
  | "ExcitedReaction"
  | "Smiling"
  | "Blinking"
  | "TransitionGesture"
  | "VanakkamGreeting";

export type QualityTier = "high" | "medium" | "low";

export type DeviceFormFactor = "desktop" | "tablet" | "mobile";

export type ActiveOverlay = "none" | "story" | "contact" | "discover";

export interface RuntimeCapabilities {
  webglSupported: boolean;
  qualityTier: QualityTier;
  device: DeviceFormFactor;
  dpr: [number, number];
}

export type TableStatus = "available" | "occupied" | "reserved" | "selected" | "held" | "cleaning" | "out_of_service";
export type TableCategory = "Couple" | "Family" | "Group";
export type TableLocation = "Courtyard" | "Indoor";

export interface DiningTable {
  id: string;
  number: string;
  capacity: number;
  category: TableCategory;
  location: TableLocation;
  status: TableStatus;
  position: [number, number];
  held_by?: string;
  hold_expires_at?: number;
}

export interface MansionZone {
  id: MansionZoneId;
  name: string;
  subtitle: string;
  description: string;
}

export interface DeliveryZone {
  id: string;
  name: string;
  serviceable: boolean;
  eta_minutes: string;
  delivery_fee: number;
  min_order: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  zoneId: string;
  house: string;
  street: string;
  area: string;
  city: string;
  landmark: string;
  pincode?: string;
  phone?: string;
}

export interface MenuCustomizationGroup {
  id: string;
  label: string;
  options: string[];
}

export type RegionalOrigin =
  | "Chettinad Heritage"
  | "Tamil Nadu Regional"
  | "Chettinad-Inspired Contemporary";

export type HeritageClassification =
  | "Documented Heritage"
  | "Regional Variation"
  | "Contemporary Interpretation";

export interface MenuItem {
  id: string;
  tamilName: string;
  name: string;
  categories: string[];
  regionalOrigin: RegionalOrigin;
  heritageClassification: HeritageClassification;
  description: string;
  culturalNote: string;
  prepMethod: string;
  servingSuggestion: string;
  ingredients: string[];
  allergens?: string[];
  portion: string;
  price: number;
  isVeg: boolean;
  spiceLevel: "Mild" | "Medium" | "Fiery";
  prepTime: number;
  available: boolean;
  seasonalOnly?: boolean;
  rating?: number;
  bestseller: boolean;
  recommended: boolean;
  image: string;
  video?: string;
  chefPairingIds?: string[];
  customizations: MenuCustomizationGroup[];
}

export interface CartItem {
  cartKey: string;
  item: MenuItem;
  quantity: number;
  selectedCustomizations: Record<string, string>;
  specialInstructions?: string;
}

export interface CouponOffer {
  code: string;
  title: string;
  description: string;
  minSubtotal: number;
  discountType: "percent" | "flat";
  value: number;
  maxDiscount?: number;
}

export interface CartQuote {
  itemsSubtotal: number;
  customizationCharges: number;
  discount: number;
  appliedCoupon: string | null;
  taxAmount: number;
  deliveryFee: number;
  finalPayable: number;
  estimatedPrepMinutes: number;
  minimumOrderMet: boolean;
  minimumOrderRequired: number;
  source: "backend" | "local-dev";
}

export type PaymentMethodId =
  | "upi"
  | "qr"
  | "card"
  | "pay_at_table"
  | "pay_at_counter"
  | "cash_on_delivery";

export interface PaymentMethodConfig {
  id: PaymentMethodId;
  label: string;
  subtitle: string;
  modes: OrderMode[];
  isSandboxOnline: boolean;
}

export interface OrderStageEntry {
  key: string;
  label: string;
  tamilLabel: string;
  completed: boolean;
  timestamp?: string;
  isConfirmedOperationalEvent: boolean;
}

export interface OrderRecord {
  orderRef: string;
  sessionId: string;
  orderMode: OrderMode;
  customerName: string;
  mobileNumber: string;
  tableNumber?: string;
  guestCount?: number;
  pickupSlot?: string;
  deliveryAddress?: {
    zoneName: string;
    house: string;
    street: string;
    area: string;
    city: string;
    landmark: string;
    pincode?: string;
    instructions?: string;
  };
  items: Array<{
    itemId: string;
    name: string;
    tamilName: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    customizations: Record<string, string>;
    specialInstructions?: string;
  }>;
  quote: CartQuote;
  paymentMethod: PaymentMethodId;
  paymentStatus: "pending" | "paid" | "pay_on_arrival" | "failed" | "cancelled";
  transactionRef?: string;
  stages: OrderStageEntry[];
  currentStageIndex: number;
  createdAt: string;
  feedback?: { rating: number; comment: string };
}
