/**
 * Utility for automatic translation of card titles and descriptions.
 * Uses Google Translate neural translation (free client endpoint) with fallback
 * to MyMemory translation API.
 * Supports translation to FR, EN, and ES from any detected source language.
 */

export async function translateText(text: string, targetLang: 'fr' | 'en' | 'es'): Promise<string> {
  const clean = text?.trim();
  if (!clean) return '';

  // Try Google Translate neural endpoint (sl=auto detects source language)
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

  // Fallback to MyMemory translation API (autodetect source or fallback pairs)
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(clean)}&langpair=Autodetect|${targetLang}`;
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

  throw new Error(`Impossible de traduire vers le ${targetLang === 'fr' ? 'français' : targetLang === 'en' ? 'anglais' : 'espagnol'}.`);
}

export interface CardTranslations {
  title: string;
  title_en: string;
  title_es: string;
  description: string;
  description_en: string;
  description_es: string;
}

export interface CardInputForTranslation {
  title?: string;
  title_en?: string;
  title_es?: string;
  description?: string;
  description_en?: string;
  description_es?: string;
}

/**
 * Automatically translates whichever title/description field is filled across all 3 languages (FR, EN, ES).
 * If French is provided, it translates to EN and ES.
 * If English or Spanish is provided, it translates to FR and the other missing language.
 */
export async function autoTranslateCardUniversal(input: CardInputForTranslation): Promise<CardTranslations> {
  // Determine best source for title
  const sourceTitle = input.title?.trim() || input.title_en?.trim() || input.title_es?.trim() || '';
  // Determine best source for description
  const sourceDesc = input.description?.trim() || input.description_en?.trim() || input.description_es?.trim() || '';

  const [
    title_fr, title_en, title_es,
    desc_fr, desc_en, desc_es
  ] = await Promise.all([
    // Translate Title to all 3 languages if source exists and target is empty or needs refresh
    sourceTitle ? (input.title?.trim() || translateText(sourceTitle, 'fr')) : Promise.resolve(''),
    sourceTitle ? (input.title_en?.trim() || translateText(sourceTitle, 'en')) : Promise.resolve(''),
    sourceTitle ? (input.title_es?.trim() || translateText(sourceTitle, 'es')) : Promise.resolve(''),

    // Translate Description to all 3 languages
    sourceDesc ? (input.description?.trim() || translateText(sourceDesc, 'fr')) : Promise.resolve(''),
    sourceDesc ? (input.description_en?.trim() || translateText(sourceDesc, 'en')) : Promise.resolve(''),
    sourceDesc ? (input.description_es?.trim() || translateText(sourceDesc, 'es')) : Promise.resolve(''),
  ]);

  return {
    title: title_fr,
    title_en,
    title_es,
    description: desc_fr,
    description_en: desc_en,
    description_es: desc_es,
  };
}
