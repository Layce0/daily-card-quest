/**
 * Utility for automatic translation of card titles and descriptions.
 * Uses Google Translate neural translation (free client endpoint) with fallback
 * to MyMemory translation API.
 */

export async function translateText(text: string, targetLang: 'en' | 'es'): Promise<string> {
  const clean = text?.trim();
  if (!clean) return '';

  // Try Google Translate neural endpoint
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(clean)}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data) && Array.isArray(data[0])) {
        const translated = data[0].map((item: any) => item[0]).join('');
        if (translated) return translated;
      }
    }
  } catch (err) {
    console.warn('Google translate endpoint error:', err);
  }

  // Fallback to MyMemory translation API
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=fr|${targetLang}`;
    const res = await fetch(url);
    if (res.ok) {
      const data = await res.json();
      if (data?.responseData?.translatedText) {
        return data.responseData.translatedText;
      }
    }
  } catch (err) {
    console.warn('MyMemory translation error:', err);
  }

  throw new Error(`Impossible de traduire vers le ${targetLang === 'en' ? 'anglais' : 'espagnol'}.`);
}

export interface CardTranslations {
  title_en: string;
  title_es: string;
  description_en: string;
  description_es: string;
}

/**
 * Translates French title & description to English and Spanish in parallel.
 */
export async function autoTranslateCard(title: string, description: string): Promise<CardTranslations> {
  const [title_en, title_es, description_en, description_es] = await Promise.all([
    title ? translateText(title, 'en') : Promise.resolve(''),
    title ? translateText(title, 'es') : Promise.resolve(''),
    description ? translateText(description, 'en') : Promise.resolve(''),
    description ? translateText(description, 'es') : Promise.resolve(''),
  ]);

  return {
    title_en,
    title_es,
    description_en,
    description_es,
  };
}
