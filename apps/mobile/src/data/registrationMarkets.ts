export type RegistrationState = {
  code: string;
  name: string;
};

export type RegistrationMarket = {
  countryCode: string;
  countryName: string;
  regionLabel: string;
  guidanceTitle: string;
  defaultStateCode: string;
  states: readonly RegistrationState[];
};

export const REGISTRATION_MARKETS: Record<string, RegistrationMarket> = {
  IN: {
    countryCode: "IN",
    countryName: "India",
    regionLabel: "State / UT",
    guidanceTitle: "Registration guidance",
    defaultStateCode: "KA",
    states: [
      { code: "AN", name: "Andaman and Nicobar Islands" },
      { code: "AP", name: "Andhra Pradesh" },
      { code: "AR", name: "Arunachal Pradesh" },
      { code: "AS", name: "Assam" },
      { code: "BR", name: "Bihar" },
      { code: "CH", name: "Chandigarh" },
      { code: "CG", name: "Chhattisgarh" },
      { code: "DN", name: "Dadra and Nagar Haveli and Daman and Diu" },
      { code: "DL", name: "Delhi" },
      { code: "GA", name: "Goa" },
      { code: "GJ", name: "Gujarat" },
      { code: "HR", name: "Haryana" },
      { code: "HP", name: "Himachal Pradesh" },
      { code: "JH", name: "Jharkhand" },
      { code: "JK", name: "Jammu and Kashmir" },
      { code: "KA", name: "Karnataka" },
      { code: "KL", name: "Kerala" },
      { code: "LA", name: "Ladakh" },
      { code: "LD", name: "Lakshadweep" },
      { code: "MH", name: "Maharashtra" },
      { code: "ML", name: "Meghalaya" },
      { code: "MN", name: "Manipur" },
      { code: "MP", name: "Madhya Pradesh" },
      { code: "MZ", name: "Mizoram" },
      { code: "NL", name: "Nagaland" },
      { code: "OR", name: "Odisha" },
      { code: "PB", name: "Punjab" },
      { code: "PY", name: "Puducherry" },
      { code: "RJ", name: "Rajasthan" },
      { code: "SK", name: "Sikkim" },
      { code: "TN", name: "Tamil Nadu" },
      { code: "TR", name: "Tripura" },
      { code: "TS", name: "Telangana" },
      { code: "UK", name: "Uttarakhand" },
      { code: "UP", name: "Uttar Pradesh" },
      { code: "WB", name: "West Bengal" },
    ],
  },
};

export const DEFAULT_REGISTRATION_MARKET = REGISTRATION_MARKETS.IN;
