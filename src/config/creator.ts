import type { Language } from "@/types/vortex";

export interface CreatorProfile {
  name: Record<Language, string>;
  handle: string;
  role: Record<Language, string>;
  bio: Record<Language, string>;
  focusTags: Record<Language, string[]>;
  links: {
    website: string;
    github: string;
    linkedin: string;
    instagram: string;
  };
}

/**
 * Creator Profile sourced from https://www.moha5o.me/
 * Edit any field here to update the Landing Page's About section and Footer.
 */
export const CREATOR_PROFILE: CreatorProfile = {
  name: {
    en: "Eng. Mohamed Alzarzour",
    ar: "م. محمد الزرزور",
    tr: "Müh. Mohamed Alzarzour",
  },
  handle: "@moha5o",
  role: {
    en: "Computer Engineer · Full-Stack & AI Systems Architect",
    ar: "مهندس حاسوب · مطوّر Full-Stack وهندسة أنظمة الذكاء الاصطناعي",
    tr: "Bilgisayar Mühendisi · Full-Stack ve Yapay Zekâ Sistem Mimarı",
  },
  bio: {
    en: "Computer engineer passionate about building intelligent systems at the intersection of software engineering, machine learning, and modern web architecture — turning complex algorithms into calm, intuitive interfaces.",
    ar: "مهندس حاسوب ومهندس أنظمة شغوف ببناء أنظمة ذكية تجمع بين هندسة البرمجيات وتعلّم الآلة وتقنيات الويب الحديثة — لتحويل التعقيد الخوارزمي إلى واجهات سلسة وهادئة تصنع أثراً حقيقياً.",
    tr: "Yazılım mühendisliği, makine öğrenimi ve modern web mimarisinin kesişiminde akıllı sistemler geliştiren bilgisayar mühendisi — karmaşık algoritmaları sade ve sezgisel arayüzlere dönüştürüyorum.",
  },
  focusTags: {
    en: ["System Architecture", "Full-Stack Web", "Machine Learning & AI", "Spatial UI"],
    ar: ["هندسة الأنظمة", "تطوير Full-Stack", "الذكاء الاصطناعي وتعلم الآلة", "واجهات تفاعلية"],
    tr: ["Sistem Mimarisi", "Full-Stack Web", "Makine Öğrenimi ve AI", "Mekânsal Arayüz"],
  },
  links: {
    website: "https://www.moha5o.me/",
    github: "https://github.com/mohamed-alzarzour",
    linkedin: "https://www.linkedin.com/in/mohamed-alzarzour/",
    instagram: "https://www.instagram.com/moha5o/",
  },
};
