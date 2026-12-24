const GUIDE_LANGUAGE_NAMES = {
  ar: "Arabic",
  de: "German",
  en: "English",
  es: "Spanish",
  fr: "French",
  hi: "Hindi",
  ja: "Japanese",
  ko: "Korean",
  pt: "Portuguese",
  ru: "Russian",
  tr: "Turkish",
  uk: "Ukrainian",
  zh: "Chinese",
  az: "Azerbaijani",
};

function tokenize(text) {
  return new Set(text.toLocaleLowerCase().split(/[^\p{L}\p{M}]+/u).filter(Boolean));
}

export function detectGuideLanguage(value, fallback = "en") {
  const text = typeof value === "string" ? value.normalize("NFKC").trim() : "";
  if (!text) return GUIDE_LANGUAGE_NAMES[fallback] ? fallback : "en";

  if (/[\u0600-\u06ff\u0750-\u077f]/u.test(text)) return "ar";
  if (/[\u3040-\u30ff]/u.test(text)) return "ja";
  if (/[\uac00-\ud7af]/u.test(text)) return "ko";
  if (/[\u3400-\u4dbf\u4e00-\u9fff]/u.test(text)) return "zh";
  if (/[\u0900-\u097f]/u.test(text)) return "hi";
  if (/[\u0400-\u04ff]/u.test(text)) return /[іїєґ]/iu.test(text) ? "uk" : "ru";

  const tokens = tokenize(text);
  const hasAny = (words) => words.some((word) => tokens.has(word));

  if (/[əƏ]/u.test(text) || hasAny([
    "salam", "necə", "nece", "nə", "mən", "mənə", "men", "üçün", "ucun", "harada", "niyə", "niye",
    "yaxşı", "yaxsi", "istəyirəm", "isteyirem", "kömək", "komek", "hansı", "hansi", "çox", "baxıram",
    "baxiram", "baxış", "baxis", "danış", "danis", "qayıt", "qayit", "yüklə", "yukle", "göstər", "goster",
    "başla", "basla", "azərbaycan", "azərbaycanca", "şəkil", "şəkli", "səhifə", "səhifəni", "daxil", "deyil",
    "çünki", "xahiş", "qədər", "qoy", "gözəl", "barədə", "barade", "haqqında", "haqqinda",
  ])) return "az";
  if (/[ıİ]/u.test(text) || hasAny([
    "merhaba", "selam", "nasıl", "nasil", "teşekkür", "tesekkur", "lütfen", "lutfen", "ben", "sen", "için",
    "icin", "nerede", "hangi", "yardım", "yardim", "istiyorum", "çok", "oynayalım",
  ])) return "tr";
  if (/^oyun(?:lar|larda|lara|ların|ları)?$/u.test(text.toLocaleLowerCase())) return fallback === "tr" ? "tr" : "az";
  if (/[ñ¿¡]/u.test(text) || hasAny(["hola", "gracias", "cómo", "como", "qué", "que", "porfavor", "puedes", "quiero", "ayuda", "dónde", "donde", "juego", "juegos"])) return "es";
  if (/[ßäöü]/iu.test(text) || hasAny(["hallo", "danke", "bitte", "ich", "nicht", "und", "wie", "hilfe", "spiel", "spielen"])) return "de";
  if (/[ãõ]/iu.test(text) || hasAny(["olá", "ola", "obrigado", "obrigada", "você", "voce", "não", "nao", "quero", "ajuda", "onde"])) return "pt";
  if (/[œ]/iu.test(text) || hasAny(["bonjour", "merci", "comment", "pourquoi", "avec", "aide", "je", "vous", "peux", "jeu"])) return "fr";

  return /[a-z]/iu.test(text) ? "en" : (GUIDE_LANGUAGE_NAMES[fallback] ? fallback : "en");
}

export function guideLanguageName(language) {
  return GUIDE_LANGUAGE_NAMES[language] || "English";
}

export function guideNetworkError(language) {
  const messages = {
    az: "AI Bələdçi ilə əlaqə zamanı şəbəkə xətası.",
    ar: "حدث خطأ في الشبكة أثناء الاتصال بدليل الذكاء الاصطناعي.",
    de: "Netzwerkfehler beim Verbinden mit dem AI Guide.",
    en: "Network error while contacting AI Guide.",
    es: "Error de red al contactar con AI Guide.",
    fr: "Erreur réseau lors de la connexion à AI Guide.",
    hi: "AI Guide से संपर्क करते समय नेटवर्क त्रुटि हुई।",
    ja: "AI Guide への接続中にネットワークエラーが発生しました。",
    ko: "AI Guide에 연결하는 중 네트워크 오류가 발생했습니다.",
    pt: "Erro de rede ao contactar o AI Guide.",
    ru: "Ошибка сети при обращении к AI-гиду.",
    tr: "AI Rehberi'ne bağlanırken ağ hatası.",
    uk: "Помилка мережі під час звернення до AI Guide.",
    zh: "连接 AI Guide 时发生网络错误。",
  };
  return messages[language] || messages.en;
}
