import { defineRailway, github, project, service } from "railway/iac";

// Настройки деплоя YeahDays (раньше railway.json, Railway читает его только до 2027-01-01).
// При деплое файл НЕ читается: после правки применить руками из корня репозитория:
//   npm install --no-save railway && railway config plan && railway config apply
// Файл управляет только сервисом YeahDays; остальные сервисы проекта и переменные не трогает.
// https://docs.railway.com/infrastructure-as-code#multi-repo-projects
export const partial = "YeahDays";
export default defineRailway(() => {
  const YeahDays = service("YeahDays", {
    source: github("ayatyeah/YeahDays", { branch: "main", checkSuites: false }),
    build: { buildEnvironment: "V3", builder: "DOCKERFILE", dockerfilePath: "Dockerfile" },
    start: "node server.js",
    healthcheck: "/api/auth/csrf",
    healthcheckTimeout: 120,
    preDeploy: "prisma migrate deploy",
    replicas: { "europe-west4-drams3a": 1 },
    deploy: { limitOverride: { containers: { cpu: 8, memoryBytes: 8000000000 } }, sleepApplication: true },
    domains: ["yeahgrind.site"],
    networking: { privateNetworkEndpoint: "yeahdays" },
  });

  return project("pacific-eagerness", {
    variables: { managed: false },
    resources: [YeahDays],
  });
});
