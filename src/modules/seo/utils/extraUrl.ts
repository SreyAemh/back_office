// URL extraction utility
export const extractUrls =(input: string): string[] => {
  const pattern = /https?:\/\/[^\s'"<>]+/g;
  const matches = input.match(pattern);
  if (!matches) return [];
  // Remove trailing punctuation and deduplicate
  const clean = matches.map(url => url.replace(/[.,!?]+$/, "").trim());
  return Array.from(new Set(clean));
}

export const  stripTrailingPunctuation = (str: any): string => {
  if (!str) return "";
  const allowed = /[A-Za-z0-9\/_\-.\~?#%=&:]/;
  let end = str.length;
  while (end > 0 && !allowed.test(str[end - 1])) {
    end--;
  }
  return str.slice(0, end);
}

