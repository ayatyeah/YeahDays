const downloads = "https://testcenter.kz/wp-content/uploads/2025/02/";

export const resources = {
  format: "https://testcenter.kz/?page_id=16392&lang=ru",
  spec: downloads + "М094_Информационные-технологии.zip",
  rules: "https://adilet.zan.kz/rus/docs/V1900018657",
  mock: "https://app.testcenter.kz/",
  samples: {
    algorithms: downloads + "Алгоритмы-и-структуры-данных.pdf",
    databases: downloads + "Базы-данных.pdf",
    readiness: downloads + "Тест-на-определение-готовности-к-обучению-1.zip",
    english: downloads + "Иностранный-язык-1.zip",
  },
} as const;
