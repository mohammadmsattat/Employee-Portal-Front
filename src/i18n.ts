import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import HttpApi from "i18next-http-backend";
import LanguageDetector from "i18next-browser-languagedetector";

declare const __BUILD_ID__: string;

i18n
  .use(HttpApi)
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    supportedLngs: ["en", "ar"],
    fallbackLng: "en",
    // React already escapes text, so values like dates with "/" or names with "&" must stay as they are
    interpolation: { escapeValue: false },
    debug: true,

    detection: {
      // ترتيب مصادر اللغة
      order: ["cookie"],

      // يخزن اللغة فقط في cookies
      caches: ["cookie"],

      // اسم الكوكي
      lookupCookie: "appLang",

      // إعدادات الكوكي
      cookieMinutes: 60 * 24 * 365, // سنة
    },

    backend: {
      loadPath: `/locales/{{lng}}.json?v=${__BUILD_ID__}`,
    },

    react: {
      useSuspense: true,
    },
  });

export default i18n;