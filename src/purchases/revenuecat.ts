import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

export const premiumEntitlementId = process.env.EXPO_PUBLIC_REVENUECAT_ENTITLEMENT_ID || 'premium';

export type SubscriptionPackage = {
  id: string;
  title: string;
  price: string;
  description: string;
  package: PurchasesPackage;
};

export type SubscriptionState = {
  configured: boolean;
  premium: boolean;
  packages: SubscriptionPackage[];
  message: string;
};

let configuredForUser: string | null | undefined;

export function getRevenueCatApiKey() {
  if (Platform.OS === 'android') return process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_API_KEY;
  if (Platform.OS === 'ios') return process.env.EXPO_PUBLIC_REVENUECAT_IOS_API_KEY;
  return process.env.EXPO_PUBLIC_REVENUECAT_WEB_API_KEY;
}

export async function loadSubscriptionState(appUserId?: string | null): Promise<SubscriptionState> {
  const configured = await configureRevenueCat(appUserId);

  if (!configured) {
    return {
      configured: false,
      premium: false,
      packages: [],
      message: 'RevenueCat API key is missing for this platform.',
    };
  }

  const [customerInfo, offerings] = await Promise.all([Purchases.getCustomerInfo(), Purchases.getOfferings()]);
  const packages = offerings.current?.availablePackages ?? [];

  return {
    configured: true,
    premium: hasPremium(customerInfo),
    packages: packages.map(formatPackage),
    message: packages.length > 0 ? 'Premium plans are ready.' : 'No RevenueCat offering is attached yet.',
  };
}

export async function buySubscriptionPackage(subscriptionPackage: SubscriptionPackage) {
  const result = await Purchases.purchasePackage(subscriptionPackage.package);
  return hasPremium(result.customerInfo);
}

export async function restoreSubscription() {
  const customerInfo = await Purchases.restorePurchases();
  return hasPremium(customerInfo);
}

async function configureRevenueCat(appUserId?: string | null) {
  const apiKey = getRevenueCatApiKey();

  if (!apiKey) return false;

  const isConfigured = await Purchases.isConfigured().catch(() => false);

  if (!isConfigured) {
    Purchases.configure({
      apiKey,
      appUserID: appUserId || undefined,
    });
    configuredForUser = appUserId;
    return true;
  }

  if (appUserId && configuredForUser !== appUserId) {
    await Purchases.logIn(appUserId);
    configuredForUser = appUserId;
  }

  return true;
}

function hasPremium(customerInfo: CustomerInfo) {
  return Boolean(customerInfo.entitlements.active[premiumEntitlementId]);
}

function formatPackage(subscriptionPackage: PurchasesPackage): SubscriptionPackage {
  const product = subscriptionPackage.product;
  const id = subscriptionPackage.identifier || product.identifier;

  return {
    id,
    title: product.title || packageFallbackTitle(id),
    price: product.priceString || '',
    description: product.description || packageFallbackDescription(id),
    package: subscriptionPackage,
  };
}

function packageFallbackTitle(id: string) {
  if (id.toLowerCase().includes('annual') || id.toLowerCase().includes('year')) return 'Premium Annual';
  if (id.toLowerCase().includes('month')) return 'Premium Monthly';
  return 'PupRoutine Premium';
}

function packageFallbackDescription(id: string) {
  if (id.toLowerCase().includes('annual') || id.toLowerCase().includes('year')) {
    return 'Unlimited dogs, members, smart history, and cloud backup.';
  }

  return 'Unlock unlimited household routine tracking.';
}
